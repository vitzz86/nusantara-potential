'use strict';
window.NP = window.NP || {};

NP.Scoring = (function() {
  const W1 = 0.35, W2 = 0.30, W3 = 0.20, W4 = 0.15;

  function normPos(vals, x) {
    const mn = Math.min(...vals), mx = Math.max(...vals);
    return mx === mn ? 50 : (x - mn) / (mx - mn) * 100;
  }
  function normNeg(vals, x) {
    const mn = Math.min(...vals), mx = Math.max(...vals);
    return mx === mn ? 50 : (mx - x) / (mx - mn) * 100;
  }

  // Recompute all scores with custom weights (0-10 sliders)
  function computeWithWeights(provinces, w1, w2, w3, w4) {
    const total = w1 + w2 + w3 + w4;
    if (total === 0) return provinces.map(p => ({ ...p, dynScore: 0 }));

    return provinces.map(p => {
      const s = p.scores;
      const dynScore = ((s.market * w1) + (s.infra * w2) + (s.cost * w3) + (s.human * w4)) / total;
      return { ...p, dynScore: Math.round(dynScore * 10) / 10 };
    });
  }

  function getTier(score) {
    if (score >= 70) return { label: '★★★ TIER 1', sub: 'PRIORITY',    bg: '#DCFCE7', fg: '#14532D', bd: '#22C55E', t: '#2DD4BF' };
    if (score >= 55) return { label: '★★  TIER 2', sub: 'SELECTIVE',   bg: '#DBEAFE', fg: '#1E3A8A', bd: '#3B82F6', t: '#60A5FA' };
    if (score >= 40) return { label: '★    TIER 3', sub: 'DEVELOPING',  bg: '#FEF9C3', fg: '#713F12', bd: '#F59E0B', t: '#FBBF24' };
    return               { label: '◌    TIER 4', sub: 'PRE-INVEST',  bg: '#FEE2E2', fg: '#7F1D1D', bd: '#EF4444', t: '#FB7185' };
  }

  function generateSWOT(p) {
    const s = p.scores;
    const fmt = v => v >= 1e9 ? (v/1e9).toFixed(1)+'B' : v >= 1e6 ? (v/1e6).toFixed(1)+'M' : v >= 1e3 ? (v/1e3).toFixed(0)+'K' : v;

    const strengths = [], weaknesses = [], opportunities = [], threats = [];

    // ── STRENGTHS ──────────────────────────────────────────────────────────
    if (s.market >= 60) strengths.push(`Strong market fundamentals — GDP IDR ${p.gdp.toFixed(0)}T, total investment IDR ${p.tot.toFixed(0)}T`);
    else if (s.market >= 35) strengths.push(`Growing market — GDP IDR ${p.gdp.toFixed(0)}T with ${p.gr.toFixed(1)}% annual growth`);

    if (s.infra >= 75) strengths.push(`Superior infrastructure — Port ${p.port}/10 · Power ${p.power}/10 · Internet ${p.internet}/10`);
    else if (s.infra >= 55) strengths.push(`Adequate infrastructure base — Port ${p.port}/10, Power ${p.power}/10`);

    if (s.cost >= 75) strengths.push(`Highly competitive unit economics — UMP Rp${fmt(p.ump)}/month, industrial land Rp${fmt(p.indLand)}/sqm`);
    else if (s.cost >= 55) strengths.push(`Competitive operating costs — UMP Rp${fmt(p.ump)}/month vs national avg`);

    if (s.human >= 70) strengths.push(`Strong human capital — HDI ${(p.hdi*100).toFixed(1)}/100, unemployment ${(p.un*100).toFixed(1)}%`);

    if (p.kek === 'Yes') strengths.push('KEK/SEZ presence — corporate income tax holiday & streamlined licensing available');
    if (p.fdiGr > 25) strengths.push(`Exceptional FDI momentum — ${p.fdiGr.toFixed(1)}% YoY growth, leading investment confidence indicator`);
    else if (p.fdiGr > 10) strengths.push(`Positive FDI trajectory — ${p.fdiGr.toFixed(1)}% YoY growth`);
    if (p.resources && !p.resources.startsWith('Tidak ada')) {
      const topRes = p.resources.split('·')[0].trim();
      strengths.push(`Natural resource endowment: ${topRes}`);
    }
    if (p.pov < 0.06) strengths.push(`Low poverty rate ${(p.pov*100).toFixed(1)}% — stable social environment for investment`);

    // ── WEAKNESSES ─────────────────────────────────────────────────────────
    if (s.market < 20) weaknesses.push(`Limited market scale — GDP IDR ${p.gdp.toFixed(0)}T, small consumer base`);
    if (s.infra < 40) weaknesses.push(`Infrastructure deficit — composite score ${s.infra.toFixed(0)}/100, logistics bottleneck`);
    else if (s.infra < 55) weaknesses.push(`Infrastructure gaps in key dimensions — port ${p.port}/10 or road ${p.road}/10 needs improvement`);
    if (s.cost < 30) weaknesses.push(`High operating cost structure — UMP Rp${fmt(p.ump)}/month, land Rp${fmt(p.indLand)}/sqm`);
    if (p.pov > 0.18) weaknesses.push(`High poverty rate ${(p.pov*100).toFixed(1)}% — social license risk and limited local consumption`);
    else if (p.pov > 0.10) weaknesses.push(`Elevated poverty ${(p.pov*100).toFixed(1)}% — human capital development gap`);
    if (p.un > 0.07) weaknesses.push(`Structural unemployment ${(p.un*100).toFixed(1)}% — skills-jobs mismatch constraining productivity`);
    if (s.human < 30) weaknesses.push(`Human capital deficit — HDI ${(p.hdi*100).toFixed(1)}/100, below national average of 75.9`);
    if (p.logistics > 45) weaknesses.push(`High logistics cost — IDR ${p.logistics}M/TEU to port (national avg ~18M), adds 15–25% to OpEx`);
    if (p.isNew) weaknesses.push('New province 2022 — institutional capacity still developing, baseline data are estimates');

    // ── OPPORTUNITIES ──────────────────────────────────────────────────────
    opportunities.push(`Primary investment theme: ${p.theme}`);
    if (p.zones) {
      const z = p.zones.split('·');
      if (z.length > 0) opportunities.push(`Key economic zone: ${z[0].trim()} — established incentive framework`);
      if (z.length > 1) opportunities.push(`Additional zone: ${z[1].trim()}`);
    }
    if (p.gr > 8) opportunities.push(`High GDP growth ${p.gr.toFixed(1)}% — resource/industrial boom creating multiplier effects`);
    else if (p.gr > 5) opportunities.push(`Above-average GDP growth ${p.gr.toFixed(1)}% — economic momentum`);
    if (p.kek === 'Yes') opportunities.push('SEZ fiscal incentives: CIT holiday 10–25 years, import duty exemption, simplified permits');
    if (p.sector === 'Mining') opportunities.push('Global EV transition driving critical mineral demand — nickel, cobalt, copper, bauxite');
    if (p.sector === 'Energy') opportunities.push('Downstream hilirisasi mandate — government policy requiring value-added processing');
    if (p.sector === 'Tourism') opportunities.push('Post-pandemic recovery: digital nomad visa, MICE, wellness tourism growing globally');
    if (p.sector === 'Agriculture') opportunities.push('Global food security premium + RSPO certified palm, specialty coffee/cacao export demand');
    if (p.fdi < 5 && p.resources && !p.resources.startsWith('Tidak')) opportunities.push('Untapped resource potential — low competition, first-mover advantage available');
    opportunities.push('RCEP and IEU-CEPA bilateral trade agreements expanding market access');

    // ── THREATS ────────────────────────────────────────────────────────────
    if (p.pov > 0.22) threats.push('Severe poverty — elevated social instability risk requiring significant CSR investment');
    if (p.logistics > 50) threats.push(`Remote logistics: IDR ${p.logistics}M/TEU adds significant export cost disadvantage vs Java`);
    if (['Mining','Energy'].includes(p.sector)) threats.push('Commodity price cyclicality — revenue highly sensitive to global commodity swings');
    if (p.island === 'Papua') threats.push('Security and political complexity — OPM activity, Special Autonomy (Otsus) policy dynamics');
    if (p.ump > 4000000) threats.push(`High wage floor Rp${fmt(p.ump)}/month — limits competitiveness for labor-intensive manufacturing`);
    if (p.un > 0.08) threats.push(`Unemployment ${(p.un*100).toFixed(1)}% — potential labor disputes and social pressure`);
    if (p.isNew) threats.push('Regulatory framework still maturing — new province institutional risks may delay project approvals');
    threats.push('Regional competition: Vietnam (manufacturing), Thailand (tourism), Malaysia (digital) for same FDI');
    if (p.sector === 'Mining') threats.push('EUDR (EU Deforestation Regulation) and ESG-mandated supply chain scrutiny increasing');
    threats.push('Exchange rate volatility — USD-denominated revenues vs IDR-denominated costs creates FX exposure');

    return { strengths, weaknesses, opportunities, threats };
  }

  // ─────────────────────────────────────────────────────────────────
  //  REALISTIC INDUSTRY-AWARE FINANCIAL ENGINE
  //  Replaces the legacy headcount-only model. Uses NP.INDUSTRY_ECONOMICS
  //  (per-KBLI economics) to compute revenue, COGS, wages, utility, rent,
  //  marketing, depreciation, and tax in line with how each industry
  //  actually operates. Sources: KADIN 2024, Wood Mackenzie, JLL APAC,
  //  MarkPlus F&B Outlook 2025, IRENA, IDX sector margins 2024.
  //
  //  Inputs:
  //    province  — province object (NP.PROVINCES[i])
  //    benchmark — flat benchmark row from NP.BENCHMARKS
  //    driver    — primary scale unit (seats / keys / beds / MW / tons / ha)
  //    overrides — optional { revenueOverride: number }
  //  Returns a complete P&L + DCF inputs.
  // ─────────────────────────────────────────────────────────────────
  function computeFinancials(province, benchmark, driver, overrides) {
    overrides = overrides || {};
    var econ = (NP.getEconomics && benchmark && benchmark.kbli)
      ? NP.getEconomics(benchmark.kbli)
      : null;

    // Fallback for old call signature where the 3rd arg was headcount and
    // we have no industry economics — keep the legacy behaviour so other
    // callers (e.g. SWOT preview) don't break.
    if (!econ) {
      var hc = driver || 100;
      var sqm = benchmark.workerDensity * hc;
      var land = province.indLand * sqm;
      var build = sqm * benchmark.construction;
      var equip = sqm * benchmark.equipment;
      var wage = province.ump * benchmark.wageMult * 12 * hc;
      var util = wage * benchmark.utilityPct;
      return {
        legacy: true,
        landCost: land, buildCost: build, equipCost: equip, totalCapex: land + build + equip,
        annualWage: wage, utilityOpex: util, totalOpex: wage + util,
        driverLabel: 'Headcount', driver: hc
      };
    }

    var d        = Math.max(1, driver || econ.driverDefault);
    var revenue  = (overrides.revenueOverride && overrides.revenueOverride > 0)
                   ? overrides.revenueOverride
                   : d * econ.revPerDriverYr;
    var sqm      = Math.max(50, d * econ.sqmPerDriver);
    var workers  = Math.max(5, Math.round(d * econ.workersPerDriver));

    // ── CAPEX ─────────────────────────────────────────────────────────
    // Two CapEx models depending on whether the activity is BUILDING-DENSE
    // (factories, hotels, hospitals — everything scales with floor area) or
    // LAND-EXTENSIVE (solar farms, mines, plantations, LNG — facility is
    // mostly open land with comparatively small structures, and development
    // cost actually scales with the production driver, not the footprint).
    var dk = econ.driverKey;
    var landExtensive = (dk === 'hectares' || dk === 'sla_ha' ||
                         dk === 'capacity_mw' || dk === 'production_tons' ||
                         dk === 'capacity_mmtpa' || dk === 'capacity_mmscfd' ||
                         dk === 'capacity_teu');

    // ── Land rate by activity class ──
    // Each activity is assigned to a real-world land zoning class. Hospitals,
    // schools and clinics sit on institutional land (lower than commercial),
    // hotels on hospitality/commercial-discounted land, retail on commercial,
    // mines on concession (free), plantations on bulk agri (capped), etc.
    var landRate;
    var lm = econ.landRateMode;
    if (lm === 'leased' || dk === 'production_tons') {
      landRate = 0;                                                   // mining concession / lease
    } else if (lm === 'agricultural-bulk' || dk === 'hectares') {
      landRate = Math.min((province.agrLand || 50000) * 0.05, 10000); // plantation
    } else if (lm === 'remote-marginal' || dk === 'capacity_mw') {
      landRate = Math.min((province.agrLand || 50000) * 0.05, 5000);  // solar / geothermal
    } else if (lm === 'coastal-industrial' ||
               dk === 'capacity_mmtpa' || dk === 'capacity_mmscfd' || dk === 'capacity_teu') {
      landRate = (province.indLand || 3000000) * 1.10;                // LNG / gas / port
    } else if (lm === 'estate-raw' || dk === 'sla_ha') {
      landRate = Math.min((province.agrLand || 50000) * 0.10, 15000); // industrial estate
    } else if (lm === 'institutional') {
      // Hospitals, schools — zoned fasilitas umum, typically 40-60% of
      // commercial land rate. Far more realistic than placing a hospital
      // on the same land that a downtown shopping mall would pay for.
      landRate = (province.comLand || province.indLand || 5000000) * 0.45;
    } else if (lm === 'hospitality-zone') {
      // Hotels often sit just outside CBD or in resort zones at a 25-35%
      // discount vs prime commercial.
      landRate = (province.comLand || province.indLand || 5000000) * 0.70;
    } else if (lm === 'industrial-park' ||
               dk === 'capacity_tons' || dk === 'capacity_units') {
      landRate = province.indLand || 3000000;                         // manufacturing
    } else if (dk === 'nla_sqm' || dk === 'units' || dk === 'keys' ||
               dk === 'seats'   || dk === 'beds'  || dk === 'visitors_yr' ||
               dk === 'consults_day' || dk === 'outlets' || dk === 'meals_day') {
      landRate = province.comLand || province.indLand || 5000000;     // commercial / retail
    } else {
      landRate = province.indLand || 3000000;                          // default
    }
    var landCost = sqm * landRate;

    // ── Build + Equipment split ──
    // For building-dense activities, construction is per-sqm and equipment
    // is per-driver. The construction rate comes from the economics entry
    // (econ.buildPerSqm) and reflects realistic quality tier — premium 4-5
    // star hotels are 18M/sqm, hospitals 14M/sqm, basic warehouses 3M/sqm,
    // not the one-size-fits-all 4M/sqm fallback the legacy benchmark used.
    var buildCost, equipCost;
    if (landExtensive) {
      // Land-extensive: total development = d × capexPerDriver, split 35/65
      var devTotal = d * (econ.capexPerDriver || 50000000);
      buildCost = devTotal * 0.35;
      equipCost = devTotal * 0.65;
    } else {
      var buildPerSqm = econ.buildPerSqm || benchmark.construction || 4000000;
      buildCost = sqm * buildPerSqm;
      equipCost = d   * (econ.capexPerDriver || 50000000);
    }
    var totalCapex = landCost + buildCost + equipCost;

    // ─────────────────────────────────────────────────────────────────
    //  PROVINCE-SPECIFIC ECONOMIC ADJUSTMENTS
    //  Different industries react differently to where you locate them:
    //    · Hotels & restaurants are local-market dependent (Jakarta ADR
    //      vs Jambi ADR really do differ by 2-3×).
    //    · Manufacturing is moderately location-sensitive — exports go
    //      anywhere but raw-material logistics matter.
    //    · Mining & plantation are commodity-priced (Brent, CPO, nickel
    //      LME) — province has near-zero effect on the revenue line.
    //  Sensitivity weights per category (0 = no effect, 1 = full effect):
    var SENS = {
      hospitality:   { market: 0.65, logistics: 0.20 },
      healthcare:    { market: 0.55, logistics: 0.25 },
      manufacturing: { market: 0.25, logistics: 0.45 },
      mining:        { market: 0.08, logistics: 0.35 },
      agribusiness:  { market: 0.15, logistics: 0.35 },
      technology:    { market: 0.45, logistics: 0.15 },
      logistics:     { market: 0.35, logistics: 0.55 },
      real_estate:   { market: 0.80, logistics: 0.15 }
    };
    var sens = SENS[benchmark.categoryId] || { market: 0.35, logistics: 0.30 };

    // Provincial labor-cost factor — declared first so it can drive both
    // wages (always) and revenue (for service industries where local
    // purchasing power determines pricing).
    var NATIONAL_AVG_UMP = 3200000;
    var provLaborFactor  = (province.ump || NATIONAL_AVG_UMP) / NATIONAL_AVG_UMP;

    // Market factor for REVENUE — composite province score captures
    // GDP density, population, FDI traction. But for service industries
    // (hospitality, healthcare, retail) the bigger driver is LOCAL
    // PURCHASING POWER, which UMP proxies for: Jakarta hospitals charge
    // 3-5M/bed-day, Central Java hospitals 1.5-2.5M/bed-day. A model
    // that ignores this collapses Jakarta service margins to negative
    // (high wages, flat revenue) which contradicts every public earnings
    // report from Mitra Keluarga, Siloam, Pondok Indah etc.
    var compositeScore = (province.dynScore || (province.scores && province.scores.final) || 50);
    var baseMarketAdj  = ((compositeScore - 50) / 50) * sens.market * 0.35;
    var incomeAdj      = 0;
    if (econ.wageMode === 'pct') {
      // Service industries: revenue scales with local price level
      // (UMP-proxied). Weighted by industry market-sensitivity so e-commerce
      // / SaaS gets a smaller uplift than hotels.
      incomeAdj = (provLaborFactor - 1) * sens.market * 0.55;
    }
    var marketAdj    = Math.max(-0.30, Math.min(0.40, baseMarketAdj + incomeAdj));
    var marketFactor = 1 + marketAdj;

    // Logistics factor for COGS — provinces with poor logistics pay more
    // for raw materials. Uses logistics cost (M IDR / TEU). Java ~15-18,
    // Sumatera ~25-30, Sulawesi ~35-45, Papua/Maluku ~50-70.
    var logCost       = province.logistics || 30;
    var NATIONAL_LOG  = 30;
    var logisticsAdj  = Math.max(-0.10, Math.min(0.20,
                            ((logCost - NATIONAL_LOG) / NATIONAL_LOG) * sens.logistics * 0.25));
    var logisticsFactor = 1 + logisticsAdj;

    // Utility factor — based on power infrastructure score. Islands with
    // diesel-heavy grids (low power score) pay more per kWh than Jamali
    // (Java-Madura-Bali) interconnected industrial customers.
    var powerScore   = province.power || 50;
    var utilityAdj   = Math.max(-0.10, Math.min(0.25,
                            ((50 - powerScore) / 50) * 0.25));
    var utilityFactor = 1 + utilityAdj;

    // Apply market adjustment to revenue (when not overridden by user)
    if (!(overrides.revenueOverride && overrides.revenueOverride > 0)) {
      revenue = revenue * marketFactor;
    }

    // ── OPEX ──────────────────────────────────────────────────────────
    // COGS: scaled by provincial logistics
    var cogs = revenue * econ.cogsRevPct * logisticsFactor;

    // Wages — for pct-mode industries the % of revenue stays STABLE
    // across provinces (revenue already carries the income variation
    // via marketFactor's incomeAdj). For ump-mode (manufacturing/mining),
    // wages are computed directly from UMP × headcount, then floored
    // by a % of revenue for industries with high labor intensity.
    var wageMult = benchmark.wageMult || 1.2;
    var wage_ump = (province.ump || 3000000) * wageMult * 12 * workers;
    var wage_pct = revenue * econ.wageRevPct;
    var annualWage = (econ.wageMode === 'pct')
      ? Math.max(wage_pct, wage_ump * 0.65)
      : Math.max(wage_ump, wage_pct);

    // Utility: % of revenue × province utility factor (island grids dearer)
    var utilityOpex = revenue * (econ.utilityRevPct || 0.05) * utilityFactor;

    var rentOpex      = revenue * (econ.rentRevPct      || 0);
    var marketingOpex = revenue * (econ.marketingRevPct || 0);
    var otherOpex     = revenue * (econ.otherOpexRevPct || 0);

    // Depreciation: straight-line over industry-typical life on (build + equip).
    var depreciation = (buildCost + equipCost) / Math.max(3, econ.depreciationYrs || 10);

    var totalOpex = cogs + annualWage + utilityOpex + rentOpex + marketingOpex + otherOpex;
    var ebitda    = revenue - totalOpex;
    var ebit      = ebitda - depreciation;

    // Corporate Income Tax — KEK tax holiday is NOT applied automatically.
    // It only applies to projects PHYSICALLY LOCATED inside a KEK zone
    // with BKPM-approved tax-holiday status (PP 12/2020, PMK 130/2020).
    // A restaurant in Banda Aceh city does NOT qualify just because the
    // province has KEK Arun Lhokseumawe. The calculator now exposes this
    // as an explicit user toggle (overrides.applyKekTaxHoliday).
    var baseCitPct = econ.citPct || 0.22;
    var citPct     = (overrides.applyKekTaxHoliday && province.kek === 'Yes') ? 0 : baseCitPct;
    var tax        = Math.max(0, ebit) * citPct;
    var netProfit  = ebit - tax;
    var netMargin = revenue > 0 ? (netProfit / revenue) : 0;
    var grossMargin = revenue > 0 ? ((revenue - cogs) / revenue) : 0;

    // Cash flow for DCF (add back non-cash depreciation)
    var operatingCashFlow = netProfit + depreciation;

    return {
      legacy: false,
      // CapEx
      landCost: landCost, buildCost: buildCost, equipCost: equipCost, totalCapex: totalCapex,
      facilitySqm: sqm, landRate: landRate,
      // Scale
      driverKey: econ.driverKey, driverLabel: econ.driverLabel, driverUnit: econ.driverUnit,
      driver: d, workers: workers,
      // Revenue
      revenue: revenue, revPerDriverYr: econ.revPerDriverYr,
      // OpEx components
      cogs: cogs, cogsRevPct: econ.cogsRevPct,
      annualWage: annualWage,
      utilityOpex: utilityOpex, utilityRevPct: econ.utilityRevPct,
      rentOpex: rentOpex, rentRevPct: econ.rentRevPct,
      marketingOpex: marketingOpex, marketingRevPct: econ.marketingRevPct,
      otherOpex: otherOpex, otherOpexRevPct: econ.otherOpexRevPct,
      totalOpex: totalOpex,
      // P&L
      ebitda: ebitda, depreciation: depreciation, depreciationYrs: econ.depreciationYrs,
      ebit: ebit, tax: tax, taxRate: citPct, netProfit: netProfit,
      grossMargin: grossMargin, netMargin: netMargin,
      operatingCashFlow: operatingCashFlow,
      // Province adjustment factors (so calculator UI + PDF can show them)
      provFactors: {
        marketFactor: marketFactor,
        marketAdj: marketAdj,
        baseMarketAdj: baseMarketAdj,       // from composite score
        incomeAdj: incomeAdj,                // from UMP income proxy (pct-mode only)
        marketSensitivity: sens.market,
        logisticsFactor: logisticsFactor,
        logisticsAdj: logisticsAdj,
        logisticsSensitivity: sens.logistics,
        utilityFactor: utilityFactor,
        utilityAdj: utilityAdj,
        provLaborFactor: provLaborFactor,
        compositeScore: compositeScore,
        logCost: logCost,
        powerScore: powerScore
      },
      // KEK eligibility (signal only — not auto-applied to tax)
      kekEligible: (province.kek === 'Yes'),
      kekHolidayApplied: (overrides.applyKekTaxHoliday && province.kek === 'Yes'),
      baseCitPct: baseCitPct,
      // Industry benchmark band (for verdict sanity-check)
      netMarginLo: econ.netMarginLo, netMarginHi: econ.netMarginHi
    };
  }

  return { W1, W2, W3, W4, computeWithWeights, getTier, generateSWOT, computeFinancials };
}());
