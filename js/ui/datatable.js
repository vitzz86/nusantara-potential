'use strict';
window.NP = window.NP || {};

/* ── Data Table Panel (full province data explorer) ─────────── */
NP.DataTable = (function() {
  var visible = false;
  var sortCol = 'score', sortDir = -1;
  var filterText = '', filterIsland = 'all';

  /* Column definitions */
  var COLS = [
    { key:'rank',      label:'#',           w:36,  fmt:function(v){ return v; },  align:'center', tip:'' },
    { key:'name',      label:'Province',    w:130, fmt:function(v){ return v; },  align:'left',   tip:'' },
    { key:'island',    label:'Island',      w:90,  fmt:function(v){ return v; },  align:'left',   tip:'' },
    { key:'sector',    label:'Sector',      w:90,  fmt:function(v){ return v; },  align:'left',   tip:'' },
    { key:'score',     label:'Index',       w:58,  fmt:function(v){ return v.toFixed(1); }, align:'center', tip:'dynamic_index', color:'#C9A84C' },
    { key:'market',    label:'Market',      w:58,  fmt:function(v){ return v.toFixed(1); }, align:'center', tip:'pillar1', color:'#60A5FA' },
    { key:'infra',     label:'Infra',       w:52,  fmt:function(v){ return v.toFixed(1); }, align:'center', tip:'pillar2', color:'#34D399' },
    { key:'cost',      label:'Cost',        w:52,  fmt:function(v){ return v.toFixed(1); }, align:'center', tip:'pillar3', color:'#F87171' },
    { key:'human',     label:'Human',       w:52,  fmt:function(v){ return v.toFixed(1); }, align:'center', tip:'pillar4', color:'#A78BFA' },
    { key:'gdp',       label:'GDP (IDR T)', w:80,  fmt:function(v){ return v.toFixed(0); }, align:'right',  tip:'gdp_growth' },
    { key:'gr',        label:'Growth %',    w:68,  fmt:function(v){ return '+'+v.toFixed(1)+'%'; }, align:'right', tip:'gdp_growth' },
    { key:'fdi',       label:'FDI (IDR T)', w:74,  fmt:function(v){ return v.toFixed(1); }, align:'right',  tip:'' },
    { key:'hdi',       label:'HDI',         w:52,  fmt:function(v){ return (v*100).toFixed(1); }, align:'center', tip:'hdi' },
    { key:'pov',       label:'Poverty %',   w:62,  fmt:function(v){ return (v*100).toFixed(1)+'%'; }, align:'center', tip:'' },
    { key:'un',        label:'Unempl %',    w:60,  fmt:function(v){ return (v*100).toFixed(1)+'%'; }, align:'center', tip:'' },
    { key:'pop',       label:'Pop (M)',      w:58,  fmt:function(v){ return v.toFixed(1); }, align:'center', tip:'' },
    { key:'ump',       label:'UMP (IDR)',    w:80,  fmt:function(v){ return v?v.toLocaleString('id-ID'):'—'; }, align:'right', tip:'opex_wage' },
    { key:'indLand',   label:'Ind Land/sqm', w:86, fmt:function(v){ return v?v.toLocaleString('id-ID'):'—'; }, align:'right', tip:'capex_land' },
    { key:'logistics', label:'Logist (M)',   w:68,  fmt:function(v){ return v||'—'; }, align:'center', tip:'' },
    { key:'kek',       label:'KEK',          w:42,  fmt:function(v){ return v; }, align:'center', tip:'' },
    { key:'port',      label:'Port',         w:42,  fmt:function(v){ return v||'—'; }, align:'center', tip:'pillar2' },
    { key:'power',     label:'Power',        w:46,  fmt:function(v){ return v||'—'; }, align:'center', tip:'pillar2' },
    { key:'road',      label:'Road',         w:42,  fmt:function(v){ return v||'—'; }, align:'center', tip:'pillar2' },
    { key:'internet',  label:'Net',          w:38,  fmt:function(v){ return v||'—'; }, align:'center', tip:'pillar2' },
    { key:'source',    label:'Sources',      w:220, fmt:function(v){ return v; }, align:'left',   tip:'' },
  ];

  function getRowValue(p, key) {
    switch(key) {
      case 'rank':     return 0; /* filled in after sort */
      case 'score':    return p.dynScore !== undefined ? p.dynScore : p.scores.final;
      case 'market':   return p.scores.market;
      case 'infra':    return p.scores.infra;
      case 'cost':     return p.scores.cost;
      case 'human':    return p.scores.human;
      default:         return p[key];
    }
  }

  function getSortRows() {
    var provs = NP.App ? NP.Scoring.computeWithWeights(
      NP.PROVINCES, 3.5, 3.0, 2.0, 1.5
    ) : [];
    /* filter */
    if (filterIsland !== 'all') {
      provs = provs.filter(function(p) { return p.island === filterIsland; });
    }
    if (filterText) {
      var ft = filterText.toLowerCase();
      provs = provs.filter(function(p) {
        return p.name.toLowerCase().includes(ft) ||
               p.island.toLowerCase().includes(ft) ||
               p.sector.toLowerCase().includes(ft);
      });
    }
    /* sort */
    provs.sort(function(a, b) {
      var av = getRowValue(a, sortCol);
      var bv = getRowValue(b, sortCol);
      if (av == null) { av = -Infinity; }
      if (bv == null) { bv = -Infinity; }
      if (typeof av === 'string') { return av.localeCompare(bv) * sortDir; }
      return (av - bv) * sortDir;
    });
    return provs;
  }

  function tierDot(score) {
    var t = NP.Scoring.getTier(score);
    return '<span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:'+t.t+';margin-right:3px;vertical-align:middle"></span>';
  }

  function renderTable() {
    var rows = getSortRows();
    var el = document.getElementById('dt-tbody');
    if (!el) { return; }

    el.innerHTML = rows.map(function(p, i) {
      var score = p.dynScore !== undefined ? p.dynScore : p.scores.final;
      var t = NP.Scoring.getTier(score);
      var isNew = p.isNew;
      var bg = i % 2 === 0 ? 'background:#141E2A' : 'background:#131B27';

      return '<tr class="dt-row" style="' + bg + '" onclick="NP.App.selectProvince(\'' + p.id + '\');NP.DataTable.hide()">' +
        COLS.map(function(col) {
          var raw = col.key === 'rank' ? (i + 1) : getRowValue(p, col.key);
          var disp = raw != null ? col.fmt(raw) : '—';
          var style = 'text-align:' + col.align + ';padding:5px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:' + col.w + 'px;font-size:10px;';
          if (col.color) { style += 'color:' + col.color + ';font-family:JetBrains Mono,monospace;font-weight:700;'; }
          if (col.key === 'name') {
            disp = (isNew ? '<span style="color:#FBBF24;font-size:8px">NEW </span>' : '') + tierDot(score) + disp;
            style += 'color:#E8EDF2;font-weight:600;';
          }
          if (col.key === 'kek') {
            style += 'color:' + (raw === 'Yes' ? '#2DD4BF' : '#566577') + ';font-weight:600;';
          }
          if (col.key === 'gr' && p.gr > 8) { style += 'color:#34D399;'; }
          if (col.key === 'pov' && p.pov > 0.15) { style += 'color:#FB7185;'; }
          if (col.key === 'source') { style += 'color:#566577;font-size:8px;white-space:normal;line-height:1.4;'; }
          return '<td style="' + style + '">' + disp + '</td>';
        }).join('') +
      '</tr>';
    }).join('');
  }

  function renderHeader() {
    var el = document.getElementById('dt-thead-row');
    if (!el) { return; }
    el.innerHTML = COLS.map(function(col) {
      var isActive = col.key === sortCol;
      var arrow = isActive ? (sortDir === -1 ? ' ↓' : ' ↑') : '';
      var tipHtml = col.tip ? '<span class="meth-tip" data-tip="' + col.tip + '" onclick="event.stopPropagation();NP.Methodology.show(\'' + col.tip + '\',this)">?</span>' : '';
      return '<th style="padding:6px 6px;text-align:' + col.align + ';min-width:' + col.w + 'px;max-width:' + col.w + 'px;' +
        'font-size:9px;font-weight:700;color:' + (isActive ? '#C9A84C' : '#8899A6') + ';' +
        'text-transform:uppercase;letter-spacing:.5px;white-space:nowrap;cursor:pointer;' +
        'border-bottom:2px solid ' + (isActive ? '#C9A84C' : 'rgba(255,255,255,0.07)') + '" ' +
        'onclick="NP.DataTable.sortBy(\'' + col.key + '\')">' +
        col.label + arrow + ' ' + tipHtml + '</th>';
    }).join('');
  }

  function sortBy(key) {
    if (sortCol === key) { sortDir *= -1; }
    else { sortCol = key; sortDir = -1; }
    renderHeader();
    renderTable();
  }

  function applySearch(val) {
    filterText = val;
    renderTable();
  }

  function applyIsland(val) {
    filterIsland = val;
    document.querySelectorAll('.dt-island-btn').forEach(function(b) {
      b.classList.toggle('active', b.dataset.island === val);
    });
    renderTable();
  }

  function show() {
    visible = true;
    if (NP.KekExplorer && NP.KekExplorer.hide) NP.KekExplorer.hide();
    var panel = document.getElementById('datatable-panel');
    if (panel) { panel.classList.add('open'); }
    renderHeader();
    renderTable();
  }

  function hide() {
    visible = false;
    var panel = document.getElementById('datatable-panel');
    if (panel) { panel.classList.remove('open'); }
  }

  function toggle() {
    if (visible) { hide(); } else { show(); }
  }

  return { show: show, hide: hide, toggle: toggle, sortBy: sortBy, applySearch: applySearch, applyIsland: applyIsland };
}());
