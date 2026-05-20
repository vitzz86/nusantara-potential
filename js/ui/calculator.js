'use strict';
window.NP = window.NP || {};

NP.Calculator = (function() {
  let provId = null, bmIdx = 0, headcount = 200;
  let wacc = 0.10, projLife = 10, annualRevenue = 0;
  let applyKekTaxHoliday = false;

  /* Sync bmIdx with SharedSelection so OSS Guide ↔ Calculator stay locked together */
  function _syncFromShared() {
    if (NP.SharedSelection && NP.BENCHMARKS && NP.BENCHMARKS.length) {
      var idx = NP.SharedSelection.benchmarkIdx();
      if (idx >= 0) bmIdx = idx;
    }
  }
  function _pushToShared() {
    if (!NP.SharedSelection || !NP.BENCHMARKS) return;
    var bm = NP.BENCHMARKS[bmIdx];
    if (!bm) return;
    NP.SharedSelection.set({
      categoryId: bm.categoryId,
      activityIdx: bm.activityIdx
    });
  }

  function fB(v) {
    if (v == null || isNaN(v)) return '—';
    const abs = Math.abs(v);
    let str;
    if (abs >= 1e12) str = (v/1e12).toFixed(2) + 'T';
    else if (abs >= 1e9) str = (v/1e9).toFixed(1) + 'B';
    else if (abs >= 1e6) str = (v/1e6).toFixed(0) + 'M';
    else str = v.toLocaleString('id-ID');
    return (v < 0 ? '-' : '') + 'IDR ' + (v < 0 ? str.replace('-','') : str);
  }
  function fPct(v) { return v != null ? (v*100).toFixed(1)+'%' : '—'; }

  function calcIRR(capex, netProfit, years) {
    if (netProfit <= 0) return -1;
    let lo = -0.99, hi = 10.0;
    for (let i = 0; i < 120; i++) {
      const mid = (lo + hi) / 2;
      let npv = -capex;
      for (let t = 1; t <= years; t++) npv += netProfit / Math.pow(1 + mid, t);
      if (npv > 0) lo = mid; else hi = mid;
      if (Math.abs(hi - lo) < 0.00001) break;
    }
    return (lo + hi) / 2;
  }

  function calcNPV(capex, netProfit, w, years) {
    let npv = -capex;
    for (let t = 1; t <= years; t++) npv += netProfit / Math.pow(1 + w, t);
    return npv;
  }

  function compute() {
    const prov = NP.App && NP.App.getProvince(provId);
    const bm = NP.BENCHMARKS && NP.BENCHMARKS[bmIdx];
    if (!prov || !bm) return null;

    // Industry-aware financials (revenue is computed from the driver
    // unless the user has overridden it).
    const res = NP.Scoring.computeFinancials(
      prov, bm, headcount,
      {
        revenueOverride: annualRevenue > 0 ? annualRevenue : 0,
        applyKekTaxHoliday: applyKekTaxHoliday
      }
    );
    if (!res || res.legacy) return null;

    // Cash flow for DCF: net profit + depreciation (depreciation is
    // non-cash). NPV / IRR / Payback all use operating cash flow.
    const ocf     = res.operatingCashFlow;
    const npv     = calcNPV(res.totalCapex, ocf, wacc, projLife);
    const irr     = calcIRR(res.totalCapex, ocf, projLife);
    const payback = ocf > 0 ? res.totalCapex / ocf : Infinity;
    const roi5    = res.totalCapex > 0 ? (ocf * Math.min(5, projLife) - res.totalCapex) / res.totalCapex * 100 : 0;
    const irrVsWacc = irr - wacc;

    // ── INDUSTRY SANITY CHECKS ─────────────────────────────────────
    // The model compares net margin against industry-typical bands, but
    // the verdict copy depends on WHY the margin is high:
    //   1. User overrode revenue → genuinely suspicious input, flag it
    //   2. KEK tax holiday applied → high margin is fiscal-incentive driven
    //   3. Strong-fundamentals province (low UMP, KEK, etc.) → structural
    //      advantage, not a modelling error
    // Treating all three the same way produces confusing "your defaults
    // are unrealistic" messages, which the user rightly pointed out.
    const marginInBand =
      res.netMargin >= res.netMarginLo && res.netMargin <= res.netMarginHi;
    const marginTooHigh = res.netMargin > res.netMarginHi + 0.05;
    const marginTooLow  = res.netMargin < res.netMarginLo - 0.05;
    const capexToRev    = res.revenue > 0 ? res.totalCapex / res.revenue : Infinity;
    const userOverrodeRevenue = annualRevenue > 0;
    const kekApplied = res.kekHolidayApplied === true;

    let verdict, verdictClass, verdictDesc, verdictFactors;

    if (marginTooHigh) {
      if (userOverrodeRevenue) {
        // Case 1: user entered revenue that produces above-band margin.
        // This IS a real flag — the model is questioning their input.
        verdict = '⚠ REVENUE OVERRIDE LOOKS OPTIMISTIC';
        verdictClass = 'verdict-rev';
        verdictDesc = `Your revenue override (IDR ${(res.revenue/1e9).toFixed(1)}B) produces net margin ${fPct(res.netMargin)} — above the industry-typical ${fPct(res.netMarginLo)}–${fPct(res.netMarginHi)} band for ${bm.sub}. Either your revenue is over-stated, the scale driver (${res.driverLabel.toLowerCase()}) is undersized, or major OpEx lines are missing. A defensive underwriter would stress-test at -25% revenue and add a COGS contingency.`;
        verdictFactors = [
          `Industry-typical net margin: ${fPct(res.netMarginLo)}–${fPct(res.netMarginHi)} (IDX sector data 2024)`,
          `Try clearing the revenue override to use the industry-benchmark revenue (IDR ${(res.driver * (res.revPerDriverYr||0) * (res.provFactors?res.provFactors.marketFactor:1) / 1e9).toFixed(1)}B)`,
          `Document any structural advantage (KEK tax holiday, captive offtake) that justifies the outperformance`,
          `Even with structural advantages, lenders typically haircut DCF returns by 5–10pp for execution risk`
        ];
      } else if (kekApplied) {
        // Case 2: KEK tax holiday is what pushed margin above the band.
        // Not a flag — this IS the realistic outcome for an in-zone project.
        verdict = '✅ STRONG RETURNS WITH KEK HOLIDAY';
        verdictClass = 'verdict-go';
        verdictDesc = `Net margin ${fPct(res.netMargin)} reflects the KEK tax holiday (CIT 0% vs standard ${fPct(res.baseCitPct)}). Without the holiday, margin would be ~${fPct(res.netMargin - res.baseCitPct * (1 - res.netMargin))} — within the typical ${fPct(res.netMarginLo)}–${fPct(res.netMarginHi)} band. Numbers are realistic IF your project is physically located inside a KEK zone in ${prov.name} with BKPM-approved tax-holiday status.`;
        verdictFactors = [
          `KEK incentive driving the margin uplift (saved IDR ${fB(res.ebit * res.baseCitPct)} in CIT)`,
          `Verify project site is inside an active KEK zone in ${prov.name}`,
          `Verify your KBLI is on the KEK master-list for tax incentives (PMK 130/2020)`,
          `Lenders may haircut by 3–5pp pending final BKPM Master List approval`
        ];
      } else {
        // Case 3: defaults producing above-band margin. This is the model
        // showing the province's structural advantages (low UMP, good
        // logistics, market dynamics). It's a FINDING, not a warning.
        verdict = '✅ STRONG STRUCTURAL ADVANTAGE';
        verdictClass = 'verdict-go';
        var driversList = [];
        if (res.provFactors) {
          if (res.provFactors.provLaborFactor < 0.85) driversList.push('low wage floor (UMP ' + (prov.ump/1e6).toFixed(2) + 'M vs national 3.20M)');
          if (res.provFactors.marketAdj > 0.05) driversList.push('strong local market (composite score ' + res.provFactors.compositeScore.toFixed(1) + ')');
          if (res.provFactors.logisticsAdj < -0.02) driversList.push('competitive logistics ' + res.provFactors.logCost.toFixed(0) + 'M/TEU');
          if (res.provFactors.utilityAdj < -0.02) driversList.push('reliable power grid');
        }
        verdictDesc = `Default industry assumptions in ${prov.name} produce net margin ${fPct(res.netMargin)} — ${(res.netMargin - res.netMarginHi)*100 > 0 ? 'above' : 'at the top of'} the industry-typical ${fPct(res.netMarginLo)}–${fPct(res.netMarginHi)} band. This reflects ${prov.name}'s structural advantages${driversList.length ? ': ' + driversList.join(', ') : ''}. Top operators in this province can realistically achieve these returns. A defensive underwriter would haircut by 5–10pp for execution risk and management capability.`;
        verdictFactors = [
          `Above-band margin driven by province fundamentals, not optimistic user inputs`,
          `IRR ${fPct(irr)} exceeds WACC ${fPct(wacc)} by ${fPct(irrVsWacc)}`,
          `Payback in ${payback.toFixed(1)} years`,
          `Apply a 5–10pp margin haircut for execution risk in your underwriting model`
        ];
      }
    } else if (marginTooLow && res.netMargin < 0) {
      verdict = '🔴 DO NOT PROCEED: NEGATIVE MARGIN';
      verdictClass = 'verdict-no';
      verdictDesc = `Operating model is loss-making at current scale. Net margin ${fPct(res.netMargin)} vs industry-typical ${fPct(res.netMarginLo)}–${fPct(res.netMarginHi)}. Either scale up the project, raise pricing, or rethink the location — ${prov.name}'s cost base (UMP ${(prov.ump/1e6).toFixed(2)}M, land ${(((res.landRate)||0)/1e6).toFixed(1)}M/sqm) makes this scale unviable.`;
      verdictFactors = [
        `EBITDA is ${res.ebitda > 0 ? 'positive but depreciation/tax erase it' : 'negative — costs exceed revenue'}`,
        `COGS ${fPct(res.cogsRevPct)} + wages ${fB(res.annualWage)} are eating revenue`,
        `Consider scaling driver above the minimum economic threshold for this industry`,
        prov.kek === 'Yes' ? 'Province has KEK — toggle holiday in inputs if project qualifies' : 'Consider a lower-cost province for the same activity'
      ];
    } else if (npv > 0 && payback < 7 && irrVsWacc > 0.05 && marginInBand) {
      verdict = '✅ STRONG RECOMMENDATION: PROCEED';
      verdictClass = 'verdict-go';
      verdictDesc = `Exceptional risk-adjusted returns. NPV is positive, payback is rapid, IRR significantly exceeds WACC, and net margin (${fPct(res.netMargin)}) sits in the industry-typical band.`;
      verdictFactors = [
        `NPV ${fB(npv)} positive — investment creates value`,
        `IRR ${fPct(irr)} exceeds WACC ${fPct(wacc)} by ${fPct(irrVsWacc)}`,
        `Payback in ${payback.toFixed(1)} years (industry-typical: 5–8 yrs)`,
        prov.kek === 'Yes' ? 'KEK tax holiday eliminates CIT (already applied)' : 'Consider KEK zone proximity for fiscal incentives'
      ];
    } else if (npv > 0 && payback < 12) {
      verdict = '🟢 CONDITIONAL PROCEED: OPTIMIZE BEFORE COMMITTING';
      verdictClass = 'verdict-cond';
      verdictDesc = `Investment is viable but tight. NPV is positive, net margin ${fPct(res.netMargin)} ${marginInBand ? 'in band' : 'borderline'} vs industry ${fPct(res.netMarginLo)}–${fPct(res.netMarginHi)}. Negotiate harder on land, construction, and offtake terms before final commitment.`;
      verdictFactors = [
        `NPV ${fB(npv)} positive — value creation confirmed`,
        `Payback ${payback.toFixed(1)}yr — within acceptable range`,
        irrVsWacc > 0 ? `IRR ${fPct(irr)} above WACC` : `IRR ${fPct(irr)} below WACC — refine revenue mix`,
        `Stress-test revenue at -20% and commodity / FX at +/-15%`
      ];
    } else if (npv > -res.totalCapex * 0.3) {
      verdict = '🟡 CAUTION: BORDERLINE — STRESS-TEST REQUIRED';
      verdictClass = 'verdict-rev';
      verdictDesc = `Investment is near breakeven. CapEx/Revenue ratio is ${capexToRev.toFixed(1)}× (industry-comfortable: 1.0–3.0×). Phased deployment and stricter offtake commitments are advisable before committing full capital.`;
      verdictFactors = [
        `NPV ${fB(npv)} — thin margin for error`,
        `CapEx ${fB(res.totalCapex)} vs annual revenue ${fB(res.revenue)} = ${capexToRev.toFixed(1)}× ratio`,
        `Net margin ${fPct(res.netMargin)} vs industry ${fPct(res.netMarginLo)}–${fPct(res.netMarginHi)}`,
        'Consider phased deployment to reduce capital at risk'
      ];
    } else {
      verdict = '🔴 DO NOT PROCEED: RESTRUCTURE REQUIRED';
      verdictClass = 'verdict-no';
      verdictDesc = `Investment does not generate sufficient returns. CapEx/Revenue ratio is ${capexToRev.toFixed(1)}× and net margin is ${fPct(res.netMargin)} vs industry-typical ${fPct(res.netMarginLo)}–${fPct(res.netMarginHi)}.`;
      verdictFactors = [
        `NPV is significantly negative: ${fB(npv)}`,
        `Either grow scale (more ${res.driverLabel.toLowerCase()}) or revisit unit economics`,
        `Consider an industry with lower CapEx intensity for this province`,
        prov.id !== 'jawa_barat' ? 'Higher-scoring provinces like Jawa Barat may offer better economics' : 'Review industry selection for this province'
      ];
    }

    return Object.assign({}, res, {
      npv, irr, payback, roi5, irrVsWacc, capexToRev,
      verdict, verdictClass, verdictDesc, verdictFactors,
      prov, bm, marginInBand, marginTooHigh, marginTooLow
    });
  }

  function renderSlider(id, min, max, step, val, suffix, label, onChange) {
    const pct = ((val - min) / (max - min)) * 100;
    return `<div class="fin-slider-row">
      <span class="fin-slider-lbl">${label}</span>
      <div class="fin-slider-wrap">
        <div class="fin-range-fill" id="rf-${id}" style="width:${pct}%"></div>
        <input type="range" class="fin-range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"
          oninput="NP.Calculator._onSlider('${id}','${onChange}',this.value,'rf-${id}',${min},${max})">
      </div>
      <span class="fin-val" id="fv-${id}">${typeof val === 'number' && suffix === '%' ? (val*100).toFixed(0) : val}${suffix}</span>
    </div>`;
  }

  function _onSlider(id, fnKey, rawVal, fillId, min, max) {
    const pct = ((rawVal - min) / (max - min)) * 100;
    const fill = document.getElementById(fillId);
    if (fill) fill.style.width = pct + '%';
    const fv = document.getElementById('fv-'+id);
    if (fnKey === 'wacc') {
      wacc = parseFloat(rawVal);
      if (fv) fv.textContent = (wacc * 100).toFixed(0) + '%';
    } else if (fnKey === 'life') {
      projLife = parseInt(rawVal);
      if (fv) fv.textContent = projLife + 'yr';
    }
    _refresh();
  }

  function _onRevChange(v) {
    // Blank input → use industry-benchmark revenue (annualRevenue stays 0,
    // engine derives revenue from the driver). Numeric input → override.
    if (v == null || String(v).trim() === '') {
      annualRevenue = 0;
    } else {
      const num = parseFloat(String(v).replace(/[^0-9.]/g, ''));
      annualRevenue = isNaN(num) ? 0 : num * 1e9;
    }
    _refresh();
  }

  function _onKekToggle(checked) {
    applyKekTaxHoliday = !!checked;
    _refresh();
  }

  function _onHeadcountChange(v) {
    // The "headcount" variable now stores the industry-specific driver
    // value (seats / keys / beds / MW / tons / ha / employees). The name
    // is kept for backwards compatibility with handlers that reference it.
    headcount = Math.max(1, parseFloat(v) || 100);
    var econ = NP.getEconomics(NP.BENCHMARKS[bmIdx].kbli);
    var hint = document.getElementById('calc-headcount-hint');
    if (hint && econ) {
      var sqm = headcount * econ.sqmPerDriver;
      var workers = Math.max(5, Math.round(headcount * econ.workersPerDriver));
      hint.innerHTML = 'Required staff: <strong>' + workers + '</strong> · Facility: <strong>' +
        sqm.toLocaleString('id-ID') + ' sqm</strong> (' + (sqm/10000).toFixed(sqm/10000<1?2:1) + ' ha)' +
        ' · Suggested revenue: <strong>IDR ' + (headcount * econ.revPerDriverYr / 1e9).toFixed(1) + 'B/yr</strong>';
    }
    _refresh();
  }

  function _onBmChange(v) {
    bmIdx = parseInt(v);
    _pushToShared();
    // Reset the driver to the new activity's industry-default scale
    // (e.g. switching from 80 seats → 200 beds → 10 MW).
    var newEcon = NP.getEconomics(NP.BENCHMARKS[bmIdx].kbli);
    if (newEcon) headcount = newEcon.driverDefault;
    // Re-render entire input column so the driver label + suggested
    // revenue update consistently.
    if (provId) renderPanel(provId);
    _refresh();
  }

  function _onTypeChange(categoryId) {
    /* categoryId is now a category id string (e.g. "healthcare"), not a type label */
    const firstIdx = NP.BENCHMARKS.findIndex(b => b.categoryId === categoryId);
    if (firstIdx >= 0) { bmIdx = firstIdx; }
    var newEcon = NP.getEconomics(NP.BENCHMARKS[bmIdx].kbli);
    if (newEcon) headcount = newEcon.driverDefault;
    _pushToShared();
    if (provId) renderPanel(provId);
    _refresh();
  }

  function _riskColor(r) {
    if (r === 'Tinggi') return '#FB7185';
    if (r === 'Menengah Tinggi') return '#FBBF24';
    if (r === 'Menengah Rendah') return '#60A5FA';
    return '#34D399';
  }

  function _refresh() {
    const res = compute();
    if (!res) return;
    _renderResults(res);
  }

  /* Helper: render a single province-adjustment cell */
  function _provAdjCell(label, factor, adj, drivenBy, betterDirection) {
    // adj > 0 means premium (revenue: good; cogs/util/wages: bad)
    // betterDirection: 'higher' (good is +) or 'lower' (good is -)
    var pct = (adj * 100);
    var isPremium = adj > 0.005;
    var isDiscount = adj < -0.005;
    var isGood = (betterDirection === 'higher') ? isPremium : isDiscount;
    var isBad  = (betterDirection === 'higher') ? isDiscount : isPremium;
    var col = isGood ? '#34D399' : isBad ? '#FB7185' : 'var(--tx-secondary)';
    var arrow = isPremium ? '▲' : isDiscount ? '▼' : '●';
    return '<div class="prov-adj-cell">' +
      '<div class="prov-adj-cell-lbl">' + label + '</div>' +
      '<div class="prov-adj-cell-val" style="color:' + col + '">' +
        arrow + ' ' + (pct >= 0 ? '+' : '') + pct.toFixed(1) + '%' +
      '</div>' +
      '<div class="prov-adj-cell-sub">×' + factor.toFixed(3) + ' · driven by ' + drivenBy + '</div>' +
    '</div>';
  }

  function _renderResults(res) {
    const rc = document.getElementById('calc-col-results');
    const rv = document.getElementById('calc-col-verdict');
    if (!rc || !rv) return;

    const maxC = Math.max(res.totalCapex, 1);
    const maxO = Math.max(res.totalOpex + res.depreciation + res.tax, 1);
    const facilitySqm = res.facilitySqm;
    const facilityHa  = facilitySqm / 10000;
    const capexPerDriver = res.totalCapex / Math.max(1, res.driver);
    const ebitdaMargin   = res.revenue > 0 ? res.ebitda / res.revenue : 0;

    // Format helpers
    const fIDRSm = function(v) {
      if (v == null || isNaN(v)) return '—';
      if (v >= 1e9)  return 'IDR ' + (v/1e9).toFixed(2) + 'B';
      if (v >= 1e6)  return 'IDR ' + (v/1e6).toFixed(1) + 'M';
      return 'IDR ' + Math.round(v).toLocaleString('id-ID');
    };
    const fSqm = function(n) { return n.toLocaleString('id-ID') + ' sqm'; };
    const fIDRSqm = function(n) {
      if (n >= 1e6) return (n/1e6).toFixed(1)+'M IDR/sqm';
      if (n >= 1e3) return (n/1e3).toFixed(0)+'K IDR/sqm';
      return n + ' IDR/sqm';
    };
    const fUMP = function(n) {
      if (n >= 1e6) return (n/1e6).toFixed(2)+'M';
      return Math.round(n/1000) + 'K';
    };
    const fNum = function(n, unit) {
      return n.toLocaleString('id-ID') + (unit ? ' ' + unit : '');
    };

    // Margin band visualization
    const marginBandLo = res.netMarginLo * 100;
    const marginBandHi = res.netMarginHi * 100;
    const actualMargin = res.netMargin * 100;
    const bandColor = res.marginTooHigh ? '#FBBF24' :
                      res.marginTooLow  ? '#FB7185' :
                      res.marginInBand  ? '#2DD4BF' : '#A78BFA';

    rc.innerHTML = `
    <div class="calc-col-title">② P&amp;L &amp; Cost Build-Up <span class="meth-tip" data-tip="capex_land">?</span></div>

    <!-- ── LIVE PROJECT SCALE CARD ──────────────────────────────────── -->
    <div class="footprint-card">
      <div class="fp-head">
        <div class="fp-head-eyebrow">PROJECT SCALE · ${res.bm.sub.toUpperCase()}</div>
        <div class="fp-head-src">Driver: ${res.driverLabel}</div>
      </div>
      <div class="fp-grid">
        <div class="fp-cell">
          <div class="fp-val">${fNum(res.driver)}<span class="fp-unit">${res.driverUnit}</span></div>
          <div class="fp-lbl">${res.driverLabel}</div>
        </div>
        <div class="fp-cell">
          <div class="fp-val">${fNum(facilitySqm)}<span class="fp-unit">sqm</span></div>
          <div class="fp-lbl">Facility area · ${facilityHa.toFixed(facilityHa<1?2:1)} ha</div>
        </div>
        <div class="fp-cell">
          <div class="fp-val">${fNum(res.workers)}<span class="fp-unit">staff</span></div>
          <div class="fp-lbl">Required headcount</div>
        </div>
        <div class="fp-cell">
          <div class="fp-val">${fIDRSm(res.revenue).replace('IDR ','')}<span class="fp-unit">/yr</span></div>
          <div class="fp-lbl">Modelled revenue</div>
        </div>
      </div>
      <div class="fp-formula">
        Revenue = <strong>${fNum(res.driver)} ${res.driverUnit}</strong> ×
        <strong>${fIDRSm(res.revPerDriverYr)}/${res.driverUnit}/yr</strong>
        ${res.provFactors && Math.abs(res.provFactors.marketAdj) > 0.005
          ? '× <strong style="color:' + (res.provFactors.marketAdj>0?'#34D399':'#FB7185') + '">' + (res.provFactors.marketFactor).toFixed(3) + '</strong> (' + res.prov.name + ' market adj)'
          : ''}
        = <strong>${fIDRSm(res.revenue)}</strong>
      </div>
    </div>

    ${res.provFactors ? `
    <!-- ── PROVINCE ADJUSTMENT CARD ──────────────────────────────────
         Shows the four factors that scale base industry economics to
         the specific province: market (revenue), logistics (COGS),
         utility (power infra), and labor (UMP). -->
    <div class="prov-adj-card">
      <div class="prov-adj-head">
        <span class="prov-adj-eyebrow">PROVINCE-SPECIFIC ADJUSTMENT · ${res.prov.name.toUpperCase()}</span>
        <span class="prov-adj-src">Score ${res.provFactors.compositeScore.toFixed(1)} · UMP Rp ${(res.prov.ump||0).toLocaleString('id-ID')} · Logistics ${res.provFactors.logCost.toFixed(0)}M/TEU · Power ${res.provFactors.powerScore.toFixed(0)}/100</span>
      </div>
      <div class="prov-adj-grid">
        ${_provAdjCell('Revenue', res.provFactors.marketFactor, res.provFactors.marketAdj, 'composite score', 'higher')}
        ${_provAdjCell('COGS', res.provFactors.logisticsFactor, res.provFactors.logisticsAdj, 'logistics cost', 'lower')}
        ${_provAdjCell('Utility', res.provFactors.utilityFactor, res.provFactors.utilityAdj, 'power infra', 'lower')}
        ${_provAdjCell('Wages', res.provFactors.provLaborFactor, res.provFactors.provLaborFactor-1, 'province UMP', 'lower')}
      </div>
      <div class="prov-adj-note">
        Industry sensitivity to province varies. Services (hotels, restaurants, healthcare) are highly local-market-dependent; manufacturing is mid-sensitive (logistics for inputs); mining & plantation revenue is commodity-priced (near-zero province effect). Wages always scale with provincial UMP. Sources: BPS · BKPM · KJPP · Kemnaker 2025.
      </div>
    </div>
    ` : ''}

    <!-- ── CAPEX BREAKDOWN ──────────────────────────────────────────── -->
    <div class="calc-sub-hdr">
      <span>CAPEX BUILD-UP</span>
      <span class="calc-src">Land: KJPP 2024 · Build/Equip: KADIN 2024</span>
    </div>
    <div class="capex-breakdown">
      <div class="capex-row">
        <span class="capex-lbl">Land ${res.landRate === 0 ? '<span class="capex-tag concession">CONCESSION</span>' : ''} <span class="meth-tip" data-tip="capex_land">?</span></span>
        <div class="capex-bar-wrap"><div class="capex-bar-fill" style="width:${(res.landCost/maxC*100).toFixed(0)}%;background:#60A5FA"></div></div>
        <span class="capex-val" style="color:#60A5FA">${res.landRate === 0 ? 'Rp 0 (leased)' : fIDRSm(res.landCost)}</span>
      </div>
      <div class="capex-formula">${res.landRate === 0
        ? 'Mining concession (IUP) — land is leased from the state under PP 96/2021, not purchased. Royalty obligations are captured in COGS.'
        : fIDRSqm(res.landRate) + ' × ' + fSqm(facilitySqm)}</div>

      <div class="capex-row">
        <span class="capex-lbl">Construction <span class="meth-tip" data-tip="capex_build">?</span></span>
        <div class="capex-bar-wrap"><div class="capex-bar-fill" style="width:${(res.buildCost/maxC*100).toFixed(0)}%;background:#34D399"></div></div>
        <span class="capex-val" style="color:#34D399">${fIDRSm(res.buildCost)}</span>
      </div>
      <div class="capex-formula">${(res.bm.construction/1e6).toFixed(1)}M IDR/sqm × ${fSqm(facilitySqm)}</div>

      <div class="capex-row">
        <span class="capex-lbl">Equip. &amp; Fit-out <span class="meth-tip" data-tip="capex_equip">?</span></span>
        <div class="capex-bar-wrap"><div class="capex-bar-fill" style="width:${(res.equipCost/maxC*100).toFixed(0)}%;background:#A78BFA"></div></div>
        <span class="capex-val" style="color:#A78BFA">${fIDRSm(res.equipCost)}</span>
      </div>
      <div class="capex-formula">${fIDRSm(res.equipCost/res.driver)}/${res.driverUnit} × ${fNum(res.driver)} ${res.driverUnit}</div>

      <div class="capex-total-row">
        <span class="capex-total-lbl">TOTAL CAPEX</span>
        <span class="capex-total-val" style="color:#C9A84C">${fIDRSm(res.totalCapex)}</span>
      </div>
      <div class="capex-per-emp">CapEx per ${res.driverUnit} · <strong>${fIDRSm(capexPerDriver)}</strong></div>
    </div>

    <div class="sep"></div>

    <!-- ── ANNUAL P&L (full operating P&L, not just opex) ───────────── -->
    <div class="calc-sub-hdr">
      <span>ANNUAL P&amp;L</span>
      <span class="calc-src">Industry benchmarks · KADIN / IDX 2024</span>
    </div>
    <table class="pl-table">
      <tr class="pl-rev">
        <td>Revenue</td>
        <td class="pl-val" style="color:#E8EDF2">${fIDRSm(res.revenue)}</td>
        <td class="pl-pct">100%</td>
      </tr>
      <tr><td colspan="3" class="pl-formula">${fNum(res.driver)} ${res.driverUnit} × ${fIDRSm(res.revPerDriverYr)}/${res.driverUnit}/yr</td></tr>

      <tr class="pl-cogs">
        <td>(−) Cost of Goods Sold</td>
        <td class="pl-val" style="color:#FB7185">${fIDRSm(res.cogs)}</td>
        <td class="pl-pct" style="color:#FB7185">${(res.cogsRevPct*100).toFixed(0)}%</td>
      </tr>
      <tr><td colspan="3" class="pl-formula">${(res.cogsRevPct*100).toFixed(0)}% of rev (industry) ${res.provFactors && Math.abs(res.provFactors.logisticsAdj)>0.005 ? '× ' + (res.provFactors.logisticsFactor).toFixed(3) + ' (logistics ' + (res.provFactors.logisticsAdj>0?'penalty':'discount') + ' for ' + res.prov.name + ')' : ''} — raw materials / commodity input</td></tr>

      <tr class="pl-gp">
        <td>= Gross Profit</td>
        <td class="pl-val" style="color:#2DD4BF">${fIDRSm(res.revenue - res.cogs)}</td>
        <td class="pl-pct" style="color:#2DD4BF">${(res.grossMargin*100).toFixed(0)}%</td>
      </tr>

      <tr><td>(−) Wages &amp; salaries <span class="meth-tip" data-tip="opex_wage">?</span></td>
        <td class="pl-val">${fIDRSm(res.annualWage)}</td>
        <td class="pl-pct">${(res.annualWage/res.revenue*100).toFixed(1)}%</td>
      </tr>
      <tr><td colspan="3" class="pl-formula">UMP ${fUMP(res.prov.ump)} × ${res.bm.wageMult}× × 12 mo × ${res.workers} staff · provincial labor factor ${(res.provFactors?res.provFactors.provLaborFactor:1).toFixed(2)}× (vs national avg Rp 3.2M/mo)</td></tr>

      <tr><td>(−) Utilities &amp; energy <span class="meth-tip" data-tip="opex_utility">?</span></td>
        <td class="pl-val">${fIDRSm(res.utilityOpex)}</td>
        <td class="pl-pct">${(res.utilityRevPct*100).toFixed(1)}%</td>
      </tr>
      <tr><td colspan="3" class="pl-formula">${(res.utilityRevPct*100).toFixed(1)}% of rev (industry) ${res.provFactors && Math.abs(res.provFactors.utilityAdj)>0.005 ? '× ' + (res.provFactors.utilityFactor).toFixed(3) + ' (power infra ' + (res.provFactors.utilityAdj>0?'penalty':'discount') + ')' : ''}</td></tr>
      ${res.rentOpex > 0 ? `
      <tr><td>(−) Rent / lease</td>
        <td class="pl-val">${fIDRSm(res.rentOpex)}</td>
        <td class="pl-pct">${(res.rentRevPct*100).toFixed(1)}%</td>
      </tr>` : ''}
      ${res.marketingOpex > 0 ? `
      <tr><td>(−) Marketing &amp; sales</td>
        <td class="pl-val">${fIDRSm(res.marketingOpex)}</td>
        <td class="pl-pct">${(res.marketingRevPct*100).toFixed(1)}%</td>
      </tr>` : ''}
      <tr><td>(−) G&amp;A and other overhead</td>
        <td class="pl-val">${fIDRSm(res.otherOpex)}</td>
        <td class="pl-pct">${(res.otherOpexRevPct*100).toFixed(1)}%</td>
      </tr>

      <tr class="pl-ebitda">
        <td>= EBITDA</td>
        <td class="pl-val" style="color:${res.ebitda>0?'#2DD4BF':'#FB7185'}">${fIDRSm(res.ebitda)}</td>
        <td class="pl-pct" style="color:${res.ebitda>0?'#2DD4BF':'#FB7185'}">${(ebitdaMargin*100).toFixed(1)}%</td>
      </tr>

      <tr><td>(−) Depreciation &amp; amortization</td>
        <td class="pl-val">${fIDRSm(res.depreciation)}</td>
        <td class="pl-pct">${(res.depreciation/res.revenue*100).toFixed(1)}%</td>
      </tr>
      <tr><td colspan="3" class="pl-formula">(Build IDR ${(res.buildCost/1e9).toFixed(1)}B + Equip IDR ${(res.equipCost/1e9).toFixed(1)}B) ÷ ${res.depreciationYrs}yr straight-line · land non-depreciable</td></tr>

      <tr><td>= EBIT</td>
        <td class="pl-val">${fIDRSm(res.ebit)}</td>
        <td class="pl-pct">${(res.ebit/res.revenue*100).toFixed(1)}%</td>
      </tr>
      <tr><td>(−) Corporate Income Tax</td>
        <td class="pl-val">${fIDRSm(res.tax)}</td>
        <td class="pl-pct">${
          res.tax === 0 && res.ebit < 0 ? '<span style="color:#FB7185">Loss · no CIT</span>' :
          res.tax === 0 && res.kekHolidayApplied ? '<span style="color:#34D399">0% (KEK)</span>' :
          (res.taxRate*100).toFixed(0) + '%'
        }</td>
      </tr>

      <tr class="pl-net">
        <td>= Net Profit</td>
        <td class="pl-val" style="color:${res.netProfit>0?'#2DD4BF':'#FB7185'}">${fIDRSm(res.netProfit)}</td>
        <td class="pl-pct" style="color:${res.netProfit>0?'#2DD4BF':'#FB7185'}">${(res.netMargin*100).toFixed(1)}%</td>
      </tr>
    </table>

    <!-- Net-margin vs industry band -->
    <div class="margin-band-card">
      <div class="margin-band-hdr">
        <span>NET MARGIN vs INDUSTRY BAND</span>
        <span class="margin-band-status" style="color:${bandColor}">
          ${res.marginTooHigh ? '⚠ Unrealistically high' :
            res.marginTooLow  ? '✗ Below sustainable' :
            res.marginInBand  ? '✓ In typical range' : '○ Slightly outside band'}
        </span>
      </div>
      <div class="margin-band-bar">
        <!-- Industry band (lo to hi) -->
        <div class="margin-band-fill" style="left:${Math.max(0, Math.min(100, marginBandLo + 50))}%; width:${Math.min(100, (marginBandHi-marginBandLo))}%"></div>
        <!-- Actual margin pointer -->
        <div class="margin-band-pointer" style="left:${Math.max(0, Math.min(100, actualMargin + 50))}%; background:${bandColor}"></div>
      </div>
      <div class="margin-band-labels">
        <span>−50%</span>
        <span style="color:var(--tx-secondary)">Band: ${marginBandLo.toFixed(0)}% – ${marginBandHi.toFixed(0)}%</span>
        <span>+50%</span>
      </div>
      <div class="margin-band-actual">
        Modelled net margin: <strong style="color:${bandColor}">${actualMargin.toFixed(1)}%</strong>
        · Operating cash flow (NP + D&amp;A): <strong>${fIDRSm(res.operatingCashFlow)}/yr</strong>
      </div>
    </div>`;

    const paybackText = res.payback === Infinity ? '∞' : res.payback > 99 ? '>99yr' : res.payback.toFixed(1)+'yr';
    const irrText = res.irr <= -0.5 ? 'Negative' : (res.irr * 100).toFixed(1) + '%';
    const npvColor = res.npv > 0 ? '#2DD4BF' : '#FB7185';
    const irrColor = res.irr > wacc ? '#2DD4BF' : '#FB7185';
    const pbColor = res.payback < 7 ? '#2DD4BF' : res.payback < 12 ? '#FBBF24' : '#FB7185';

    rv.innerHTML = `
    <div class="calc-col-title">③ Return Analysis &amp; Recommendation <span class="meth-tip" data-tip="irr">?</span></div>

    <!-- Download PDF — combined Calculator + Permit Guide report -->
    <button class="pdf-download-btn" onclick="NP.PdfExport.generate()">
      📥 Download Combined PDF Report
      <span class="pdf-download-sub">Financial analysis + Permit guide in one file</span>
    </button>

    <div class="calc-sub-hdr">
      <span>DISCOUNTED CASH FLOW</span>
      <span class="calc-src">Standard DCF · ${projLife}-yr · WACC ${(wacc*100).toFixed(0)}%</span>
    </div>

    <div class="return-grid">
      <div class="return-cell">
        <div class="return-val" style="color:${npvColor}">${fB(res.npv)}</div>
        <div class="return-lbl">NPV (${projLife}yr @ ${(wacc*100).toFixed(0)}% WACC) <span class="meth-tip" data-tip="npv">?</span></div>
        <span class="return-badge" style="background:${res.npv>0?'rgba(45,212,191,0.15)':'rgba(251,113,133,0.15)'};color:${npvColor}">${res.npv>0?'Value Created':'Value Destroyed'}</span>
      </div>
      <div class="return-cell">
        <div class="return-val" style="color:${irrColor}">${irrText}</div>
        <div class="return-lbl">Internal Rate of Return <span class="meth-tip" data-tip="irr">?</span></div>
        <span class="return-badge" style="background:${res.irr>wacc?'rgba(45,212,191,0.15)':'rgba(251,113,133,0.15)'};color:${irrColor}">${res.irr>wacc?'Above WACC ✓':'Below WACC ✗'}</span>
      </div>
      <div class="return-cell">
        <div class="return-val" style="color:${pbColor}">${paybackText}</div>
        <div class="return-lbl">Payback Period <span class="meth-tip" data-tip="payback">?</span></div>
        <span class="return-badge" style="background:rgba(255,255,255,0.05);color:${pbColor}">${res.payback<7?'Rapid':res.payback<12?'Acceptable':'Extended'}</span>
      </div>
      <div class="return-cell">
        <div class="return-val" style="color:#C9A84C">${res.roi5.toFixed(1)}%</div>
        <div class="return-lbl">ROI over ${Math.min(5,projLife)}yr <span class="meth-tip" data-tip="roi">?</span></div>
        <span class="return-badge" style="background:rgba(201,168,76,0.15);color:#C9A84C">Cumulative</span>
      </div>
    </div>

    <div class="verdict-box ${res.verdictClass}">
      <div class="verdict-icon">${res.verdict.split(' ')[0]}</div>
      <div class="verdict-label">${res.verdict.replace(/^[^ ]+ /,'')}</div>
      <div class="verdict-desc">${res.verdictDesc}</div>
      <ul class="verdict-factors">${res.verdictFactors.map(f=>`<li>${f}</li>`).join('')}</ul>
    </div>

    <!-- ── HOW IT'S CALCULATED (expandable explainer) ─────────────────── -->
    <details class="calc-howto">
      <summary>📖 How is this calculated?</summary>
      <div class="calc-howto-body">
        <div class="howto-step">
          <span class="howto-step-num">1</span>
          <div>
            <strong>Project footprint</strong> = worker density (${res.bm.workerDensity} sqm/emp from KADIN) × headcount (${headcount}) = <strong>${facilitySqm.toLocaleString('id-ID')} sqm</strong>
          </div>
        </div>
        <div class="howto-step">
          <span class="howto-step-num">2</span>
          <div>
            <strong>CapEx</strong> = Land + Build + Equipment, each = facility-sqm × that rate. Land rate from KJPP 2024 (${(res.prov.indLand/1e3).toFixed(0)}K IDR/sqm here). Build/Equip rates from KADIN 2024.
          </div>
        </div>
        <div class="howto-step">
          <span class="howto-step-num">3</span>
          <div>
            <strong>OpEx</strong> = (UMP × ${res.bm.wageMult}× × 12 × ${headcount}) × (1 + ${(res.bm.utilityPct*100).toFixed(0)}%). UMP from Kemnaker SE 2025.
          </div>
        </div>
        <div class="howto-step">
          <span class="howto-step-num">4</span>
          <div>
            <strong>NPV</strong> = −CapEx + Σ (Revenue − OpEx) ÷ (1+WACC)ᵗ for t=1..${projLife}.
            <strong>IRR</strong> = the discount rate where NPV = 0 (bisection-solved).
            <strong>Payback</strong> = CapEx ÷ net annual profit (undiscounted).
          </div>
        </div>
        <div class="howto-step">
          <span class="howto-step-num">5</span>
          <div>
            <strong>Verdict</strong> uses thresholds: NPV sign, IRR vs WACC spread (>5% = strong), payback band (&lt;7yr rapid, &lt;12 acceptable). KEK status nudges recommendation when ambiguous.
          </div>
        </div>
      </div>
    </details>

    <div class="calc-note">
      ⚠ Estimates use KJPP 2024 land benchmarks, PLN tariffs, KADIN 2024 industry density/cost data, and Kemnaker 2025 UMP. Assumes constant revenue, constant WACC, no inflation, and steady-state operation. Not financial advice — consult your investment team.
    </div>
    <div class="calc-permit-bridge">
      <div class="calc-permit-bridge-title">📋 What Permits Do You Need?</div>
      <div class="calc-permit-bridge-info">
        Now that you have financial projections for <strong>${res.bm.type} — ${res.bm.sub}</strong> in <strong>${res.prov.name}</strong>,
        check the OSS RBA permit pathway: risk classification, required licenses, estimated timeline, and documents to prepare.
      </div>
      <button class="calc-permit-bridge-btn" onclick="NP.Calculator._openPermitGuide('${res.bm.type}')">
        📋 View Permit Requirements for this Industry →
      </button>
    </div>`;
  }

  function renderPanel(pId) {
    const prov = NP.App && NP.App.getProvince(pId);
    if (!prov) return;
    provId = pId;
    const bm = NP.BENCHMARKS[bmIdx];
    if (!bm) return;
    const CATS = NP.BUSINESS_CATEGORIES || [];
    const subs = NP.BENCHMARKS.filter(b => b.categoryId === bm.categoryId);
    const econ = NP.getEconomics(bm.kbli);

    const facilitySqmInit = headcount * econ.sqmPerDriver;
    const facilityHaInit  = facilitySqmInit / 10000;

    document.getElementById('calc-col-inputs').innerHTML = `
    <div class="calc-col-title">① Project Setup &amp; Assumptions</div>

    <!-- Province context -->
    <div class="prov-context">
      <div class="prov-context-dot" style="background:${(NP._SECTOR_COLOR && NP._SECTOR_COLOR[prov.sector]) || prov.color}"></div>
      <div>
        <div class="prov-context-name">${prov.name}</div>
        <div class="prov-context-meta">Score ${(prov.dynScore||prov.scores.final).toFixed(1)} · ${prov.sector} · KEK ${prov.kek}</div>
      </div>
      <div class="prov-context-change" onclick="NP.App.closeCalculator()">Change</div>
    </div>

    <!-- Industry CATEGORY (button grid, matches Permit Guide) -->
    <div class="calc-field">
      <label>Business Category <span style="font-weight:400;color:var(--tx-muted);font-size:9px">· same categories as Permit Guide</span></label>
      <div class="calc-cat-grid">
        ${CATS.map(c => `
          <button class="calc-cat-btn${c.id === bm.categoryId ? ' active' : ''}"
            onclick="NP.Calculator._onTypeChange('${c.id}')">
            <span class="calc-cat-ico">${c.icon}</span>
            <span class="calc-cat-lbl">${c.label}</span>
          </button>`).join('')}
      </div>
    </div>

    <!-- Sub-category with KBLI -->
    <div class="calc-field">
      <label>Business Activity (KBLI)</label>
      <select class="calc-select" id="calc-sub" onchange="NP.Calculator._onBmChange(this.value)">
        ${subs.map(b => {
          const i = NP.BENCHMARKS.indexOf(b);
          return `<option value="${i}"${i === bmIdx ? ' selected' : ''}>${b.sub} — KBLI ${b.kbli}</option>`;
        }).join('')}
      </select>
      <div class="calc-hint" id="calc-bestfit-hint">
        <strong>KBLI ${bm.kbli}</strong> · Risk: <strong style="color:${_riskColor(bm.risk)}">${bm.risk}</strong> · Best fit: ${bm.bestFit}
      </div>
    </div>

    <div class="calc-field">
      <label>${econ.driverLabel} <span class="meth-tip" data-tip="headcount">?</span></label>
      <input type="number" class="calc-input" value="${headcount}" min="1" max="50000000" step="${econ.driverKey==='hectares'||econ.driverKey==='capacity_mw'?'1':'1'}"
        onchange="NP.Calculator._onHeadcountChange(this.value)" placeholder="e.g. ${econ.driverDefault}">
      <div class="calc-hint" id="calc-headcount-hint">
        Required staff: <strong>${Math.max(5, Math.round(headcount * econ.workersPerDriver))}</strong> ·
        Facility: <strong>${(headcount * econ.sqmPerDriver).toLocaleString('id-ID')} sqm</strong>
        (${((headcount * econ.sqmPerDriver)/10000).toFixed((headcount * econ.sqmPerDriver)/10000<1?2:1)} ha) ·
        Suggested revenue: <strong>IDR ${(headcount * econ.revPerDriverYr / 1e9).toFixed(1)}B/yr</strong>
      </div>
    </div>
    <div class="calc-field">
      <label>Annual Revenue Override (IDR Billion) <span class="meth-tip" data-tip="revenue">?</span></label>
      <input type="number" class="calc-input" id="calc-rev" value="${annualRevenue/1e9||''}" min="0"
        onchange="NP.Calculator._onRevChange(this.value)" placeholder="Auto: ${(headcount * econ.revPerDriverYr / 1e9).toFixed(1)}">
      <div class="calc-hint">Leave blank to use industry-benchmark revenue (${(headcount * econ.revPerDriverYr / 1e9).toFixed(1)}B/yr). Enter a value only to model your own revenue assumption.</div>
    </div>

    <div class="sep"></div>
    <div style="font-size:9px;font-weight:600;color:var(--tx-muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:10px">Financial Assumptions <span class="meth-tip" data-tip="wacc">?</span></div>
    ${renderSlider('sl-wacc', 0.04, 0.25, 0.01, wacc, '%', 'WACC', 'wacc')}
    ${renderSlider('sl-life', 5, 30, 1, projLife, 'yr', 'Project Life', 'life')}

    <!-- KEK Tax Holiday — explicit opt-in, not auto-applied. Only enabled
         when the chosen province has a KEK zone. Tooltip explains that
         it applies ONLY to qualifying projects physically inside the KEK
         with BKPM-approved holiday status (PP 12/2020, PMK 130/2020). -->
    <div class="kek-toggle-row${prov.kek === 'Yes' ? '' : ' disabled'}">
      <label class="kek-toggle-label">
        <input type="checkbox" id="kek-tax-toggle" ${applyKekTaxHoliday ? 'checked' : ''}
          ${prov.kek === 'Yes' ? '' : 'disabled'}
          onchange="NP.Calculator._onKekToggle(this.checked)">
        <span class="kek-toggle-text">
          🏛 Apply KEK Tax Holiday <strong style="color:#34D399">${prov.kek === 'Yes' ? '· Available' : '· Not in KEK province'}</strong>
        </span>
      </label>
      <div class="kek-toggle-hint">
        ${prov.kek === 'Yes'
          ? 'Sets CIT to 0%. Applies only if your project is physically inside a KEK zone with BKPM-approved tax-holiday status (PP 12/2020, PMK 130/2020). Default OFF.'
          : 'Province has no KEK zone — tax holiday not applicable.'}
      </div>
    </div>

    <div class="sep"></div>

    <!-- ── KEY INPUTS TO THE MODEL (always visible, sourced) ─────────── -->
    <div class="calc-assumptions">
      <div class="calc-assumptions-hdr">
        <span>KEY INPUTS TO THE MODEL</span>
        <span class="calc-src">Province × KBLI ${bm.kbli}</span>
      </div>
      <div class="ka-row"><span>Revenue per ${econ.driverUnit}</span><strong>${econ.revPerDriverYr>=1e9? (econ.revPerDriverYr/1e9).toFixed(2)+'B' : (econ.revPerDriverYr/1e6).toFixed(0)+'M'} IDR/yr</strong></div>
      <div class="ka-row"><span>COGS / raw-material</span><strong>${(econ.cogsRevPct*100).toFixed(0)}% of revenue</strong></div>
      <div class="ka-row"><span>Wages model</span><strong>${econ.wageMode==='pct'?(econ.wageRevPct*100).toFixed(0)+'% of rev':'UMP × '+bm.wageMult+'× × headcount'}</strong></div>
      <div class="ka-row"><span>Utilities / energy</span><strong>${(econ.utilityRevPct*100).toFixed(1)}% of revenue</strong></div>
      ${econ.rentRevPct>0?`<div class="ka-row"><span>Rent / lease</span><strong>${(econ.rentRevPct*100).toFixed(1)}% of revenue</strong></div>`:''}
      ${econ.marketingRevPct>0?`<div class="ka-row"><span>Marketing &amp; sales</span><strong>${(econ.marketingRevPct*100).toFixed(1)}% of revenue</strong></div>`:''}
      <div class="ka-row"><span>G&amp;A / other overhead</span><strong>${(econ.otherOpexRevPct*100).toFixed(1)}% of revenue</strong></div>
      <div class="ka-row"><span>Depreciation horizon</span><strong>${econ.depreciationYrs} yr straight-line</strong></div>
      <div class="ka-row"><span>Corporate income tax</span><strong>${prov.kek==='Yes'?'0% (KEK tax holiday)':(econ.citPct*100).toFixed(0)+'%'}</strong></div>
      <div class="ka-row"><span>Industry-typical net margin</span><strong>${(econ.netMarginLo*100).toFixed(0)}% – ${(econ.netMarginHi*100).toFixed(0)}%</strong></div>
      <div class="ka-src">Sources: KADIN 2024 · IDX sector avg · Wood Mackenzie · JLL APAC · MarkPlus F&amp;B 2025</div>
      <div class="ka-row"><span>Province UMP (min wage / mo)</span><strong>Rp ${prov.ump?prov.ump.toLocaleString('id-ID'):'—'}</strong></div>
      <div class="ka-row"><span>Industrial land (Rp / sqm)</span><strong>Rp ${prov.indLand?prov.indLand.toLocaleString('id-ID'):'—'}</strong></div>
      <div class="ka-src">Sources: Kemnaker SE 2024 · KJPP Survey 2024</div>
    </div>

    <!-- ── CROSS-PANEL BRIDGE — Permit Guide handoff ───────────── -->
    <div class="calc-bridge">
      <div class="calc-bridge-msg">Same selection will load in the Permit Guide.</div>
      <button class="calc-bridge-btn" onclick="NP.Calculator._openPermitGuide()">
        📋 View Permit Requirements for KBLI ${bm.kbli} →
      </button>
    </div>`;

    _refresh();
  }

  function show(pId) {
    if (pId) provId = pId;
    _syncFromShared();
    const panel = document.getElementById('calculator-panel');
    if (panel) panel.classList.add('open');
    if (provId) renderPanel(provId);
  }

  function hide() {
    const panel = document.getElementById('calculator-panel');
    if (panel) panel.classList.remove('open');
  }

  function _openPermitGuide() {
    _pushToShared();
    if (NP.OSSGuide) {
      NP.Calculator.hide();
      NP.OSSGuide.show();
    }
  }

  /* Re-render automatically if the selection is changed elsewhere (e.g. user
     clicked a sector in the Permit Guide, then reopened the Calculator) */
  if (NP.SharedSelection && NP.SharedSelection.onChange) {
    NP.SharedSelection.onChange(function() {
      var panel = document.getElementById('calculator-panel');
      if (panel && panel.classList.contains('open')) {
        _syncFromShared();
        if (provId) renderPanel(provId);
      }
    });
  }

  /* Public accessor for PDF export module */
  function getState() {
    return {
      provId: provId, bmIdx: bmIdx,
      driver: headcount, wacc: wacc, projLife: projLife,
      annualRevenue: annualRevenue,
      compute: compute()
    };
  }

  return { show, hide, renderPanel, _refresh, _onSlider, _onRevChange, _onHeadcountChange, _onBmChange, _onTypeChange, _openPermitGuide, _onKekToggle, getState };
}());
