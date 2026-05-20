'use strict';
window.NP = window.NP || {};

NP.Detail = (function() {
  function f(v,d=1){ return v!=null?v.toFixed(d):'—'; }
  function fIdr(v){ if(v==null)return '—'; if(v>=1000)return 'IDR '+(v/1000).toFixed(2)+'Q'; if(v>=1)return 'IDR '+v.toFixed(1)+'T'; return 'IDR '+(v*1000).toFixed(0)+'B'; }
  function fPct(v){ return v!=null?(v*100).toFixed(1)+'%':'—'; }
  function fUmp(v){ return v?'Rp '+v.toLocaleString('id-ID')+'/mo':'—'; }

  const INFRA = { port:'⚓ Port', power:'⚡ Power', road:'🛣 Road', airport:'✈ Airport', internet:'📡 Internet' };
  const COL_P = { market:'#60A5FA', infra:'#34D399', cost:'#F87171', human:'#A78BFA' };

  function pillarRow(label, wt, val, col) {
    return `<div class="pillar-row">
      <div class="pillar-lbl" style="color:${col}">${label}<span class="pillar-wt">${wt}</span></div>
      <div class="pillar-track"><div class="pillar-fill" style="width:${Math.min(100,val).toFixed(0)}%;background:${col}"></div></div>
      <div class="pillar-val" style="color:${col}">${val.toFixed(1)}</div>
    </div>`;
  }

  function swotQ(items, k, label, icon) {
    return `<div class="swot-q ${k}">
      <div class="swot-hdr">${icon} ${label}</div>
      <ul class="swot-ul">${items.slice(0,4).map(i=>`<li>${i}</li>`).join('')}</ul>
    </div>`;
  }

  function renderKEK(kek) {
    const panel = document.getElementById('detail-panel');
    const content = document.getElementById('detail-content');
    if (!panel||!content) return;
    panel.classList.add('open');

    const TC = {Manufaktur:'#60A5FA',Pariwisata:'#F9A8D4',Digital:'#2DD4BF','Jasa Lainnya':'#6EE7B7'};
    const tc = TC[kek.type]||'#C9A84C';
    const isOp = kek.status==='Operasional';

    content.innerHTML = `
    <div class="det-header" style="border-top:3px solid ${tc}">
      <button class="det-close" onclick="NP.App.closeDetail()">✕</button>
      <div class="kek-type-badge" style="background:${tc}18;color:${tc};border:1px solid ${tc}40">${kek.type}</div>
      <div class="det-name">${kek.name}</div>
      <div class="det-meta">${kek.province}</div>
      <div class="kek-status ${isOp?'op':'notop'}">● ${kek.status}</div>
    </div>
    <div style="padding:14px">
      <div class="det-section">
        <div class="det-section-title">Key Statistics</div>
        <div class="metrics-grid">
          <div class="metric-cell"><div class="metric-val" style="color:#34D399">${kek.area?kek.area.toLocaleString():'—'}</div><div class="metric-lbl">Area (Ha)</div></div>
          <div class="metric-cell"><div class="metric-val" style="color:#C9A84C">${kek.invAccum?'IDR '+kek.invAccum.toFixed(1)+'T':'—'}</div><div class="metric-lbl">Cumul. Inv.</div></div>
          <div class="metric-cell"><div class="metric-val" style="color:#A78BFA">${kek.workers?kek.workers.toLocaleString():'—'}</div><div class="metric-lbl">Workers</div></div>
          <div class="metric-cell"><div class="metric-val" style="color:#60A5FA">${kek.businesses||'—'}</div><div class="metric-lbl">Businesses</div></div>
          <div class="metric-cell"><div class="metric-val" style="color:#FBBF24">${kek.inv2024?'IDR '+kek.inv2024.toFixed(2)+'T':'—'}</div><div class="metric-lbl">Inv. 2024</div></div>
          <div class="metric-cell"><div class="metric-val" style="color:#F87171">${kek.controlled?kek.controlled.toLocaleString():kek.utilizedPct?kek.utilizedPct+'%':'—'}</div><div class="metric-lbl">Utilized</div></div>
        </div>
      </div>
      <div class="det-section">
        <div class="det-section-title">Activities</div>
        <div class="zone-item">${kek.activities}</div>
      </div>
      <div class="det-section">
        <div class="det-section-title">Legal & Operator</div>
        <table class="econ-table">
          <tr><td>Legal Basis</td><td>${kek.law}</td></tr>
          <tr><td>Operator (BUPP)</td><td>${kek.operator}</td></tr>
          <tr><td>Operational</td><td>${kek.operational}</td></tr>
        </table>
      </div>
      <div class="det-section">
        <div class="det-section-title">Highlights</div>
        <p style="font-size:10px;color:var(--tx-secondary);line-height:1.6">${kek.note}</p>
      </div>
    </div>
    <div class="det-source">📚 Dewan Nasional KEK — Laporan Perkembangan KEK Tahun 2024 (April 2025)</div>`;
  }

  function render(prov) {
    const panel = document.getElementById('detail-panel');
    const content = document.getElementById('detail-content');
    if (!panel||!content) return;
    panel.classList.add('open');

    const s = prov.scores;
    const score = prov.dynScore!==undefined ? prov.dynScore : s.final;
    const t = NP.Scoring.getTier(score);
    const swot = NP.Scoring.generateSWOT(prov);

    const sc = (NP._SECTOR_COLOR && NP._SECTOR_COLOR[prov.sector]) || prov.color;
    const sIco = (NP._SECTOR_ICON && NP._SECTOR_ICON[prov.sector]) || '';

    content.innerHTML = `
    <!-- HEADER -->
    <div class="det-header" style="border-top:3px solid ${sc}">
      <button class="det-close" onclick="NP.App.closeDetail()">✕</button>
      <div class="det-top-info">
        <div class="det-color-bar" style="background:${sc}"></div>
        <div>
          <div class="det-name">${prov.isNew?'🆕 ':''}${prov.name}</div>
          <div class="det-meta">${prov.island}${prov.kek==='Yes'?' · <span style="color:#2DD4BF">KEK ✓</span>':''}</div>
        </div>
      </div>
      <!-- ◉ Industry / Sector callout (big, branded by sector colour) -->
      <div class="industry-callout" style="background:${sc}14;border:1px solid ${sc}55">
        <div class="industry-callout-ico" style="background:${sc}22;color:${sc};border:1px solid ${sc}80">${sIco}</div>
        <div class="industry-callout-body">
          <div class="industry-callout-eyebrow" style="color:${sc}">CORE INDUSTRY · ${(prov.sector||'').toUpperCase()}</div>
          <div class="industry-callout-theme">${prov.theme || ''}</div>
        </div>
      </div>
    </div>

    <!-- TABS -->
    <div class="det-tabs">
      <div class="det-tab active" onclick="NP.Detail.switchTab('overview',this)">Overview</div>
      <div class="det-tab" onclick="NP.Detail.switchTab('economics',this)">Economics</div>
      <div class="det-tab" onclick="NP.Detail.switchTab('swot',this)">SWOT</div>
      <div class="det-tab" onclick="NP.Detail.switchTab('zones',this)">Zones</div>
    </div>

    <!-- OVERVIEW TAB -->
    <div class="det-tab-content active" id="tab-overview" style="padding:14px">
      <!-- Score card -->
      <div class="score-card">
        <div class="score-ring" style="border-color:${t.t};color:${t.fg}">
          <div class="score-ring-num">${score.toFixed(1)}</div>
          <div class="score-ring-den">/100</div>
        </div>
        <div class="score-info">
          <div class="score-tier" style="color:${t.t}">${t.label}</div>
          <div class="score-sub" style="color:${t.t}">${t.sub}</div>
          <div class="score-wt">Weighted formula: M×35%+I×30%+C×20%+H×15% <span class="meth-tip" data-tip="dynamic_index">?</span></div>
        </div>
      </div>

      <!-- Pillars -->
      <div class="pillar-card">
        <div class="pillar-card-title">Pillar Breakdown <span class="meth-tip" data-tip="score_explain">?</span></div>
        ${pillarRow('P1 Market','×35%',s.market,COL_P.market)}
        ${pillarRow('P2 Infrastructure','×30%',s.infra,COL_P.infra)}
        ${pillarRow('P3 Cost Comp.','×20%',s.cost,COL_P.cost)}
        ${pillarRow('P4 Human Capital','×15%',s.human,COL_P.human)}
      </div>

      <!-- Key metrics -->
      <div class="det-section">
        <div class="det-section-title">Key Economic Metrics <span class="meth-tip" data-tip="score_explain">?</span></div>
        <div class="metrics-grid">
          <div class="metric-cell"><div class="metric-val" style="color:#38BDF8">${fIdr(prov.gdp)}</div><div class="metric-lbl">GDP 2025 <span class="meth-tip" data-tip="gdp">?</span></div><div class="metric-src">BPS Feb 2026</div></div>
          <div class="metric-cell"><div class="metric-val" style="color:#34D399">+${f(prov.gr)}%</div><div class="metric-lbl">GDP Growth <span class="meth-tip" data-tip="gdp_growth">?</span></div><div class="metric-src">BPS 2026</div></div>
          <div class="metric-cell"><div class="metric-val" style="color:#C9A84C">${f(prov.hdi*100)}</div><div class="metric-lbl">HDI <span class="meth-tip" data-tip="hdi">?</span></div><div class="metric-src">BPS Nov 2025</div></div>
          <div class="metric-cell"><div class="metric-val" style="color:#FBBF24">${fIdr(prov.fdi)}</div><div class="metric-lbl">FDI 2025 <span class="meth-tip" data-tip="fdi">?</span></div><div class="metric-src">BKPM 2026</div></div>
          <div class="metric-cell"><div class="metric-val" style="color:${prov.fdiGr>15?'#34D399':'#FBBF24'}">+${f(prov.fdiGr)}%</div><div class="metric-lbl">FDI Growth <span class="meth-tip" data-tip="fdi_growth">?</span></div><div class="metric-src">BKPM 2026</div></div>
          <div class="metric-cell"><div class="metric-val" style="color:#A78BFA">${f(prov.pop)}M</div><div class="metric-lbl">Population <span class="meth-tip" data-tip="population">?</span></div><div class="metric-src">BPS 2025</div></div>
          <div class="metric-cell"><div class="metric-val" style="color:${prov.pov>0.15?'#FB7185':prov.pov>0.08?'#FBBF24':'#34D399'}">${fPct(prov.pov)}</div><div class="metric-lbl">Poverty <span class="meth-tip" data-tip="poverty">?</span></div><div class="metric-src">BPS Mar 2025</div></div>
          <div class="metric-cell"><div class="metric-val" style="color:${prov.un>0.07?'#FB7185':'#34D399'}">${fPct(prov.un)}</div><div class="metric-lbl">Unemploy. <span class="meth-tip" data-tip="unemployment">?</span></div><div class="metric-src">BPS Feb 2025</div></div>
          <div class="metric-cell"><div class="metric-val" style="color:#38BDF8">${fIdr(prov.tot)}</div><div class="metric-lbl">Total Inv. <span class="meth-tip" data-tip="total_investment">?</span></div><div class="metric-src">BKPM 2026</div></div>
        </div>
      </div>

      <!-- Infrastructure -->
      <div class="det-section">
        <div class="det-section-title">Infrastructure (BAPPENAS RCI 2023) <span class="meth-tip" data-tip="pillar2">?</span></div>
        <div class="infra-grid">
          ${Object.entries(INFRA).map(([k,lbl])=>{
            const v=prov[k]||0; const col=v>=8?'#34D399':v>=5?'#FBBF24':'#FB7185';
            return `<div class="infra-cell"><div class="infra-ico">${lbl.split(' ')[0]}</div><div class="infra-score" style="color:${col}">${v}<small>/10</small></div><div class="infra-lbl">${lbl.split(' ')[1]}</div></div>`;
          }).join('')}
        </div>
      </div>

      <!-- Strategic recommendation -->
      <div class="dant-box">
        <div class="dant-hdr">◉ Strategic Investment Recommendation <span class="meth-tip" data-tip="tier_system">?</span></div>
        <div class="dant-name">${prov.theme}</div>
        <div class="dant-tier" style="color:${t.t}">${t.label} · ${t.sub}</div>
        <div class="dant-desc">${score>=70?'Priority investment target. Strong fundamentals across all pillars. Deploy capital with high confidence.':score>=55?'Selective entry. Sector-focused strategy recommended. Identify specific comparative advantages and phase investment.':score>=40?'Developing market. Capacity building and partnership with local government advised before full-scale deployment.':'Pre-investment phase. Infrastructure and social investment needed. Monitor for economic inflection point.'}</div>
        <button class="ctrl-btn highlight" style="width:100%;justify-content:center;margin-top:8px" onclick="NP.App.openCalculator('${prov.id}')">🧮 Open Investment Recommendation Calculator</button>
      </div>
    </div>

    <!-- ECONOMICS TAB -->
    <div class="det-tab-content" id="tab-economics" style="padding:14px">
      <div class="det-section">
        <div class="det-section-title">Unit Economics (Cost Competitiveness) <span class="meth-tip" data-tip="pillar3">?</span></div>
        <table class="econ-table" style="width:100%">
          <tr><td>Min. Wage UMP 2025 <span class="meth-tip" data-tip="ump">?</span></td><td>${fUmp(prov.ump)}</td></tr>
          <tr><td style="font-size:8px;padding-bottom:1px" colspan="2"><span class="econ-src">Source: Kemnaker 2025</span></td></tr>
          <tr><td>Industrial Land Price <span class="meth-tip" data-tip="ind_land">?</span></td><td>Rp ${prov.indLand?.toLocaleString()}/sqm</td></tr>
          <tr><td>Agricultural Land Price <span class="meth-tip" data-tip="agr_land">?</span></td><td>Rp ${prov.agrLand?.toLocaleString()}/sqm</td></tr>
          <tr><td>Commercial Land Price <span class="meth-tip" data-tip="com_land">?</span></td><td>Rp ${prov.comLand?.toLocaleString()}/sqm</td></tr>
          <tr><td style="font-size:8px" colspan="2"><span class="econ-src">Source: KJPP Survey 2024</span></td></tr>
          <tr><td>Electricity (Industrial) <span class="meth-tip" data-tip="elec">?</span></td><td>IDR ${prov.elec?.toLocaleString()}/kWh</td></tr>
          <tr><td style="font-size:8px" colspan="2"><span class="econ-src">Source: PLN 2024</span></td></tr>
          <tr><td>Logistics to Port <span class="meth-tip" data-tip="logistics">?</span></td><td>IDR ${prov.logistics?.toLocaleString()}M/TEU</td></tr>
          <tr><td style="font-size:8px" colspan="2"><span class="econ-src">Source: World Bank LPI 2024</span></td></tr>
          <tr><td>KEK Tax Holiday <span class="meth-tip" data-tip="kek">?</span></td><td class="${prov.kek==='Yes'?'kek-yes':'kek-no'}">${prov.kek==='Yes'?'✓ Available':'✗ Not Available'}</td></tr>
          <tr><td style="font-size:8px" colspan="2"><span class="econ-src">Source: Dewan Nasional KEK 2024</span></td></tr>
        </table>
      </div>
      <div class="det-section">
        <div class="det-section-title">Natural Resources (ESDM 2024) <span class="meth-tip" data-tip="resources">?</span></div>
        <div class="tags-wrap">${(prov.resources||'Not mapped').split('·').map(r=>`<span class="tag">${r.trim()}</span>`).join('')}</div>
      </div>
    </div>

    <!-- SWOT TAB -->
    <div class="det-tab-content" id="tab-swot" style="padding:14px">
      <div class="swot-grid">
        ${swotQ(swot.strengths,'S','Strengths','⊕')}
        ${swotQ(swot.weaknesses,'W','Weaknesses','⊖')}
        ${swotQ(swot.opportunities,'O','Opportunities','◈')}
        ${swotQ(swot.threats,'T','Threats','⚠')}
      </div>
      <div class="sep"></div>
      <div class="det-source">${prov.source}</div>
    </div>

    <!-- ZONES TAB -->
    <div class="det-tab-content" id="tab-zones" style="padding:14px">
      <div class="det-section">
        <div class="det-section-title">Economic Zones & KEK <span class="meth-tip" data-tip="zones">?</span></div>
        <div class="zone-list">${(prov.zones||'No special zones').split('·').map(z=>`<div class="zone-item">🏭 ${z.trim()}</div>`).join('')}</div>
      </div>
      <div class="det-section" style="margin-top:12px">
        <div class="det-section-title">Natural Resources <span class="meth-tip" data-tip="resources">?</span></div>
        <div class="tags-wrap">${(prov.resources||'Not mapped').split('·').map(r=>`<span class="tag">${r.trim()}</span>`).join('')}</div>
      </div>
    </div>`;
  }

  function switchTab(id, el) {
    document.querySelectorAll('.det-tab').forEach(t=>t.classList.remove('active'));
    document.querySelectorAll('.det-tab-content').forEach(t=>t.classList.remove('active'));
    if (el) el.classList.add('active');
    const tc = document.getElementById('tab-'+id);
    if (tc) tc.classList.add('active');
  }

  return { render, renderKEK, switchTab };
}());
