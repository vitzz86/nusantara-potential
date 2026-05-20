'use strict';
window.NP = window.NP || {};

NP.Panels = (function() {
  let currentWeights = { w1:3.5, w2:3.0, w3:2.0, w4:1.5 };
  let currentSort = 'score', currentIsland = 'all';
  let provinces = [];

  const PILLAR_DEFS = [
    { key:'w1', label:'Market Potential',       pct:'35%', color:'#60A5FA', tip:'pillar1' },
    { key:'w2', label:'Infrastructure',          pct:'30%', color:'#34D399', tip:'pillar2' },
    { key:'w3', label:'Cost Competitiveness',    pct:'20%', color:'#F87171', tip:'pillar3' },
    { key:'w4', label:'Human Capital',           pct:'15%', color:'#A78BFA', tip:'pillar4' },
  ];

  // Sector palette — used in left ranking list color bar + detail page.
  // Each province's bar colour tells you its dominant investment sector.
  const SECTOR_COLOR = {
    Energy:'#FBBF24', Agriculture:'#34D399', Industry:'#60A5FA',
    Mining:'#FB7185', Tourism:'#F9A8D4', Technology:'#A78BFA', Maritime:'#22D3EE'
  };
  NP._SECTOR_COLOR = SECTOR_COLOR;

  // Lucide-style line icons for each sector (14px inline SVG).
  const SECTOR_ICON = {
    Energy:      '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 4 14 11 14 9 22 20 9 13 9"/></svg>',
    Agriculture: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22V6M12 11L7 9M12 11L17 9M12 15L7 13M12 15L17 13M12 7L7 5M12 7L17 5"/></svg>',
    Industry:    '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21V13H9V17L15 13V17L21 13V21H3Z"/></svg>',
    Mining:      '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4L20 20M20 4L4 20"/></svg>',
    Tourism:     '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="6" r="2.5"/><path d="M12 8.5V22M12 12C9 11 6 13 5 16M12 12C15 11 18 13 19 16"/></svg>',
    Technology:  '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="7" width="10" height="10" rx="1"/><rect x="10" y="10" width="4" height="4"/><path d="M4 10H7M4 14H7M17 10H20M17 14H20M10 4V7M14 4V7M10 17V20M14 17V20"/></svg>',
    Maritime:    '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12C7 6 13 6 17 9C20 11 21 14 17 16C13 19 7 19 3 12ZM17 9L21 5M17 16L21 20"/></svg>'
  };
  NP._SECTOR_ICON = SECTOR_ICON;
  function sectorColor(s) { return SECTOR_COLOR[s] || '#C9A84C'; }
  function sectorIcon(s)  { return SECTOR_ICON[s]  || ''; }

  function renderNationalKPIs() {
    const el = document.getElementById('kpi-bar');
    if (!el) return;
    const kpis = [
      { v:'IDR 20,892T', l:'National GDP',    c:'#60A5FA', t:'gdp' },
      { v:'+5.11%',      l:'GDP Growth',      c:'#34D399', t:'gdp_growth' },
      { v:'IDR 1,931T',  l:'Investment 2025', c:'#C9A84C', t:'total_investment' },
      { v:'75.90',       l:'HDI 2025',        c:'#E8EDF2', t:'hdi' },
      { v:'8.47%',       l:'Poverty',         c:'#FB7185', t:'poverty' },
    ];
    el.innerHTML = kpis.map(k => `<div class="kpi-item"><div class="kpi-val" style="color:${k.c}">${k.v}</div><div class="kpi-lbl">${k.l} <span class="meth-tip" data-tip="${k.t}">?</span></div></div>`).join('');
  }

  function renderWeightSliders() {
    const el = document.getElementById('weight-sliders');
    if (!el) return;
    el.innerHTML = PILLAR_DEFS.map(p => {
      const w = currentWeights[p.key];
      return `<div class="wt-slider-group">
        <div class="wt-label-row">
          <span class="wt-label" style="color:${p.color}">${p.label} <span class="meth-tip" data-tip="${p.tip}">?</span></span>
          <span class="wt-val" id="wv-${p.key}" style="color:${p.color}">${w.toFixed(1)}</span>
        </div>
        <div class="wt-input-row">
          <div class="wt-track" style="position:relative">
            <div class="wt-fill" id="wf-${p.key}" style="width:${w*10}%;background:${p.color}"></div>
            <input type="range" class="wt-range" min="0" max="10" step="0.5" value="${w}"
              style="--thumb-color:${p.color}"
              oninput="NP.Panels.onWeightChange('${p.key}',this.value)">
          </div>
          <span class="wt-pct">def ${p.pct}</span>
        </div>
      </div>`;
    }).join('');
  }

  function onWeightChange(key, val) {
    currentWeights[key] = parseFloat(val);
    const ve = document.getElementById('wv-'+key);
    const fe = document.getElementById('wf-'+key);
    if (ve) ve.textContent = parseFloat(val).toFixed(1);
    if (fe) fe.style.width = (parseFloat(val)*10)+'%';
    if (NP.App && NP.App.applyWeights) NP.App.applyWeights(currentWeights);
  }

  function renderLayerBar() {
    const el = document.getElementById('layer-bar');
    if (!el) return;
    const layers = [
      { id:'score',  label:'Inv. Score', color:'#C9A84C' },
      { id:'market', label:'Market',     color:'#60A5FA' },
      { id:'infra',  label:'Infra',      color:'#34D399' },
      { id:'cost',   label:'Cost',       color:'#F87171' },
      { id:'human',  label:'Human Cap.', color:'#A78BFA' },
      { id:'gdp',    label:'GDP',        color:'#38BDF8' },
      { id:'fdi',    label:'FDI',        color:'#FBBF24' },
    ];
    el.innerHTML = layers.map(l =>
      `<button class="layer-btn${l.id==='score'?' active':''}" data-layer="${l.id}"
         style="${l.id==='score'?'background:'+l.color+';color:#000;':''}"
         onclick="NP.App.setLayer('${l.id}',this)">${l.label}</button>`
    ).join('');
  }

  function getSortVal(p) {
    switch (currentSort) {
      case 'gdp':    return p.gdp;
      case 'fdi':    return p.fdi;
      case 'growth': return p.gr;
      case 'cost':   return p.scores.cost;
      default:       return p.dynScore !== undefined ? p.dynScore : p.scores.final;
    }
  }

  function renderRankings(provs) {
    provinces = provs;
    const el = document.getElementById('rankings-list');
    if (!el) return;

    let list = currentIsland === 'all' ? [...provs] : provs.filter(p => p.island === currentIsland);
    list.sort((a,b) => getSortVal(b)-getSortVal(a));

    el.innerHTML = list.map((p,i) => {
      const score = p.dynScore !== undefined ? p.dynScore : p.scores.final;
      const t = NP.Scoring.getTier(score);
      const sc = sectorColor(p.sector);
      const dispVal = currentSort==='gdp'? `IDR ${p.gdp.toFixed(0)}T`
                    : currentSort==='fdi'? `IDR ${p.fdi.toFixed(1)}T`
                    : currentSort==='growth'? `${p.gr.toFixed(1)}%`
                    : currentSort==='cost'? `${p.scores.cost.toFixed(0)}`
                    : score.toFixed(1);
      return `<div class="rank-item${p.isNew?' rank-new-bg':''}" data-id="${p.id}" onclick="NP.App.selectProvince('${p.id}')">
        <div class="rank-num" style="background:${t.t}22;color:${t.t}">${i+1}</div>
        <div class="rank-sector" title="${p.sector}" style="background:${sc}1a;color:${sc};border:1px solid ${sc}55">${sectorIcon(p.sector)}</div>
        <div class="rank-info">
          <div class="rank-name">${p.isNew?'<span class="rank-new-tag">NEW </span>':''}${p.name}</div>
          <div class="rank-sub"><span style="color:${sc}">${p.sector}</span> · ${p.island}</div>
        </div>
        <div class="rank-right">
          <div class="rank-score" style="color:${t.t}">${dispVal}</div>
          <button class="rank-cmp-btn" data-id="${p.id}" onclick="event.stopPropagation();NP.Compare.addProvince(NP.App.getProvince('${p.id}'))">⊕</button>
        </div>
      </div>`;
    }).join('');
  }

  function renderSectorLegend() {
    const el = document.getElementById('sector-legend');
    if (!el) return;
    const sectors = Object.keys(SECTOR_COLOR);
    el.innerHTML = '<div class="leg-title">Color = Sector</div>' +
      '<div class="leg-row">' +
      sectors.map(function(s) {
        return '<div class="leg-chip" style="color:' + SECTOR_COLOR[s] + ';border-color:' + SECTOR_COLOR[s] + '55;background:' + SECTOR_COLOR[s] + '15">'
          + '<span class="leg-ico">' + sectorIcon(s) + '</span>'
          + '<span>' + s + '</span></div>';
      }).join('') + '</div>';
  }

  function getWeights() { return currentWeights; }
  function setSortFilter(sort, island) {
    if (sort !== undefined) currentSort = sort;
    if (island !== undefined) currentIsland = island;
  }

  return { renderNationalKPIs, renderWeightSliders, renderLayerBar, renderRankings, renderSectorLegend, onWeightChange, getSortFilter:()=>({sort:currentSort,island:currentIsland}), getWeights, setSortFilter, sectorColor, sectorIcon };
}());
