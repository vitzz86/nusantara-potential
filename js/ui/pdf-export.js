'use strict';
window.NP = window.NP || {};

/* ═══════════════════════════════════════════════════════════════════
   PDF EXPORT — Combined Financial Analysis + Permit Guide Report
   Uses jsPDF + jspdf-autotable. Builds a 4-page IB-style PDF:
     · Page 1 — Executive Summary (province · activity · verdict · KPIs)
     · Page 2 — Financial Analysis (CapEx build-up, full P&L, DCF metrics)
     · Page 3 — Permit & Regulatory (risk class, authority, timeline, checklist)
     · Page 4 — Methodology & Sources
═══════════════════════════════════════════════════════════════════ */
NP.PdfExport = (function () {

  /* Brand palette (RGB) */
  var GOLD  = [201, 168, 76];
  var DARK  = [25, 35, 50];
  var GREY  = [110, 120, 135];
  var GREEN = [45, 212, 191];
  var RED   = [251, 113, 133];
  var BLUE  = [96, 165, 250];

  function _libReady() {
    return typeof window.jspdf !== 'undefined' && window.jspdf.jsPDF;
  }

  function _fIDR(v) {
    if (v == null || isNaN(v)) return '—';
    var abs = Math.abs(v), s;
    if (abs >= 1e12) s = (v/1e12).toFixed(2) + 'T';
    else if (abs >= 1e9)  s = (v/1e9).toFixed(2) + 'B';
    else if (abs >= 1e6)  s = (v/1e6).toFixed(1) + 'M';
    else s = Math.round(v).toLocaleString('id-ID');
    return (v < 0 ? '-IDR ' : 'IDR ') + s.replace('-','');
  }
  function _fPct(v) {
    if (v == null || isNaN(v)) return '—';
    return (v * 100).toFixed(1) + '%';
  }
  function _fNum(n, unit) {
    if (n == null) return '—';
    return n.toLocaleString('id-ID') + (unit ? ' ' + unit : '');
  }
  function _today() {
    var d = new Date();
    return d.toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' });
  }

  /* Draw a row of 4 KPI boxes at the given y position */
  function _kpiRow(doc, y, cells, pageW, M) {
    var n = cells.length;
    var gap = 3;
    var w = (pageW - 2*M - (n-1)*gap) / n;
    var h = 22;
    cells.forEach(function(c, i) {
      var x = M + i * (w + gap);
      var col = c.color || DARK;
      doc.setFillColor(col[0], col[1], col[2], 0.08);
      doc.setDrawColor(col[0], col[1], col[2]);
      doc.setLineWidth(0.3);
      doc.roundedRect(x, y, w, h, 1.5, 1.5, 'FD');
      doc.setTextColor(GREY[0], GREY[1], GREY[2]);
      doc.setFontSize(7.5).setFont('helvetica', 'normal');
      doc.text(c.label.toUpperCase(), x + 3, y + 4);
      doc.setTextColor(col[0], col[1], col[2]);
      doc.setFontSize(13).setFont('helvetica', 'bold');
      doc.text(c.value, x + 3, y + 11.5);
      if (c.sub) {
        doc.setTextColor(GREY[0], GREY[1], GREY[2]);
        doc.setFontSize(7).setFont('helvetica', 'normal');
        doc.text(c.sub, x + 3, y + 17);
      }
    });
    return y + h + 6;
  }

  /* Section header bar */
  function _sectionHdr(doc, y, title, source, pageW, M) {
    doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]);
    doc.rect(M, y, 2, 5, 'F');
    doc.setTextColor(DARK[0], DARK[1], DARK[2]);
    doc.setFontSize(11).setFont('helvetica', 'bold');
    doc.text(title, M + 5, y + 4);
    if (source) {
      doc.setTextColor(GREY[0], GREY[1], GREY[2]);
      doc.setFontSize(7.5).setFont('helvetica', 'italic');
      doc.text(source, pageW - M, y + 4, { align:'right' });
    }
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.2);
    doc.line(M, y + 6.5, pageW - M, y + 6.5);
    return y + 11;
  }

  /* Footer: page X of Y */
  function _footer(doc, pageW, pageH, M, total) {
    var n = doc.internal.getNumberOfPages();
    for (var p = 1; p <= n; p++) {
      doc.setPage(p);
      doc.setTextColor(GREY[0], GREY[1], GREY[2]);
      doc.setFontSize(7).setFont('helvetica', 'normal');
      doc.text('Nusantara Potential · Investment Intelligence Report · ' + _today(),
               M, pageH - 6);
      doc.text('Page ' + p + ' of ' + n, pageW - M, pageH - 6, { align:'right' });
    }
  }

  /* Main entry — generate and download */
  function generate() {
    if (!_libReady()) {
      alert('PDF library is still loading. Please try again in a moment.');
      return;
    }
    var jsPDF = window.jspdf.jsPDF;

    // Source data: take the Calculator's current state if available, else
    // fall back to SharedSelection.
    var state = (NP.Calculator && NP.Calculator.getState) ? NP.Calculator.getState() : null;
    var res = state && state.compute;
    if (!res) {
      alert('Open the Investment Recommendation calculator on a province first, so the report has financials to include.');
      return;
    }
    var prov = res.prov, bm = res.bm;
    var sel  = NP.SharedSelection ? NP.SharedSelection.get() : { scaleIdx:3, entityIdx:0 };
    var activity = (NP.BUSINESS_CATEGORIES || [])
      .map(function(c) { return c.activities; }).flat()
      .find(function(a) { return a.kbli === bm.kbli; }) || {};

    var doc = new jsPDF({ unit:'mm', format:'a4' });
    var pageW = 210, pageH = 297, M = 15;
    var y = M;

    /* ════════════════════════════════════════════════════════════
       PAGE 1 — EXECUTIVE SUMMARY
    ════════════════════════════════════════════════════════════ */
    // Brand bar
    doc.setFillColor(DARK[0], DARK[1], DARK[2]);
    doc.rect(0, 0, pageW, 8, 'F');
    doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]);
    doc.rect(0, 8, pageW, 0.6, 'F');

    y = 16;
    doc.setTextColor(DARK[0], DARK[1], DARK[2]);
    doc.setFontSize(20).setFont('helvetica', 'bold');
    doc.text('NUSANTARA POTENTIAL', M, y); y += 6;
    doc.setFontSize(9).setFont('helvetica', 'normal').setTextColor(GREY[0], GREY[1], GREY[2]);
    doc.text('Investment Intelligence Report · ' + _today(), M, y); y += 10;

    // Title block
    doc.setFontSize(8.5).setFont('helvetica', 'bold').setTextColor(GOLD[0], GOLD[1], GOLD[2]);
    doc.text('PROVINCE × KBLI ANALYSIS', M, y); y += 4;
    doc.setFontSize(17).setFont('helvetica', 'bold').setTextColor(DARK[0], DARK[1], DARK[2]);
    doc.text(prov.name, M, y); y += 7;
    doc.setFontSize(11).setFont('helvetica', 'normal').setTextColor(60, 70, 85);
    doc.text(bm.sub, M, y); y += 5;
    doc.setFontSize(9).setFont('helvetica', 'normal').setTextColor(GREY[0], GREY[1], GREY[2]);
    doc.text('KBLI ' + bm.kbli + ' · ' + bm.type + ' · Risk: ' + (activity.risk || bm.risk || '—'),
             M, y); y += 8;

    // VERDICT BAND
    var verdictColor = res.verdictClass === 'verdict-go'   ? GREEN :
                       res.verdictClass === 'verdict-cond' ? BLUE  :
                       res.verdictClass === 'verdict-rev'  ? [251,191,36] :
                                                              RED;
    doc.setFillColor(verdictColor[0], verdictColor[1], verdictColor[2], 0.10);
    doc.setDrawColor(verdictColor[0], verdictColor[1], verdictColor[2]);
    doc.setLineWidth(0.5);
    doc.roundedRect(M, y, pageW - 2*M, 26, 2, 2, 'FD');
    doc.setTextColor(verdictColor[0], verdictColor[1], verdictColor[2]);
    doc.setFontSize(7).setFont('helvetica', 'bold');
    doc.text('INVESTMENT VERDICT', M + 4, y + 5);
    doc.setFontSize(13).setFont('helvetica', 'bold');
    doc.text(res.verdict.replace(/^[^ ]+ /,''), M + 4, y + 11);
    doc.setTextColor(60, 70, 85);
    doc.setFontSize(8.5).setFont('helvetica', 'normal');
    var descLines = doc.splitTextToSize(res.verdictDesc, pageW - 2*M - 8);
    doc.text(descLines.slice(0,2), M + 4, y + 17);
    y += 32;

    // KPIs row 1 — returns
    y = _kpiRow(doc, y, [
      { label:'NPV ('+state.projLife+'yr · '+Math.round(state.wacc*100)+'% WACC)',
        value:_fIDR(res.npv), color: res.npv > 0 ? GREEN : RED,
        sub: res.npv > 0 ? 'Value Created' : 'Value Destroyed' },
      { label:'IRR',
        value: res.irr <= -0.5 ? 'Negative' : (res.irr*100).toFixed(1)+'%',
        color: res.irr > state.wacc ? GREEN : RED,
        sub: res.irr > state.wacc ? 'Above WACC' : 'Below WACC' },
      { label:'Payback',
        value: res.payback === Infinity ? '∞' : res.payback > 99 ? '>99 yr' : res.payback.toFixed(1)+' yr',
        color: res.payback < 7 ? GREEN : res.payback < 12 ? [251,191,36] : RED,
        sub: res.payback < 7 ? 'Rapid' : res.payback < 12 ? 'Acceptable' : 'Extended' },
      { label:'Net Margin',
        value: (res.netMargin*100).toFixed(1)+'%',
        color: res.marginInBand ? GREEN : res.marginTooHigh ? [251,191,36] : RED,
        sub: 'Band: '+(res.netMarginLo*100).toFixed(0)+'–'+(res.netMarginHi*100).toFixed(0)+'%' }
    ], pageW, M);

    // KPIs row 2 — scale
    y = _kpiRow(doc, y, [
      { label: res.driverLabel,
        value: _fNum(res.driver) + ' ' + res.driverUnit,
        color: DARK, sub: 'Scale driver' },
      { label:'Annual Revenue',
        value: _fIDR(res.revenue),
        color: DARK, sub: 'Modelled' },
      { label:'Total CapEx',
        value: _fIDR(res.totalCapex),
        color: DARK, sub: _fIDR(res.totalCapex/res.driver) + ' / ' + res.driverUnit },
      { label:'Required Staff',
        value: _fNum(res.workers),
        color: DARK, sub: _fNum(res.facilitySqm) + ' sqm facility' }
    ], pageW, M);

    // Verdict factors
    y = _sectionHdr(doc, y, 'KEY DRIVERS OF THE VERDICT', null, pageW, M);
    doc.setTextColor(60, 70, 85);
    doc.setFontSize(9).setFont('helvetica', 'normal');
    (res.verdictFactors || []).forEach(function(f, i) {
      var lines = doc.splitTextToSize('• ' + f, pageW - 2*M - 5);
      doc.text(lines, M + 3, y);
      y += lines.length * 4.2 + 1;
    });
    y += 4;

    // Province context table
    y = _sectionHdr(doc, y, 'PROVINCE CONTEXT', 'BPS · BKPM · Kemnaker · KJPP 2024', pageW, M);
    doc.autoTable({
      startY: y, margin:{ left:M, right:M },
      styles:{ fontSize:8.5, cellPadding:1.8, lineColor:[230,230,230] },
      headStyles:{ fillColor:DARK, textColor:255, fontStyle:'bold', fontSize:8 },
      columnStyles:{ 0:{ cellWidth:55, fontStyle:'bold', textColor:[80,90,105] },
                     1:{ halign:'right' } },
      head:[['Metric','Value']],
      body:[
        ['Composite Investability Score', (prov.dynScore || prov.scores.final).toFixed(1) + ' / 100'],
        ['Sector Lead', prov.sector],
        ['KEK / SEZ Status', prov.kek === 'Yes' ? 'Yes — tax holiday available' : 'No'],
        ['Province UMP (min wage)', 'Rp ' + (prov.ump||0).toLocaleString('id-ID') + ' / month'],
        ['Industrial Land (Rp / sqm)', 'Rp ' + (prov.indLand||0).toLocaleString('id-ID')],
        ['GDP 2024 (IDR)', _fIDR((prov.gdp||0) * 1e12)],
        ['GDP Growth', (prov.gr || 0).toFixed(1) + '%']
      ]
    });

    /* ════════════════════════════════════════════════════════════
       PAGE 2 — FINANCIAL ANALYSIS
    ════════════════════════════════════════════════════════════ */
    doc.addPage();
    y = M;
    doc.setFillColor(DARK[0], DARK[1], DARK[2]);
    doc.rect(0, 0, pageW, 8, 'F');
    doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]);
    doc.rect(0, 8, pageW, 0.6, 'F');
    y = 16;
    doc.setFontSize(15).setFont('helvetica', 'bold').setTextColor(DARK[0], DARK[1], DARK[2]);
    doc.text('Financial Analysis', M, y); y += 6;
    doc.setFontSize(9).setFont('helvetica', 'normal').setTextColor(GREY[0], GREY[1], GREY[2]);
    doc.text(prov.name + ' · ' + bm.sub + ' (KBLI ' + bm.kbli + ')', M, y); y += 10;

    // CapEx breakdown
    y = _sectionHdr(doc, y, 'CAPEX BUILD-UP', 'Land: KJPP 2024 · Build/Equip: KADIN 2024', pageW, M);
    doc.autoTable({
      startY: y, margin:{ left:M, right:M },
      styles:{ fontSize:8.5, cellPadding:2 },
      headStyles:{ fillColor:DARK, textColor:255, fontStyle:'bold', fontSize:8 },
      columnStyles:{ 0:{ cellWidth:50 }, 1:{ halign:'right', cellWidth:35 },
                     2:{ halign:'right', cellWidth:25 }, 3:{ cellWidth:65, fontStyle:'italic', textColor:GREY } },
      head:[['Component','Value (IDR)','% of CapEx','Formula']],
      body:[
        [res.landRate === 0 ? 'Land (Concession)' : 'Land',
         res.landRate === 0 ? 'Rp 0 (leased)' : _fIDR(res.landCost),
         (res.landCost / res.totalCapex *100).toFixed(0)+'%',
         res.landRate === 0
           ? 'Mining concession (IUP) under PP 96/2021 — land leased from the state, royalties captured in COGS'
           : _fNum(res.facilitySqm)+' sqm × Rp '+(res.landRate).toLocaleString('id-ID')+'/sqm'],
        ['Construction', _fIDR(res.buildCost), (res.buildCost / res.totalCapex *100).toFixed(0)+'%',
         (bm.construction/1e6).toFixed(1)+'M IDR / sqm'],
        ['Equipment & Fit-out', _fIDR(res.equipCost), (res.equipCost / res.totalCapex *100).toFixed(0)+'%',
         _fIDR(res.equipCost/res.driver)+' / '+res.driverUnit],
        [{ content:'TOTAL CAPEX', styles:{ fontStyle:'bold', fillColor:[245,238,210] } },
         { content:_fIDR(res.totalCapex), styles:{ fontStyle:'bold', halign:'right', fillColor:[245,238,210], textColor:GOLD } },
         { content:'100%', styles:{ fontStyle:'bold', halign:'right', fillColor:[245,238,210] } },
         { content:_fIDR(res.totalCapex/res.driver)+' / '+res.driverUnit+' invested', styles:{ fontStyle:'italic', fillColor:[245,238,210], textColor:GREY } }]
      ]
    });
    y = doc.lastAutoTable.finalY + 6;

    // Full P&L
    y = _sectionHdr(doc, y, 'ANNUAL P&L', 'Industry benchmarks · KADIN / IDX 2024', pageW, M);
    var rev = res.revenue;
    var plRows = [
      ['Revenue', _fIDR(rev), '100.0%', _fNum(res.driver)+' '+res.driverUnit+' × '+_fIDR(res.revPerDriverYr)+'/'+res.driverUnit+'/yr'],
      ['(−) Cost of Goods Sold', _fIDR(res.cogs), (res.cogs/rev*100).toFixed(1)+'%', 'Raw materials / food / commodity input'],
      [{content:'= Gross Profit', styles:{ fontStyle:'bold', fillColor:[235,250,247] }},
       {content:_fIDR(rev - res.cogs), styles:{ fontStyle:'bold', halign:'right', fillColor:[235,250,247], textColor:GREEN }},
       {content:(res.grossMargin*100).toFixed(1)+'%', styles:{ fontStyle:'bold', halign:'right', fillColor:[235,250,247], textColor:GREEN }},
       {content:'', styles:{ fillColor:[235,250,247] }}],
      ['(−) Wages & salaries', _fIDR(res.annualWage), (res.annualWage/rev*100).toFixed(1)+'%', 'UMP × '+bm.wageMult+'× × 12 mo × '+res.workers+' staff (floored at % of rev)'],
      ['(−) Utilities / energy', _fIDR(res.utilityOpex), (res.utilityRevPct*100).toFixed(1)+'%', '% of revenue (industry-typical)']
    ];
    if (res.rentOpex > 0) plRows.push(['(−) Rent / lease', _fIDR(res.rentOpex), (res.rentRevPct*100).toFixed(1)+'%', '']);
    if (res.marketingOpex > 0) plRows.push(['(−) Marketing & sales', _fIDR(res.marketingOpex), (res.marketingRevPct*100).toFixed(1)+'%', '']);
    plRows.push(['(−) G&A and other overhead', _fIDR(res.otherOpex), (res.otherOpexRevPct*100).toFixed(1)+'%', '']);
    plRows.push([{content:'= EBITDA', styles:{ fontStyle:'bold', fillColor:[230,243,255] }},
                 {content:_fIDR(res.ebitda), styles:{ fontStyle:'bold', halign:'right', fillColor:[230,243,255], textColor: res.ebitda>0?BLUE:RED }},
                 {content:(res.ebitda/rev*100).toFixed(1)+'%', styles:{ fontStyle:'bold', halign:'right', fillColor:[230,243,255] }},
                 {content:'', styles:{ fillColor:[230,243,255] }}]);
    plRows.push(['(−) Depreciation & amortization', _fIDR(res.depreciation), (res.depreciation/rev*100).toFixed(1)+'%',
                 '(Build + Equip) ÷ '+res.depreciationYrs+'yr straight-line · land non-depreciable']);
    plRows.push(['= EBIT', _fIDR(res.ebit), (res.ebit/rev*100).toFixed(1)+'%', '']);
    plRows.push(['(−) Corporate Income Tax', _fIDR(res.tax),
                 (res.tax === 0 && res.ebit < 0) ? 'Loss · no CIT' :
                 (res.tax === 0 && res.kekHolidayApplied) ? '0% (KEK)' :
                 (res.taxRate*100).toFixed(0)+'%', '']);
    plRows.push([{content:'= Net Profit', styles:{ fontStyle:'bold', fontSize:9, fillColor:[245,238,210] }},
                 {content:_fIDR(res.netProfit), styles:{ fontStyle:'bold', fontSize:9, halign:'right', fillColor:[245,238,210], textColor: res.netProfit>0?GREEN:RED }},
                 {content:(res.netMargin*100).toFixed(1)+'%', styles:{ fontStyle:'bold', fontSize:9, halign:'right', fillColor:[245,238,210], textColor: res.netProfit>0?GREEN:RED }},
                 {content:'Industry-typical: '+(res.netMarginLo*100).toFixed(0)+'%–'+(res.netMarginHi*100).toFixed(0)+'%', styles:{ fontStyle:'italic', fontSize:8, fillColor:[245,238,210], textColor:GREY }}]);
    doc.autoTable({
      startY: y, margin:{ left:M, right:M },
      styles:{ fontSize:8.5, cellPadding:1.8 },
      headStyles:{ fillColor:DARK, textColor:255, fontStyle:'bold', fontSize:8 },
      columnStyles:{ 0:{ cellWidth:55 }, 1:{ halign:'right', cellWidth:30 },
                     2:{ halign:'right', cellWidth:20 }, 3:{ cellWidth:70, fontStyle:'italic', textColor:GREY, fontSize:7.5 } },
      head:[['Line item','Value','% of Rev','Note']],
      body: plRows
    });
    y = doc.lastAutoTable.finalY + 5;

    // ── PROVINCE ADJUSTMENT FACTORS ─────────────────────────────────
    // Show how the base industry economics get adjusted by the specific
    // province's market score, logistics cost, power infra, and UMP.
    if (res.provFactors) {
      if (y > pageH - 60) { doc.addPage(); y = M + 8; }
      var pf = res.provFactors;
      y = _sectionHdr(doc, y, 'PROVINCE-SPECIFIC ADJUSTMENTS · ' + prov.name.toUpperCase(),
                     'Base industry × province factor = location-adjusted value', pageW, M);
      doc.autoTable({
        startY: y, margin:{ left:M, right:M },
        styles:{ fontSize:8.5, cellPadding:2 },
        headStyles:{ fillColor:DARK, textColor:255, fontStyle:'bold', fontSize:8 },
        columnStyles:{ 0:{ cellWidth:35 }, 1:{ halign:'right', cellWidth:22 },
                       2:{ halign:'right', cellWidth:22 },
                       3:{ cellWidth:88, fontStyle:'italic', textColor:GREY, fontSize:7.5 } },
        head:[['P&L Line','Factor','Adjustment','Driven by']],
        body:[
          ['Revenue', '×' + pf.marketFactor.toFixed(3),
           (pf.marketAdj>=0?'+':'') + (pf.marketAdj*100).toFixed(1)+'%',
           'Composite province score ' + pf.compositeScore.toFixed(1) + '/100 · industry market sensitivity'],
          ['COGS', '×' + pf.logisticsFactor.toFixed(3),
           (pf.logisticsAdj>=0?'+':'') + (pf.logisticsAdj*100).toFixed(1)+'%',
           'Logistics cost ' + pf.logCost.toFixed(0) + 'M/TEU (vs national avg 30) · industry input-logistics sensitivity'],
          ['Utility', '×' + pf.utilityFactor.toFixed(3),
           (pf.utilityAdj>=0?'+':'') + (pf.utilityAdj*100).toFixed(1)+'%',
           'Power infrastructure score ' + pf.powerScore.toFixed(0) + '/100 (low score → diesel premium)'],
          ['Wages', '×' + pf.provLaborFactor.toFixed(3),
           ((pf.provLaborFactor-1)>=0?'+':'') + ((pf.provLaborFactor-1)*100).toFixed(1)+'%',
           'Provincial UMP Rp ' + (prov.ump||0).toLocaleString('id-ID') + '/mo vs national avg Rp 3.2M/mo'],
          [{content:'Tax (CIT)', styles:{fontStyle:'bold'}},
           {content:(res.taxRate*100).toFixed(0)+'%', styles:{halign:'right', fontStyle:'bold', textColor: res.kekHolidayApplied ? GREEN : DARK}},
           {content: res.kekHolidayApplied ? '−22pp' : 'Standard', styles:{halign:'right', fontStyle:'bold'}},
           {content: res.kekHolidayApplied
              ? 'KEK tax holiday applied (project must be inside KEK zone with BKPM approval)'
              : (res.kekEligible
                  ? 'KEK incentive available in this province — toggle in calculator if project qualifies'
                  : 'Standard 22% CIT — province has no KEK zone'),
            styles:{fontStyle:'italic', textColor:GREY, fontSize:7.5}}]
        ]
      });
      y = doc.lastAutoTable.finalY + 5;
    }

    // DCF metrics summary
    if (y > pageH - 60) { doc.addPage(); y = M + 8; }
    y = _sectionHdr(doc, y, 'DISCOUNTED CASH FLOW · ' + state.projLife + ' YEAR HORIZON',
                   'WACC: ' + (state.wacc*100).toFixed(0) + '%', pageW, M);
    doc.autoTable({
      startY: y, margin:{ left:M, right:M },
      styles:{ fontSize:8.5, cellPadding:2 },
      headStyles:{ fillColor:DARK, textColor:255, fontStyle:'bold', fontSize:8 },
      columnStyles:{ 0:{ cellWidth:55 }, 1:{ halign:'right' }, 2:{ cellWidth:80, fontStyle:'italic', textColor:GREY, fontSize:7.5 } },
      head:[['Metric','Value','Interpretation']],
      body:[
        ['Operating Cash Flow (NP + D&A)', _fIDR(res.operatingCashFlow)+' / yr', 'Used as the recurring cash flow input to the DCF'],
        ['Net Present Value (NPV)', _fIDR(res.npv), 'Sum of discounted OCF over '+state.projLife+' yrs less CapEx; > 0 = value-creating'],
        ['Internal Rate of Return (IRR)', res.irr <= -0.5 ? 'Negative' : (res.irr*100).toFixed(2)+'%', 'Discount rate at which NPV = 0; compare vs WACC'],
        ['IRR − WACC spread', (res.irrVsWacc*100).toFixed(2)+'%', '> 5% = strong return cushion'],
        ['Payback Period', res.payback === Infinity ? '∞' : res.payback.toFixed(1)+' years', 'Undiscounted years to recover CapEx from OCF'],
        ['ROI over '+Math.min(5,state.projLife)+'-yr', res.roi5.toFixed(1)+'%', 'Cumulative OCF / CapEx − 1'],
        ['CapEx / Annual Revenue', res.capexToRev.toFixed(2)+'×', 'Capital intensity (industry-comfortable: 1.0–3.0×)']
      ]
    });

    /* ════════════════════════════════════════════════════════════
       PAGE 3 — PERMIT & REGULATORY
    ════════════════════════════════════════════════════════════ */
    doc.addPage();
    y = M;
    doc.setFillColor(DARK[0], DARK[1], DARK[2]);
    doc.rect(0, 0, pageW, 8, 'F');
    doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]);
    doc.rect(0, 8, pageW, 0.6, 'F');
    y = 16;
    doc.setFontSize(15).setFont('helvetica', 'bold').setTextColor(DARK[0], DARK[1], DARK[2]);
    doc.text('Permit & Regulatory Pathway', M, y); y += 6;
    doc.setFontSize(9).setFont('helvetica', 'normal').setTextColor(GREY[0], GREY[1], GREY[2]);
    doc.text('OSS-RBA Risk Classification · PP No. 5/2021 · UU No. 6/2023 (Cipta Kerja)', M, y); y += 10;

    var risk      = activity.risk      || bm.risk      || '—';
    var authority = activity.authority || bm.authority || '—';
    var timeline  = activity.timeline  || bm.timeline  || '—';
    var riskClr   = risk === 'Tinggi' ? RED :
                    risk === 'Menengah Tinggi' ? [251,191,36] :
                    risk === 'Menengah Rendah' ? BLUE : GREEN;
    var scale = (NP.BUSINESS_SCALES || [])[sel.scaleIdx] || { label:'Usaha Besar' };
    var entity = (NP.ENTITY_TYPES || [])[sel.entityIdx] || 'PT (Perseroan Terbatas)';

    // Risk card
    doc.setFillColor(riskClr[0], riskClr[1], riskClr[2], 0.10);
    doc.setDrawColor(riskClr[0], riskClr[1], riskClr[2]);
    doc.setLineWidth(0.5);
    doc.roundedRect(M, y, pageW - 2*M, 24, 2, 2, 'FD');
    doc.setTextColor(riskClr[0], riskClr[1], riskClr[2]);
    doc.setFontSize(8).setFont('helvetica', 'bold');
    doc.text('OSS-RBA RISK CLASSIFICATION', M + 4, y + 5);
    doc.setFontSize(14).setFont('helvetica', 'bold');
    doc.text('RISIKO ' + risk.toUpperCase(), M + 4, y + 12);
    doc.setTextColor(60, 70, 85);
    doc.setFontSize(9).setFont('helvetica', 'normal');
    doc.text('Issuing authority: ' + authority, M + 4, y + 18);
    doc.text('Estimated timeline: ' + timeline, M + 4, y + 22);
    y += 30;

    // Permits required
    y = _sectionHdr(doc, y, 'PERMITS REQUIRED', 'OSS-RBA system · oss.go.id', pageW, M);
    var permits = (function() {
      // Map risk → standard permits list (same as oss_guide.js)
      var P = {
        'Rendah':            ['NIB (Nomor Induk Berusaha) — issued automatically by OSS'],
        'Menengah Rendah':   ['NIB', 'Sertifikat Standar (SS) — Pernyataan Mandiri'],
        'Menengah Tinggi':   ['NIB', 'Sertifikat Standar (verified by K/L/Pemda)', 'KKPR (Kesesuaian Pemanfaatan Ruang)', 'UKL-UPL or AMDAL (Environmental)', 'PBG + SLF (Building permit)'],
        'Tinggi':            ['NIB', 'Izin (approved by relevant Kementerian/Lembaga)', 'Sertifikat Standar (if required)', 'KKPR + AMDAL + PBG + SLF', 'Sector-specific licence per K/L pembina KBLI']
      };
      return P[risk] || P['Menengah Tinggi'];
    }());
    var permitRows = permits.map(function(p, i) { return [(i+1)+'.', p]; });
    doc.autoTable({
      startY: y, margin:{ left:M, right:M },
      styles:{ fontSize:9, cellPadding:2.2 },
      columnStyles:{ 0:{ cellWidth:8, fontStyle:'bold', textColor:riskClr }, 1:{ } },
      body: permitRows
    });
    y = doc.lastAutoTable.finalY + 6;

    // Document checklist
    y = _sectionHdr(doc, y, 'DOCUMENT CHECKLIST · ' + scale.label.toUpperCase() + ' · ' + entity.toUpperCase(),
                   null, pageW, M);
    var checklist = (function() {
      var common = [
        'NIK e-KTP / Paspor (perseorangan WNA)',
        'NPWP Perorangan atau Badan Usaha',
        'Akta Pendirian & Nomor Pengesahan AHU (badan usaha)'
      ];
      var R = {
        'Rendah': [],
        'Menengah Rendah': ['Pernyataan Mandiri memenuhi standar kegiatan usaha'],
        'Menengah Tinggi': [
          'Surat pernyataan memenuhi standar usaha',
          'KKPR (Kesesuaian Kegiatan Pemanfaatan Ruang)',
          'Persetujuan Lingkungan (UKL-UPL)',
          'Persetujuan Bangunan Gedung (PBG)'
        ],
        'Tinggi': [
          'KKPR (Kesesuaian Kegiatan Pemanfaatan Ruang)',
          'AMDAL atau RKL-RPL + Persetujuan Lingkungan',
          'PBG + Sertifikat Laik Fungsi (SLF)',
          'Feasibility Study (Studi Kelayakan)',
          'Izin Lokasi / HGU / HGB (ATR/BPN)',
          'Dokumen sektoral spesifik sesuai K/L pembina KBLI'
        ]
      };
      var pma   = sel.entityIdx === 4 ? ['Surat Pernyataan RUPS', 'Struktur kepemilikan saham asing (Perpres BUPM)', 'Apostille / Legalisir dokumen asing'] : [];
      var large = sel.scaleIdx  >= 2 ? ['Rencana Ketenagakerjaan + BPJS Ketenagakerjaan & Kesehatan', 'Laporan Kewajiban Divestasi (jika PMA)'] : [];
      return common.concat(R[risk] || [], pma, large);
    }());
    doc.autoTable({
      startY: y, margin:{ left:M, right:M },
      styles:{ fontSize:9, cellPadding:2 },
      columnStyles:{ 0:{ cellWidth:8, textColor:GREY }, 1:{ } },
      body: checklist.map(function(c) { return ['☐', c]; })
    });

    /* ════════════════════════════════════════════════════════════
       PAGE 4 — METHODOLOGY & SOURCES
    ════════════════════════════════════════════════════════════ */
    doc.addPage();
    y = M;
    doc.setFillColor(DARK[0], DARK[1], DARK[2]);
    doc.rect(0, 0, pageW, 8, 'F');
    doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]);
    doc.rect(0, 8, pageW, 0.6, 'F');
    y = 16;
    doc.setFontSize(15).setFont('helvetica', 'bold').setTextColor(DARK[0], DARK[1], DARK[2]);
    doc.text('Methodology & Data Sources', M, y); y += 6;
    doc.setFontSize(9).setFont('helvetica', 'normal').setTextColor(GREY[0], GREY[1], GREY[2]);
    doc.text('How the numbers in this report were generated', M, y); y += 10;

    y = _sectionHdr(doc, y, 'FINANCIAL MODEL', null, pageW, M);
    doc.setFontSize(9).setFont('helvetica', 'normal').setTextColor(60, 70, 85);
    var method = [
      ['1. Project sizing', 'Scale driver (' + res.driverLabel + ') × industry-typical density determines facility area (' + _fNum(res.facilitySqm) + ' sqm) and required staffing (' + _fNum(res.workers) + ' staff).'],
      ['2. CapEx build-up', 'Land × area + Construction × area (or development × driver for land-extensive activities) + Equipment × driver. Land class auto-mapped (industrial / commercial / agricultural / coastal / concession).'],
      ['3. Revenue', _fNum(res.driver) + ' ' + res.driverUnit + ' × industry-typical IDR ' + (res.revPerDriverYr >= 1e9 ? (res.revPerDriverYr/1e9).toFixed(2)+'B' : (res.revPerDriverYr/1e6).toFixed(0)+'M') + ' per ' + res.driverUnit + ' per year. User-override supported.'],
      ['4. OpEx components', 'COGS (' + (res.cogsRevPct*100).toFixed(0) + '% of rev), wages (UMP-floored / % of rev), utilities, rent, marketing, G&A — all industry-calibrated.'],
      ['5. P&L', 'Revenue − OpEx = EBITDA; − D&A (' + res.depreciationYrs + 'yr SL on Build+Equip) = EBIT; − Tax (' + (res.taxRate*100).toFixed(0) + '%) = Net Profit.'],
      ['6. DCF', 'Operating Cash Flow (Net Profit + D&A) discounted at WACC over project life. NPV, IRR (bisection), Payback (undiscounted), ROI computed standard.'],
      ['7. Verdict', 'Combines NPV sign, IRR − WACC spread, payback band, AND industry-typical net margin range. Verdicts that exceed the typical band are flagged as "unrealistic assumptions" requiring revision.']
    ];
    method.forEach(function(m) {
      doc.setFont('helvetica','bold').setTextColor(GOLD[0],GOLD[1],GOLD[2]);
      doc.text(m[0], M, y);
      doc.setFont('helvetica','normal').setTextColor(60,70,85);
      var lines = doc.splitTextToSize(m[1], pageW - 2*M - 38);
      doc.text(lines, M + 38, y);
      y += Math.max(4, lines.length * 4) + 2;
    });
    y += 4;

    y = _sectionHdr(doc, y, 'PRIMARY DATA SOURCES', null, pageW, M);
    var sources = [
      ['Land prices (Rp / sqm)',      'KJPP Benchmark Survey 2024 · Knight Frank Indonesia · BPN Tax Office NJOP records'],
      ['Construction & equipment',    'KADIN Industry Construction Benchmark 2024 · Rider Levett Bucknall APAC Q4 2024'],
      ['Wage floor (UMP)',            'Kemnaker SE No. M/20/HK.04/XI/2024 · Provincial Governor decrees 2025'],
      ['Industry revenue intensity',  'KADIN Sector Reports 2024 · IDX Sector Average Margins 2024 · JLL APAC Hotel & Hospitality · MarkPlus F&B Outlook 2025'],
      ['Commodity prices',            'Wood Mackenzie Q4 2024 · GAPKI palm oil benchmarks · Ministry of ESDM coal HBA'],
      ['Renewable energy LCOE',       'IRENA Renewable Power Generation Costs 2024 · PLN PPA tariffs'],
      ['Permit framework',            'BKPM OSS-RBA · PP No. 5/2021 · Per-BKPM No. 4/2021 · UU No. 6/2023 (Cipta Kerja)'],
      ['Province metrics',            'BPS Provinsi 2024 · BKPM Investment Realization · Bappenas Regional Competitiveness Index']
    ];
    doc.autoTable({
      startY: y, margin:{ left:M, right:M },
      styles:{ fontSize:8.5, cellPadding:2, valign:'top' },
      columnStyles:{ 0:{ cellWidth:50, fontStyle:'bold', textColor:[80,90,105] }, 1:{ } },
      body: sources
    });
    y = doc.lastAutoTable.finalY + 6;

    // Disclaimer
    y = _sectionHdr(doc, y, 'IMPORTANT DISCLAIMERS', null, pageW, M);
    doc.setFontSize(8).setFont('helvetica', 'italic').setTextColor(GREY[0], GREY[1], GREY[2]);
    var disc = 'This report is a model-based estimate intended to support preliminary investment screening. Outputs depend on assumptions that vary by sub-region, project specifications, and market conditions — actual outcomes will differ. Land prices, UMP, and commodity benchmarks are point-in-time snapshots and should be re-validated before any binding decision. Industry-typical margin bands reflect IDX sector averages but individual projects may deviate based on scale, brand, contract structure, or fiscal incentives. This is not financial, legal, or tax advice. Consult licensed investment professionals, lawyers, and accountants familiar with Indonesian regulation before acting on these figures.';
    var dl = doc.splitTextToSize(disc, pageW - 2*M);
    doc.text(dl, M, y);

    // Footers on every page
    _footer(doc, pageW, pageH, M);

    // Save
    var safe = function(s) { return String(s).replace(/[^A-Za-z0-9]+/g, '_'); };
    var fname = 'Nusantara_' + safe(prov.name) + '_KBLI' + bm.kbli + '_' + new Date().toISOString().slice(0,10) + '.pdf';
    doc.save(fname);
  }

  return { generate: generate };
}());
