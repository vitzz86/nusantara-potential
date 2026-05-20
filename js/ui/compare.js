'use strict';
window.NP = window.NP || {};

/* ═══════════════════════════════════════════════════════════
   Province Comparison Tool — Improved UX
   Two-slot model: A vs B, both addressable independently
═══════════════════════════════════════════════════════════ */
NP.Compare = (function () {
  var provA = null, provB = null;
  var visible = false;
  var activeSlot = 'A'; /* which slot the next click fills */
  var currentIndustry = 0;

  /* ── formatters ───────────────────────────────────────── */
  function fmtIdr(v) {
    if (!v && v !== 0) return '—';
    if (Math.abs(v) >= 1e12) return 'IDR ' + (v/1e12).toFixed(2) + 'T';
    if (Math.abs(v) >= 1e9)  return 'IDR ' + (v/1e9).toFixed(1) + 'B';
    if (Math.abs(v) >= 1e6)  return 'IDR ' + (v/1e6).toFixed(0) + 'M';
    return 'IDR ' + v.toLocaleString('id-ID');
  }

  /* returns ['cmp-win','cmp-lose'] or ['',''] */
  function w(a, b, higher) {
    if (a == null || b == null) return ['', ''];
    var aBetter = higher ? (a > b) : (a < b);
    var bBetter = higher ? (b > a) : (b < a);
    return [aBetter ? 'cmp-win' : (bBetter ? 'cmp-lose' : ''), bBetter ? 'cmp-win' : (aBetter ? 'cmp-lose' : '')];
  }

  /* ── slot UI ──────────────────────────────────────────── */
  function _updateSlots() {
    var slotA = document.getElementById('cmp-slot-a');
    var slotB = document.getElementById('cmp-slot-b');
    if (!slotA || !slotB) return;

    function slotHtml(prov, slot, col, isActive) {
      if (!prov) {
        return '<span class="cmp-slot-hint">' + (isActive ? '● Click ⊕ to add Province ' + slot : 'Province ' + slot + ' — click ⊕ in rankings') + '</span>';
      }
      var t = NP.Scoring.getTier(prov.dynScore !== undefined ? prov.dynScore : prov.scores.final);
      var score = prov.dynScore !== undefined ? prov.dynScore : prov.scores.final;
      return '<span class="cmp-slot-name">' + prov.name + '</span>' +
             '<span class="cmp-slot-score" style="color:' + t.t + '">' + score.toFixed(1) + '</span>' +
             '<button class="cmp-slot-clear" onclick="event.stopPropagation();NP.Compare.removeProvince(\'' + slot + '\')">✕ Remove</button>';
    }

    var colA = '#2DD4BF', colB = '#60A5FA';
    slotA.innerHTML = slotHtml(provA, 'A', colA, activeSlot === 'A');
    slotB.innerHTML = slotHtml(provB, 'B', colB, activeSlot === 'B');
    slotA.style.setProperty('--slot-color', colA);
    slotB.style.setProperty('--slot-color', colB);
    slotA.classList.toggle('filled', !!provA);
    slotB.classList.toggle('filled', !!provB);
    /* highlight active slot with stronger border */
    slotA.style.borderStyle = (!provA && activeSlot === 'A') ? 'solid' : '';
    slotA.style.borderColor = (!provA && activeSlot === 'A') ? colA : '';
    slotB.style.borderStyle = (!provB && activeSlot === 'B') ? 'solid' : '';
    slotB.style.borderColor = (!provB && activeSlot === 'B') ? colB : '';
  }

  function _updateRankingHighlights() {
    document.querySelectorAll('.rank-item').forEach(function(el) {
      var id = el.dataset.id;
      el.classList.toggle('cmp-selected-A', !!(provA && provA.id === id));
      el.classList.toggle('cmp-selected-B', !!(provB && provB.id === id));
    });
    document.querySelectorAll('.rank-cmp-btn').forEach(function(btn) {
      var id = btn.dataset.id;
      var isA = provA && provA.id === id;
      var isB = provB && provB.id === id;
      btn.textContent = isA ? 'A' : isB ? 'B' : '⊕';
      btn.classList.toggle('active', isA || isB);
      btn.style.color = isA ? '#2DD4BF' : isB ? '#60A5FA' : '';
    });
    /* compare mode banner */
    var banner = document.getElementById('compare-mode-banner');
    if (banner) {
      banner.classList.toggle('active', visible);
      var msg = '';
      if (!provA && !provB) msg = '● Compare Mode — click ⊕ on any province to add as Province A';
      else if (provA && !provB) msg = '● Province A set: ' + provA.name + '<br>Now click ⊕ on another province for Province B';
      else if (!provA && provB) msg = '● Province B set: ' + provB.name + '<br>Now click ⊕ on another province for Province A';
      else msg = '● Both provinces selected — comparison ready';
      banner.innerHTML = msg;
    }
  }

  /* ── pillar comparison bar ────────────────────────────── */
  function pillarRow(label, valA, valB, color) {
    var pA = Math.min(100, Math.max(0, valA || 0));
    var pB = Math.min(100, Math.max(0, valB || 0));
    var wc = w(valA, valB, true);
    return '<div class="cmp-pillar-row">' +
      '<div class="cmp-pillar-label" style="color:' + color + '">' + label + '</div>' +
      '<div class="cmp-pillar-bars">' +
        '<div class="cmp-val-a ' + wc[0] + '">' + pA.toFixed(1) + '</div>' +
        '<div class="cmp-bar-track-wrap">' +
          '<div class="cmp-bar-half left"><div class="cmp-bar" style="width:' + pA.toFixed(0) + '%;background:' + color + '"></div></div>' +
          '<div class="cmp-bar-center"></div>' +
          '<div class="cmp-bar-half right"><div class="cmp-bar" style="width:' + pB.toFixed(0) + '%;background:' + color + '"></div></div>' +
        '</div>' +
        '<div class="cmp-val-b ' + wc[1] + '">' + pB.toFixed(1) + '</div>' +
      '</div>' +
    '</div>';
  }

  function metricRow(label, valA, valB, fmtFn, higherBetter, src) {
    var wc = w(valA, valB, higherBetter);
    return '<tr class="cmp-metric-row">' +
      '<td class="' + wc[0] + '">' + fmtFn(valA) + '</td>' +
      '<td class="cmp-metric-label">' + label + (src ? '<div class="cmp-src">' + src + '</div>' : '') + '</td>' +
      '<td class="' + wc[1] + '">' + fmtFn(valB) + '</td>' +
    '</tr>';
  }

  /* ── cost comparison ──────────────────────────────────── */
  function renderCostCompare() {
    var el = document.getElementById('cmp-cost-body');
    if (!el || !provA || !provB || !NP.BENCHMARKS) { return; }
    // Sync with SharedSelection so Compare always reflects the same KBLI
    // the user is working with in the Calculator and Permit Guide.
    if (NP.SharedSelection && NP.SharedSelection.benchmarkIdx) {
      var sharedIdx = NP.SharedSelection.benchmarkIdx();
      if (sharedIdx >= 0) currentIndustry = sharedIdx;
    }
    var bm = NP.BENCHMARKS[currentIndustry];
    if (!bm) { return; }
    // Use the industry's actual default driver — not a hardcoded 200.
    // A 200-MW solar farm vs a 200-bed hospital vs a 200-ton smelter are
    // wildly different things; each has its own realistic default scale.
    var econ = NP.getEconomics ? NP.getEconomics(bm.kbli) : { driverDefault:200, driverLabel:'Headcount', driverUnit:'units' };
    var driverVal = econ.driverDefault || 200;

    var rA = NP.Scoring.computeFinancials(provA, bm, driverVal, {});
    var rB = NP.Scoring.computeFinancials(provB, bm, driverVal, {});

    /* Province colors */
    var colA = '#2DD4BF';   /* teal  = Province A */
    var colB = '#60A5FA';   /* blue  = Province B */

    /* Max for normalising bar widths — cap at 98% so bars don't bleed */
    var maxC = Math.max(rA.totalCapex, rB.totalCapex, 1);
    var maxO = Math.max(rA.totalOpex,  rB.totalOpex,  1);

    function pct(v, max) { return Math.min(97, Math.round((v / max) * 100)); }
    function cheaper(vA, vB) { return vA <= vB ? colA : colB; }
    function cheaperProv(vA, vB) { return vA <= vB ? provA.name : provB.name; }

    /* One cost row = label + two clearly-labelled bars */
    function costRow(label, vA, vB, max, barColA, barColB) {
      // If both values are 0, hide the row (don't clutter Compare)
      if (vA === 0 && vB === 0) return '';
      var pa = pct(vA, max);
      var pb = pct(vB, max);
      var cheapCol = cheaper(vA, vB);
      return (
        '<div class="ccr-item">' +
          '<div class="ccr-label">' + label + '</div>' +
          '<div class="ccr-bars">' +
            /* Province A row */
            '<div class="ccr-bar-row">' +
              '<span class="ccr-prov-tag" style="color:' + colA + '">' + provA.name + '</span>' +
              '<div class="ccr-track">' +
                '<div class="ccr-fill" style="width:' + pa + '%;background:' + barColA + '"></div>' +
              '</div>' +
              '<span class="ccr-val' + (vA <= vB ? ' ccr-win' : '') + '" style="color:' + (vA<=vB?barColA:'var(--tx-secondary)') + '">' + fmtIdr(vA) + '</span>' +
            '</div>' +
            /* Province B row */
            '<div class="ccr-bar-row">' +
              '<span class="ccr-prov-tag" style="color:' + colB + '">' + provB.name + '</span>' +
              '<div class="ccr-track">' +
                '<div class="ccr-fill" style="width:' + pb + '%;background:' + barColB + '"></div>' +
              '</div>' +
              '<span class="ccr-val' + (vB <= vA ? ' ccr-win' : '') + '" style="color:' + (vB<=vA?barColB:'var(--tx-secondary)') + '">' + fmtIdr(vB) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function totalRow(label, vA, vB) {
      var isA = vA <= vB;
      return (
        '<div class="ccr-total-row">' +
          '<span class="ccr-total-label">' + label + '</span>' +
          '<div class="ccr-total-vals">' +
            '<span class="ccr-total-val' + (isA ? ' ccr-win' : '') + '" style="color:' + (isA?colA:'var(--tx-muted)') + '">' +
              provA.name + ': <strong>' + fmtIdr(vA) + '</strong>' +
              (isA ? ' ✓' : '') +
            '</span>' +
            '<span class="ccr-total-sep">·</span>' +
            '<span class="ccr-total-val' + (!isA ? ' ccr-win' : '') + '" style="color:' + (!isA?colB:'var(--tx-muted)') + '">' +
              provB.name + ': <strong>' + fmtIdr(vB) + '</strong>' +
              (!isA ? ' ✓' : '') +
            '</span>' +
          '</div>' +
        '</div>'
      );
    }

    // Explicit tax row — disambiguates the three "tax = 0" cases that
    // the user kept (rightly) flagging as confusing:
    //   · ebit < 0 → "Loss · no CIT"   (you can't tax a negative income)
    //   · KEK holiday applied → "0% (KEK)"
    //   · normal positive earnings → numeric IDR value
    function _taxRow(rA, rB, colA, colB, pA, pB) {
      function taxLabel(r) {
        if (r.tax === 0 && r.ebit < 0)        return '<span style="color:#FB7185;font-weight:600">Loss · no CIT</span>';
        if (r.tax === 0 && r.kekHolidayApplied) return '<span style="color:#34D399;font-weight:600">0% (KEK)</span>';
        return fmtIdr(r.tax) + ' <span style="color:var(--tx-muted);font-size:10px">· ' + (r.taxRate*100).toFixed(0) + '%</span>';
      }
      var pa = Math.min(97, Math.round((rA.tax / Math.max(rA.tax, rB.tax, 1)) * 100));
      var pb = Math.min(97, Math.round((rB.tax / Math.max(rA.tax, rB.tax, 1)) * 100));
      return (
        '<div class="ccr-item">' +
          '<div class="ccr-label">Tax (CIT)</div>' +
          '<div class="ccr-bars">' +
            '<div class="ccr-bar-row">' +
              '<span class="ccr-prov-tag" style="color:' + colA + '">' + pA.name + '</span>' +
              '<div class="ccr-track"><div class="ccr-fill" style="width:' + pa + '%;background:' + colA + '"></div></div>' +
              '<span class="ccr-val">' + taxLabel(rA) + '</span>' +
            '</div>' +
            '<div class="ccr-bar-row">' +
              '<span class="ccr-prov-tag" style="color:' + colB + '">' + pB.name + '</span>' +
              '<div class="ccr-track"><div class="ccr-fill" style="width:' + pb + '%;background:' + colB + '"></div></div>' +
              '<span class="ccr-val">' + taxLabel(rB) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    var capexSaving = Math.abs(rA.totalCapex - rB.totalCapex);
    var opexSaving  = Math.abs(rA.totalOpex  - rB.totalOpex);
    var cheapCapex  = rA.totalCapex <= rB.totalCapex ? provA.name : provB.name;
    var cheapOpex   = rA.totalOpex  <= rB.totalOpex  ? provA.name : provB.name;

    // Friendly driver label for the header pill
    var driverLabel = driverVal.toLocaleString('id-ID') + ' ' + econ.driverUnit + ' reference';

    el.innerHTML =
      /* CAPEX section */
      '<div class="ccr-section-hdr">' +
        '<span>Capital Expenditure (CapEx)</span>' +
        '<span class="ccr-ref">' + driverLabel + '</span>' +
      '</div>' +
      costRow('Land CapEx',   rA.landCost,  rB.landCost,  maxC, colA, colB) +
      costRow('Construction', rA.buildCost, rB.buildCost, maxC, colA, colB) +
      costRow('Equipment',    rA.equipCost, rB.equipCost, maxC, colA, colB) +
      totalRow('Total CapEx', rA.totalCapex, rB.totalCapex) +

      /* OPEX section — now reflects the full P&L not just wages+util */
      '<div class="ccr-section-hdr" style="margin-top:14px">' +
        '<span>Annual Operating Expenditure (OpEx)</span>' +
        '<span class="ccr-ref">per year</span>' +
      '</div>' +
      costRow('COGS / raw mat',    rA.cogs,          rB.cogs,          maxO, colA, colB) +
      costRow('Wages',             rA.annualWage,    rB.annualWage,    maxO, colA, colB) +
      costRow('Utilities',         rA.utilityOpex,   rB.utilityOpex,   maxO, colA, colB) +
      costRow('Rent / lease',      rA.rentOpex,      rB.rentOpex,      maxO, colA, colB) +
      costRow('Marketing',         rA.marketingOpex, rB.marketingOpex, maxO, colA, colB) +
      costRow('G&A / overhead',    rA.otherOpex,     rB.otherOpex,     maxO, colA, colB) +
      totalRow('Total Annual OpEx', rA.totalOpex, rB.totalOpex) +

      /* Bottom-line P&L — Revenue / Net Profit / Margin / Tax */
      '<div class="ccr-section-hdr" style="margin-top:14px">' +
        '<span>Bottom Line</span>' +
        '<span class="ccr-ref">Annual P&amp;L</span>' +
      '</div>' +
      costRow('Revenue',           rA.revenue,    rB.revenue,    Math.max(rA.revenue,rB.revenue,1), colA, colB) +
      costRow('Depreciation',      rA.depreciation, rB.depreciation, Math.max(rA.depreciation,rB.depreciation,1), colA, colB) +
      /* Tax row — explicit handling so "0" isn't ambiguous (loss vs KEK) */
      _taxRow(rA, rB, colA, colB, provA, provB) +
      totalRow('Net Profit',       rA.netProfit,  rB.netProfit) +

      /* Savings callout */
      '<div class="ccr-savings">' +
        '💰 CapEx advantage: <strong style="color:' + (rA.totalCapex<=rB.totalCapex?colA:colB) + '">' + cheapCapex + '</strong>' +
        ' saves <strong style="color:#C9A84C">' + fmtIdr(capexSaving) + '</strong>' +
        (opexSaving > 0
          ? ' · OpEx advantage: <strong style="color:' + (rA.totalOpex<=rB.totalOpex?colA:colB) + '">' + cheapOpex + '</strong>' +
            ' saves <strong style="color:#C9A84C">' + fmtIdr(opexSaving) + '/yr</strong>'
          : ' · Equal operating costs') +
        ' · Net margin: <strong style="color:' + colA + '">' + provA.name + ' ' + (rA.netMargin*100).toFixed(1) + '%</strong> vs ' +
        '<strong style="color:' + colB + '">' + provB.name + ' ' + (rB.netMargin*100).toFixed(1) + '%</strong>' +
      '</div>' +
      '<p class="cmp-note">Sources: KJPP 2024 (land), Kemnaker 2025 (wages, province-specific UMP), KADIN 2024 (construction/equipment density). ' + driverLabel + '. ✓ = lower cost. Wages scale with provincial UMP (Jakarta Rp 5.07M/mo → Central Java Rp 2.04M/mo = 2.5× spread).</p>';
  }

  /* ── main render ──────────────────────────────────────── */
  function render() {
    var el = document.getElementById('cmp-content');
    if (!el) return;
    // Pull the current KBLI selection from SharedSelection so Compare
    // mirrors whatever the Calculator / Permit Guide is showing.
    if (NP.SharedSelection && NP.SharedSelection.benchmarkIdx) {
      var idx = NP.SharedSelection.benchmarkIdx();
      if (idx >= 0 && idx < (NP.BENCHMARKS||[]).length) currentIndustry = idx;
    }
    _updateSlots();
    _updateRankingHighlights();

    if (!provA && !provB) {
      el.innerHTML = '<div class="cmp-empty">' +
        '<div style="font-size:28px;margin-bottom:10px">⊕</div>' +
        '<div style="font-size:13px;font-weight:600;color:var(--tx-primary);margin-bottom:6px">Select Two Provinces to Compare</div>' +
        '<div style="color:var(--tx-muted);font-size:11px;line-height:1.7">Click the <span style="color:#2DD4BF;font-weight:600">⊕ button</span> next to any province in the Rankings list on the left panel.<br>The first click sets Province A, the second sets Province B.</div>' +
      '</div>';
      return;
    }

    if (!provA || !provB) {
      var chosen = provA || provB;
      var slot = provA ? 'B' : 'A';
      var t = NP.Scoring.getTier(chosen.dynScore !== undefined ? chosen.dynScore : chosen.scores.final);
      var score = chosen.dynScore !== undefined ? chosen.dynScore : chosen.scores.final;
      var ICONS = { Energy:'⚡', Agriculture:'🌾', Maritime:'⚓', Industry:'🏭', Tourism:'🏖', Technology:'💻', Mining:'⛏' };
      el.innerHTML = '<div class="cmp-empty">' +
        '<div style="font-size:26px;margin-bottom:8px">' + (ICONS[chosen.sector] || '📍') + '</div>' +
        '<div style="font-size:16px;font-weight:700;color:' + t.t + ';margin-bottom:3px">' + chosen.name + '</div>' +
        '<div style="color:var(--tx-muted);font-size:10px;margin-bottom:16px">' + t.label + ' · Score ' + score.toFixed(1) + ' / 100</div>' +
        '<div style="font-size:11px;color:var(--tx-secondary);line-height:1.7">' +
          'Now click <span style="color:' + (slot==='B'?'#60A5FA':'#2DD4BF') + ';font-weight:600">⊕</span> on any other province in the Rankings list to set Province ' + slot +
        '</div>' +
      '</div>';
      return;
    }

    /* both set → full comparison */
    var sA = provA.scores, sB = provB.scores;
    var scoreA = provA.dynScore !== undefined ? provA.dynScore : sA.final;
    var scoreB = provB.dynScore !== undefined ? provB.dynScore : sB.final;
    var tA = NP.Scoring.getTier(scoreA), tB = NP.Scoring.getTier(scoreB);

    var types = [];
    var typesSeen = {};
    NP.BENCHMARKS.forEach(function(b, i) {
      if (!typesSeen[b.type]) { typesSeen[b.type] = true; types.push({ type:b.type, idx:i }); }
    });
    var bm = NP.BENCHMARKS[currentIndustry];

    function fmtPct(v) { return v != null ? (v*100).toFixed(1)+'%' : '—'; }
    function fmtGdp(v) { return v != null ? 'IDR '+v.toFixed(0)+'T' : '—'; }
    function fmtScore(v) { return v != null ? v.toFixed(1) : '—'; }
    function fmtUmp(v) { return v != null ? 'Rp '+(v/1e6).toFixed(2)+'M/mo' : '—'; }
    function fmtLand(v) { return v != null ? 'Rp '+(v/1e3).toFixed(0)+'K/sqm' : '—'; }
    function fmtLog(v) { return v != null ? 'IDR '+v+'M/TEU' : '—'; }
    function fmtInfra(v) { return v != null ? v+'/10' : '—'; }

    el.innerHTML =
      /* pillar breakdown */
      '<div class="cmp-section">' +
        '<div class="cmp-section-title">INVESTABILITY PILLARS (0–100)</div>' +
        '<div class="cmp-pillar-hdr-row">' +
          '<span style="color:' + tA.t + '">' + provA.name + '</span>' +
          '<span style="color:' + tB.t + '">' + provB.name + '</span>' +
        '</div>' +
        pillarRow('P1 Market ×35%',         sA.market, sB.market, '#60A5FA') +
        pillarRow('P2 Infrastructure ×30%', sA.infra,  sB.infra,  '#34D399') +
        pillarRow('P3 Cost ×20%',           sA.cost,   sB.cost,   '#F87171') +
        pillarRow('P4 Human Capital ×15%',  sA.human,  sB.human,  '#A78BFA') +
      '</div>' +

      /* metrics */
      '<div class="cmp-section">' +
        '<div class="cmp-section-title">KEY ECONOMIC METRICS</div>' +
        '<table class="cmp-metrics-table">' +
          '<thead><tr>' +
            '<th style="color:' + tA.t + ';text-align:right">' + provA.name + '</th>' +
            '<th>Metric</th>' +
            '<th style="color:' + tB.t + ';text-align:left">' + provB.name + '</th>' +
          '</tr></thead><tbody>' +
          metricRow('GDP 2025',        provA.gdp,      provB.gdp,      fmtGdp,  true,  'BPS Feb 2026') +
          metricRow('GDP Growth',      provA.gr,       provB.gr,       function(v){ return v?'+'+v.toFixed(1)+'%':'—'; }, true, 'BPS 2026') +
          metricRow('FDI 2025',        provA.fdi,      provB.fdi,      fmtGdp,  true,  'BKPM 2026') +
          metricRow('HDI 2025',        provA.hdi*100,  provB.hdi*100,  fmtScore,true,  'BPS Nov 2025') +
          metricRow('Poverty Rate',    provA.pov*100,  provB.pov*100,  fmtPct,  false, 'BPS Mar 2025') +
          metricRow('Unemployment',    provA.un*100,   provB.un*100,   fmtPct,  false, 'BPS Feb 2025') +
          metricRow('Min Wage UMP',    provA.ump,      provB.ump,      fmtUmp,  false, 'Kemnaker 2025') +
          metricRow('Industrial Land', provA.indLand,  provB.indLand,  fmtLand, false, 'KJPP 2024') +
          metricRow('Logistics Cost',  provA.logistics,provB.logistics,fmtLog,  false, 'WB LPI 2024') +
          metricRow('Port Score',      provA.port,     provB.port,     fmtInfra,true,  'BAPPENAS RCI') +
          metricRow('Power Score',     provA.power,    provB.power,    fmtInfra,true,  'BAPPENAS RCI') +
          metricRow('KEK Available',   provA.kek,      provB.kek,      function(v){ return v; }, true, 'Dewan Nasional KEK') +
        '</tbody></table>' +
      '</div>' +

      /* cost comparison */
      '<div class="cmp-section">' +
        '<div class="cmp-section-title">INDUSTRY COST COMPARISON <span style="font-weight:400;color:var(--tx-muted);font-size:9px">· same KBLI as Calculator / Permit Guide</span></div>' +
        '<div class="cmp-industry-sel">' +
          '<label>Industry (KBLI)</label>' +
          '<select class="calc-select" onchange="NP.Compare.setIndustry(this.value)">' +
            types.map(function(t2) {
              var subs = NP.BENCHMARKS.filter(function(b) { return b.type === t2.type; });
              return '<optgroup label="' + t2.type + '">' +
                subs.map(function(b) {
                  var idx = NP.BENCHMARKS.indexOf(b);
                  return '<option value="' + idx + '"' + (idx === currentIndustry ? ' selected' : '') + '>' + b.sub + ' — KBLI ' + b.kbli + '</option>';
                }).join('') +
              '</optgroup>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<div id="cmp-cost-body"></div>' +
      '</div>';

    renderCostCompare();
  }

  function show() {
    visible = true;
    var panel = document.getElementById('compare-panel');
    if (panel) panel.classList.add('open');
    render();
  }

  function hide() {
    visible = false;
    var panel = document.getElementById('compare-panel');
    if (panel) panel.classList.remove('open');
    _updateRankingHighlights();
  }

  function toggle() { if (visible) { hide(); } else { show(); } }

  function addProvince(prov) {
    if (!prov) return;
    /* smart slot assignment */
    if (!provA) {
      provA = prov; activeSlot = 'B';
    } else if (!provB && prov.id !== provA.id) {
      provB = prov; activeSlot = 'A';
    } else if (prov.id === (provA && provA.id)) {
      /* already A — do nothing */
    } else if (prov.id === (provB && provB.id)) {
      /* already B — do nothing */
    } else {
      /* both filled — replace active slot */
      if (activeSlot === 'A') { provA = prov; activeSlot = 'B'; }
      else { provB = prov; activeSlot = 'A'; }
    }
    if (!visible) { show(); } else { render(); }
    _updateRankingHighlights();
  }

  function removeProvince(slot) {
    if (slot === 'A') { provA = null; activeSlot = 'A'; }
    else { provB = null; activeSlot = 'B'; }
    render();
    _updateRankingHighlights();
  }

  function focusSlot(slot) {
    if ((slot === 'A' && provA) || (slot === 'B' && provB)) return; /* already filled */
    activeSlot = slot;
    _updateSlots();
    _updateRankingHighlights();
  }

  function setIndustry(idx) {
    currentIndustry = parseInt(idx);
    // Push to SharedSelection so the Calculator and Permit Guide also
    // reflect this KBLI choice next time they open.
    if (NP.SharedSelection && NP.BENCHMARKS) {
      var bm = NP.BENCHMARKS[currentIndustry];
      if (bm) {
        NP.SharedSelection.set({
          categoryId: bm.categoryId,
          activityIdx: bm.activityIdx
        });
      }
    }
    renderCostCompare();
  }

  // Subscribe to cross-panel selection changes — if the Calculator or
  // Permit Guide changes the KBLI, the Compare panel updates too.
  if (NP.SharedSelection && NP.SharedSelection.onChange) {
    NP.SharedSelection.onChange(function() {
      if (visible) render();
    });
  }

  return { show:show, hide:hide, toggle:toggle, addProvince:addProvince,
           removeProvince:removeProvince, focusSlot:focusSlot,
           setIndustry:setIndustry };
}());
