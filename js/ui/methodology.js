'use strict';
window.NP = window.NP || {};

/* ── Methodology module: inline tips + full modal ─────────────────
   Inline tips (?): click a `.meth-tip[data-tip="<key>"]` to pop up a
                    small white card explaining that metric.
   Full modal:      NP.Methodology.openModal() opens a SEZ-style
                    centered modal with TOC, sections, formulas,
                    pillar weights, tier table and data sources.
   No sponsor branding anywhere.
   ─────────────────────────────────────────────────────────────── */
NP.Methodology = (function() {

  // ── TIP KEYS ────────────────────────────────────────────────────
  const TIPS = {
    dynamic_index: {
      title: 'Dynamic Investability Index',
      body:  'Composite 0–100 score blending four pillars (Market, Infrastructure, Cost, Human). Sliders let you re-weight pillars in real time.',
      formula: 'Index = (Market·w₁ + Infra·w₂ + Cost·w₃ + Human·w₄) / (w₁+w₂+w₃+w₄)',
      detail: 'Default weights: Market 35% · Infra 30% · Cost 20% · Human 15%. Each pillar is min-max normalised across all 38 provinces.',
      source: 'Nusantara Potential Research v1.0'
    },
    score_explain: {
      title: 'Final Composite Score',
      body:  'Weighted average of the four pillar scores, where pillar weights default to 35/30/20/15. Change sliders to stress-test sensitivity.',
      formula: 'final = Σ(pillarᵢ × wᵢ) / Σwᵢ',
      detail: 'Tier 1 ≥ 70 · Tier 2 ≥ 55 · Tier 3 ≥ 40 · Tier 4 < 40.',
      source: 'Nusantara Potential Research v1.0'
    },
    weight_slider: {
      title: 'Dynamic Weights',
      body:  'Drag a slider 0–10 to shift the importance of that pillar. Other pillars rescale automatically. Click "Reset defaults" to return to 35/30/20/15.',
      detail: 'Use this to model an investor profile: a labour-intensive manufacturer cares more about Cost & Human; an e-commerce operator about Market & Infra.',
      source: 'Nusantara Potential Research v1.0'
    },
    min_max: {
      title: 'Min-Max Normalisation',
      body:  'Each raw metric is rescaled to a 0–100 band where the best province across all 38 = 100 and the worst = 0.',
      formula: 'norm(x) = (x – min) / (max – min) × 100',
      detail: 'For negative metrics (poverty, unemployment, cost) we invert: lower raw value = higher normalised score.',
      source: 'Standard min-max scaling'
    },
    tier_system: {
      title: 'Tier Classification',
      body:  'Tier 1 (≥70) Priority · Tier 2 (≥55) Selective · Tier 3 (≥40) Developing · Tier 4 (<40) Pre-Invest.',
      detail: 'Cut-offs reflect the natural breaks in the score distribution across 38 provinces.',
      source: 'Nusantara Potential Research v1.0'
    },
    pillar1: {
      title: 'P1 · Market Potential (35%)',
      body:  'Market size and momentum: GDP, GDP growth, total investment realisation, population.',
      formula: 'Market = (norm(GDP) + norm(growth) + norm(totalInv) + norm(pop)) / 4',
      source: 'BPS 2025, BKPM 2026'
    },
    pillar2: {
      title: 'P2 · Infrastructure (30%)',
      body:  'Composite of port, power, road, airport and internet quality (each 1–10 from BAPPENAS RCI 2023).',
      formula: 'Infra = (port + power + road + airport + internet) × 2',
      source: 'BAPPENAS RCI 2022-2023'
    },
    pillar3: {
      title: 'P3 · Cost Competitiveness (20%)',
      body:  'Unit economics: labour cost (UMP), industrial land price, logistics cost to port. Lower is better — values are inverted.',
      formula: 'Cost = (invNorm(UMP) + invNorm(land) + invNorm(logistics)) / 3',
      source: 'Kemnaker 2025, KJPP 2024, World Bank LPI 2024'
    },
    pillar4: {
      title: 'P4 · Human Capital (15%)',
      body:  'HDI (positive), poverty rate (inverted), open unemployment rate (inverted).',
      formula: 'Human = (norm(HDI) + invNorm(pov) + invNorm(unemp)) / 3',
      source: 'BPS Nov 2025, BPS Susenas Mar 2025'
    },
    gdp: { title: 'GDP 2025 (IDR Trillion)', body: 'Provincial gross domestic product at current prices.', detail: 'Drives Market Potential after min-max normalisation. National total: IDR 20,892T.', source: 'BPS Berita Resmi Statistik Feb 2026' },
    gdp_growth: { title: 'GDP Growth Rate (YoY)', body: 'Year-over-year real GDP growth.', detail: 'National figure: +5.11%.', source: 'BPS Feb 2026' },
    hdi: { title: 'Human Development Index', body: 'UNDP composite of life expectancy, education and standard of living (0–100 scale shown).', detail: 'Drives 1/3 of the Human Capital pillar. National HDI = 75.90.', source: 'BPS Press Release 5 Nov 2025' },
    fdi: { title: 'Foreign Direct Investment 2025', body: 'Realised foreign capital inflow (BKPM). A confidence indicator.', source: 'BKPM Siaran Pers Jan 2026' },
    fdi_growth: { title: 'FDI Growth (YoY)', body: 'Year-over-year change in realised FDI — a leading momentum indicator.', detail: '>25% exceptional · 10–25% strong · <10% stable.', source: 'BKPM 2026' },
    total_investment: { title: 'Total Investment Realisation', body: 'Sum of foreign and domestic direct investment.', formula: 'totalInv = FDI + DDI', detail: 'National total: IDR 1,931T.', source: 'BKPM 2026' },
    population: { title: 'Population (M)', body: 'Provincial population in millions, mid-year 2025 estimate.', detail: 'Proxies market scale: larger population ⇒ deeper labour pool & consumer base.', source: 'BPS 2025' },
    poverty: { title: 'Poverty Rate', body: 'Share of population below the official poverty line.', detail: 'Inverted in Human Capital — lower poverty = higher score. National rate: 8.47%.', source: 'BPS Susenas March 2025' },
    unemployment: { title: 'Open Unemployment Rate', body: 'Share of labour force unemployed.', detail: 'Inverted in Human Capital. Above 7% flagged as a structural risk.', source: 'BPS Sakernas Feb 2025' },
    ump: { title: 'Minimum Wage (UMP 2025)', body: 'Provincial minimum wage / month (Kemnaker SE No.M/20/HK.04/XI/2024).', detail: 'Inverted in Cost pillar. Range Rp 2.0M – Rp 5.4M / month.', source: 'Kemnaker 2025' },
    ind_land: { title: 'Industrial Land Price', body: 'Benchmark price per sqm of industrial land.', detail: 'Inverted in Cost pillar.', source: 'KJPP Benchmark Survey 2024' },
    agr_land: { title: 'Agricultural Land Price', body: 'Benchmark price per sqm of agricultural land.', detail: 'Reference only — not used in the index.', source: 'KJPP 2024' },
    com_land: { title: 'Commercial Land Price', body: 'Benchmark price per sqm of prime commercial land.', detail: 'Reference only.', source: 'KJPP 2024' },
    elec: { title: 'Industrial Electricity Tariff', body: 'Average tariff (IDR/kWh) for industrial users (PLN class I-3 / I-4).', source: 'PLN 2024' },
    logistics: { title: 'Logistics Cost to Port', body: 'Estimated IDR (millions) per 20-foot container to the nearest international port.', detail: 'Inverted in Cost pillar. National median ≈ IDR 18M / TEU.', source: 'World Bank LPI + BKPM 2024' },
    kek: { title: 'KEK / Special Economic Zone', body: 'Whether the province hosts an active Kawasan Ekonomi Khusus (KEK / SEZ).', detail: 'KEK provinces offer 10–25 yr corporate income tax holidays, simplified licensing and import-duty exemption.', source: 'Dewan Nasional KEK 2024' },
    port_score: { title: 'Port Quality (1–10)', body: 'BAPPENAS RCI sub-indicator: port capacity, throughput and connectivity.', source: 'BAPPENAS RCI 2023' },
    power_score: { title: 'Power Quality (1–10)', body: 'Reliability and capacity of the local electricity grid.', source: 'BAPPENAS RCI 2023' },
    road_score: { title: 'Road Quality (1–10)', body: 'Road network density and surface condition.', source: 'BAPPENAS RCI 2023' },
    internet_score: { title: 'Internet Quality (1–10)', body: 'Average fixed-broadband download speed and coverage.', source: 'BAPPENAS RCI 2023 + APJII 2024' },
    airport_score: { title: 'Airport Quality (1–10)', body: 'Capacity, frequency and international connectivity of the main airport.', source: 'BAPPENAS RCI 2023' },
    swot: { title: 'SWOT Analysis', body: 'Auto-generated Strengths, Weaknesses, Opportunities and Threats based on pillar profile and absolute metric values.', detail: 'See js/core/scoring.js for the rule set.', source: 'Algorithmic' },
    resources: { title: 'Natural Resources', body: 'Notable mineral, plantation, geothermal and fishery endowments.', source: 'ESDM 2024' },
    zones: { title: 'Economic Zones', body: 'Active KEK / SEZ, industrial estates and free-trade zones recognised by the central government.', source: 'Dewan Nasional KEK 2024' },
    capex_land: { title: 'Land CapEx', body: 'Estimated land acquisition cost for the planned facility.', formula: 'land = indLand × workerDensity × headcount', source: 'KJPP 2024' },
    capex_build: { title: 'Building CapEx', body: 'Construction cost for facility shell + finishes.', formula: 'build = workerDensity × headcount × buildCost/sqm', detail: 'KADIN construction benchmarks: ~5–12M IDR/sqm.', source: 'KADIN 2024' },
    capex_equip: { title: 'Equipment & Fit-out CapEx', body: 'Industry-specific machinery, fit-out and IT capital cost.', formula: 'equip = workerDensity × headcount × equipCost/sqm', source: 'KADIN 2024' },
    opex_wage: { title: 'Annual Wage OpEx', body: 'Total annual payroll including statutory benefits and wage multipliers.', formula: 'wages = UMP × 12 × headcount × wageMultiplier', detail: 'wageMultiplier ranges 1.0–2.5× by skill level.', source: 'Kemnaker 2025' },
    opex_utility: { title: 'Utility & Other OpEx', body: 'Estimated electricity, water, transport, IT and overhead.', formula: 'utility = annualWage × utilityPct', detail: 'utilityPct: manufacturing ~30%, services ~10%.', source: 'Industry benchmarks 2024' },
    npv: { title: 'Net Present Value (NPV)', body: 'Sum of discounted future net cash flows minus initial CapEx.', formula: 'NPV = −CapEx + Σ netProfit / (1+WACC)ᵗ', detail: 'Positive NPV = value created; negative = value destroyed at the chosen WACC.', source: 'Standard DCF' },
    irr: { title: 'Internal Rate of Return (IRR)', body: 'Discount rate at which NPV = 0. If IRR > WACC, the project beats its cost of capital.', detail: 'Computed via bisection across the project life.', source: 'Standard finance' },
    wacc: { title: 'Weighted Average Cost of Capital', body: 'Discount rate used in NPV. Default 10% reflects a typical Indonesian large-cap blended cost of capital.', detail: 'Equity-heavy ~12–15%, debt-heavy ~6–9%.', source: 'Bloomberg, S&P Capital IQ Indonesia composites' },
    payback: { title: 'Payback Period', body: 'Years required for cumulative net profit to recover CapEx (undiscounted).', formula: 'payback = CapEx / annualNetProfit', detail: '<7 yr rapid · 7–12 acceptable · >12 extended.', source: 'Standard finance' },
    roi: { title: 'Return on Investment (5 yr)', body: 'Cumulative net profit over the first 5 years ÷ initial CapEx.', formula: 'ROI = (netProfit × min(5, life) − CapEx) / CapEx × 100', source: 'Standard finance' },
    headcount: { title: 'Headcount', body: 'Total employees. Drives both CapEx (via worker density × sqm) and OpEx (via wages).', source: 'User input' },
    revenue: { title: 'Expected Annual Revenue', body: 'Steady-state annual top-line revenue, in IDR Billions. Required for NPV / IRR.', formula: 'netProfit = revenue − OpEx', source: 'User input' }
  };

  function esc(s) {
    if (s == null) return '';
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  let popupEl = null;

  function ensurePopup() {
    if (popupEl) return popupEl;
    popupEl = document.createElement('div');
    popupEl.id = 'meth-popup';
    popupEl.style.cssText = 'position:fixed;z-index:9000;display:none;max-width:320px;min-width:240px;' +
      'background:#FFFFFF;color:#0F1923;border:1px solid rgba(0,0,0,0.10);border-radius:8px;' +
      'box-shadow:0 12px 40px rgba(0,0,0,0.45);padding:14px 16px;font-family:Inter,sans-serif;' +
      'font-size:12px;line-height:1.55;';
    document.body.appendChild(popupEl);

    document.addEventListener('click', function(e) {
      if (popupEl.style.display === 'none') return;
      if (popupEl.contains(e.target)) return;
      if (e.target && e.target.classList && e.target.classList.contains('meth-tip')) return;
      hide();
    });
    return popupEl;
  }

  function show(key, anchorEl) {
    const tip = TIPS[key];
    const el = ensurePopup();
    if (!tip) {
      el.innerHTML = '<div style="font-weight:700;margin-bottom:4px;color:#0F1923">Methodology</div>' +
        '<div style="font-size:11px;color:#566577">No detail available for "' + esc(key) + '".</div>';
    } else {
      let html = '<div style="font-size:13px;font-weight:700;color:#0F1923;margin-bottom:6px;border-bottom:1px solid rgba(0,0,0,0.08);padding-bottom:6px">' + esc(tip.title) + '</div>';
      if (tip.body) html += '<div style="font-size:11.5px;color:#1F2937;margin-bottom:8px">' + esc(tip.body) + '</div>';
      if (tip.formula) html += '<div style="font-family:\'JetBrains Mono\',monospace;font-size:10.5px;background:#F3F4F6;color:#0F1923;padding:6px 8px;border-radius:4px;border-left:3px solid #C9A84C;margin-bottom:8px">' + esc(tip.formula) + '</div>';
      if (tip.detail) html += '<div style="font-size:10.5px;color:#4B5563;margin-bottom:6px">' + esc(tip.detail) + '</div>';
      if (tip.source) html += '<div style="font-size:10px;color:#6B7280;font-style:italic;margin-top:6px;padding-top:6px;border-top:1px dashed rgba(0,0,0,0.10)">📚 ' + esc(tip.source) + '</div>';
      el.innerHTML = html;
    }
    el.style.display = 'block';

    const r = anchorEl ? anchorEl.getBoundingClientRect() : { left: 100, top: 100, right: 110, bottom: 110 };
    const ww = window.innerWidth, wh = window.innerHeight;
    const pw = el.offsetWidth, ph = el.offsetHeight;
    let left = r.right + 8;
    let top = r.top - 4;
    if (left + pw > ww - 8) left = r.left - pw - 8;
    if (left < 8) left = 8;
    if (top + ph > wh - 8) top = wh - ph - 8;
    if (top < 8) top = 8;
    el.style.left = left + 'px';
    el.style.top  = top  + 'px';
  }

  function hide() { if (popupEl) popupEl.style.display = 'none'; }

  function buildModal() {
    if (document.getElementById('meth-modal-backdrop')) return;
    const backdrop = document.createElement('div');
    backdrop.id = 'meth-modal-backdrop';
    backdrop.className = 'meth-modal-backdrop';
    backdrop.innerHTML = `
      <div class="meth-modal" role="dialog" aria-modal="true" aria-labelledby="meth-modal-title">
        <div class="meth-modal-head">
          <div>
            <div class="meth-modal-kicker">METHODOLOGY · NUSANTARA POTENTIAL</div>
            <h2 id="meth-modal-title">Indonesia 38-Province Investability Index</h2>
            <div class="meth-modal-meta">
              <span class="meth-chip">v1.0</span>
              <span class="meth-chip meth-chip-live">● Live · 2025 Data</span>
              <span class="meth-modal-sub">Composite scoring across Market · Infrastructure · Cost · Human Capital</span>
            </div>
          </div>
          <button class="meth-modal-close" aria-label="Close" onclick="NP.Methodology.closeModal()">✕</button>
        </div>
        <div class="meth-modal-body">
          <nav class="meth-toc">
            <div class="meth-toc-title">CONTENTS</div>
            <a href="#meth-overview"  class="meth-toc-link">1 · Overview</a>
            <a href="#meth-formula"   class="meth-toc-link">2 · Composite Formula</a>
            <a href="#meth-pillars"   class="meth-toc-link">3 · Four Pillars</a>
            <a href="#meth-norm"      class="meth-toc-link">4 · Normalisation</a>
            <a href="#meth-tiers"     class="meth-toc-link">5 · Tier Classification</a>
            <a href="#meth-calc"      class="meth-toc-link">6 · Investment Calculator</a>
            <a href="#meth-sources"   class="meth-toc-link">7 · Data Sources</a>
            <a href="#meth-limits"    class="meth-toc-link">8 · Limitations</a>
            <a href="#meth-changelog" class="meth-toc-link">9 · Versioning</a>
          </nav>
          <article class="meth-doc">
            <section id="meth-overview">
              <h3 class="meth-doc-h3">1 · Overview</h3>
              <p>The Nusantara Potential Investability Index ranks all 38 Indonesian provinces (including the six new Papua provinces created by Law 14–17/2022) on a 0–100 composite score. The index is designed for investment teams screening provinces for greenfield projects, joint ventures or sector-specific expansion.</p>
              <p>Every province is scored on four pillars — Market Potential, Infrastructure, Cost Competitiveness and Human Capital — using publicly verifiable 2024-2025 data from BPS, BKPM, BAPPENAS, Kemnaker, ESDM, PLN, KJPP, World Bank and the Dewan Nasional KEK.</p>
            </section>
            <section id="meth-formula">
              <h3 class="meth-doc-h3">2 · Composite Formula</h3>
              <p>The final investability score for each province is the weighted average of its four pillar scores:</p>
              <div class="meth-doc-formula">Index = (Market · w₁ + Infra · w₂ + Cost · w₃ + Human · w₄) / (w₁ + w₂ + w₃ + w₄)</div>
              <p>Default weights reflect the typical importance reported by Indonesian institutional investors: <strong>Market 35% · Infrastructure 30% · Cost 20% · Human Capital 15%</strong>. Weights are exposed as sliders on the left panel — adjust them to model the perspective of a specific industry or investor archetype.</p>
            </section>
            <section id="meth-pillars">
              <h3 class="meth-doc-h3">3 · Four Pillars</h3>
              <div class="meth-pillar meth-pillar-1">
                <div class="meth-pillar-head"><span class="meth-pillar-dot"></span>P1 · Market Potential <span class="meth-pillar-wt">35%</span></div>
                <p>Captures market scale and momentum. Inputs: GDP 2025, GDP growth, total realised investment (FDI + DDI), and population.</p>
                <div class="meth-doc-formula">Market = (norm(GDP) + norm(growth) + norm(totalInv) + norm(pop)) / 4</div>
              </div>
              <div class="meth-pillar meth-pillar-2">
                <div class="meth-pillar-head"><span class="meth-pillar-dot"></span>P2 · Infrastructure <span class="meth-pillar-wt">30%</span></div>
                <p>Composite of port, power, road, airport and internet quality. Each sub-score is 1–10 from the BAPPENAS Regional Competitiveness Index.</p>
                <div class="meth-doc-formula">Infra = (port + power + road + airport + internet) × 2</div>
              </div>
              <div class="meth-pillar meth-pillar-3">
                <div class="meth-pillar-head"><span class="meth-pillar-dot"></span>P3 · Cost Competitiveness <span class="meth-pillar-wt">20%</span></div>
                <p>Inverse-normalised cost basket: minimum wage (UMP), industrial land price, and logistics cost to the nearest international port. Cheapest province = 100.</p>
                <div class="meth-doc-formula">Cost = (invNorm(UMP) + invNorm(land) + invNorm(logistics)) / 3</div>
              </div>
              <div class="meth-pillar meth-pillar-4">
                <div class="meth-pillar-head"><span class="meth-pillar-dot"></span>P4 · Human Capital <span class="meth-pillar-wt">15%</span></div>
                <p>Quality of the labour force and social stability. Inputs: HDI (positive), poverty rate (inverted), open unemployment rate (inverted).</p>
                <div class="meth-doc-formula">Human = (norm(HDI) + invNorm(pov) + invNorm(unemp)) / 3</div>
              </div>
            </section>
            <section id="meth-norm">
              <h3 class="meth-doc-h3">4 · Normalisation</h3>
              <p>All raw metrics are rescaled to a 0–100 band using min-max scaling across the 38 provinces:</p>
              <div class="meth-doc-formula">norm(x) = (x − min) / (max − min) × 100<br>invNorm(x) = (max − x) / (max − min) × 100</div>
              <p>Negative metrics (poverty, unemployment, wage, land, logistics) use <em>invNorm</em> so that higher scores still indicate "better for investors".</p>
            </section>
            <section id="meth-tiers">
              <h3 class="meth-doc-h3">5 · Tier Classification</h3>
              <table class="meth-doc-table">
                <thead><tr><th>Tier</th><th>Score</th><th>Label</th><th>Recommended action</th></tr></thead>
                <tbody>
                  <tr><td><span class="meth-tier-dot" style="background:#2DD4BF"></span>1</td><td>≥ 70</td><td>Priority</td><td>Deploy capital with high confidence — strong fundamentals across pillars.</td></tr>
                  <tr><td><span class="meth-tier-dot" style="background:#60A5FA"></span>2</td><td>55 – 69</td><td>Selective</td><td>Sector-focused entry; identify the specific comparative advantage.</td></tr>
                  <tr><td><span class="meth-tier-dot" style="background:#FBBF24"></span>3</td><td>40 – 54</td><td>Developing</td><td>Partnership with local government / capacity building before scale.</td></tr>
                  <tr><td><span class="meth-tier-dot" style="background:#FB7185"></span>4</td><td>&lt; 40</td><td>Pre-Invest</td><td>Monitor for inflection; infrastructure and social investment first.</td></tr>
                </tbody>
              </table>
            </section>
            <section id="meth-calc">
              <h3 class="meth-doc-h3">6 · Investment Calculator</h3>
              <p>The Investment Recommendation Calculator combines the province's cost vector with industry benchmarks (KADIN 2024) to estimate CapEx, OpEx and returns:</p>
              <ul class="meth-doc-list">
                <li><strong>CapEx:</strong> land + building + equipment, scaled by headcount and worker density.</li>
                <li><strong>OpEx:</strong> annual wages (UMP × multiplier) + utilities (% of wages).</li>
                <li><strong>Net Profit:</strong> revenue − OpEx (revenue is a user input).</li>
                <li><strong>NPV:</strong> discounted net profit over project life at WACC.</li>
                <li><strong>IRR:</strong> bisection-solved discount rate where NPV = 0.</li>
                <li><strong>Payback:</strong> CapEx ÷ annual net profit (undiscounted).</li>
              </ul>
            </section>
            <section id="meth-sources">
              <h3 class="meth-doc-h3">7 · Data Sources</h3>
              <table class="meth-doc-table">
                <thead><tr><th>Metric</th><th>Source</th><th>Vintage</th></tr></thead>
                <tbody>
                  <tr><td>GDP, GDP growth</td><td>BPS Berita Resmi Statistik</td><td>Feb 2026</td></tr>
                  <tr><td>HDI</td><td>BPS Press Release</td><td>5 Nov 2025</td></tr>
                  <tr><td>Poverty rate</td><td>BPS Susenas</td><td>Mar 2025</td></tr>
                  <tr><td>Unemployment</td><td>BPS Sakernas</td><td>Feb 2025</td></tr>
                  <tr><td>FDI / Total Investment</td><td>BKPM Siaran Pers</td><td>Jan 2026</td></tr>
                  <tr><td>UMP minimum wage</td><td>Kemnaker SE No.M/20/HK.04/XI/2024</td><td>2025</td></tr>
                  <tr><td>Infrastructure scores</td><td>BAPPENAS Regional Competitiveness Index</td><td>2022-2023</td></tr>
                  <tr><td>Land prices</td><td>KJPP Benchmark Survey</td><td>2024</td></tr>
                  <tr><td>Electricity tariff</td><td>PLN</td><td>2024</td></tr>
                  <tr><td>Logistics cost</td><td>World Bank LPI + BKPM</td><td>2024</td></tr>
                  <tr><td>KEK / SEZ data</td><td>Dewan Nasional KEK Laporan Perkembangan</td><td>April 2025</td></tr>
                  <tr><td>New provinces (Papua split)</td><td>UU No.14–17 Tahun 2022</td><td>2022</td></tr>
                  <tr><td>Natural resources</td><td>ESDM</td><td>2024</td></tr>
                  <tr><td>Industry benchmarks</td><td>KADIN + sector reports</td><td>2024</td></tr>
                </tbody>
              </table>
            </section>
            <section id="meth-limits">
              <h3 class="meth-doc-h3">8 · Limitations</h3>
              <ul class="meth-doc-list">
                <li>The four newest Papua provinces (Selatan, Tengah, Pegunungan, Barat Daya) inherited baseline data from their parent provinces; absolute values should be read with care for trend analysis.</li>
                <li>Infrastructure sub-scores (1–10) are subjective composites — they capture relative ranking, not absolute capacity (MW, km, TEU).</li>
                <li>UMP is the legal floor — actual paid wages are typically 15–40% higher in formal sectors.</li>
                <li>Land prices reflect benchmark KJPP samples; large industrial estates often negotiate substantially below benchmark.</li>
                <li>The calculator is a screening tool — it does not replace project-level due diligence.</li>
              </ul>
            </section>
            <section id="meth-changelog">
              <h3 class="meth-doc-h3">9 · Versioning</h3>
              <p><strong>v1.0 (current)</strong> — Initial release. 38 provinces, four pillars, default weights 35/30/20/15. Includes Papua 6-way split per UU 14–17/2022 with accurate post-split boundaries.</p>
              <p class="meth-doc-footer">© Nusantara Potential Research · This methodology is offered as a screening framework and does not constitute investment advice.</p>
            </section>
          </article>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    backdrop.addEventListener('click', function(e) {
      if (e.target === backdrop) closeModal();
    });

    backdrop.querySelectorAll('.meth-toc-link').forEach(function(a) {
      a.addEventListener('click', function(e) {
        e.preventDefault();
        const id = a.getAttribute('href').slice(1);
        const target = backdrop.querySelector('#' + id);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        backdrop.querySelectorAll('.meth-toc-link').forEach(function(x){ x.classList.remove('active'); });
        a.classList.add('active');
      });
    });

    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') closeModal();
    });
  }

  function openModal() {
    buildModal();
    const b = document.getElementById('meth-modal-backdrop');
    if (!b) return;
    b.classList.add('open');
    document.body.style.overflow = 'hidden';
    const body = b.querySelector('.meth-doc');
    if (body) body.scrollTop = 0;
    const first = b.querySelector('.meth-toc-link');
    if (first) {
      b.querySelectorAll('.meth-toc-link').forEach(function(x){ x.classList.remove('active'); });
      first.classList.add('active');
    }
  }

  function closeModal() {
    const b = document.getElementById('meth-modal-backdrop');
    if (b) b.classList.remove('open');
    document.body.style.overflow = '';
  }

  function init() {
    document.body.addEventListener('click', function(e) {
      const t = e.target;
      if (!t || !t.classList || !t.classList.contains('meth-tip')) return;
      e.stopPropagation();
      const key = t.getAttribute('data-tip');
      if (!key) { hide(); return; }
      show(key, t);
    });
  }

  return { TIPS: TIPS, show: show, hide: hide, init: init, openModal: openModal, closeModal: closeModal };
}());
