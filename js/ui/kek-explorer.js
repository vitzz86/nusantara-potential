'use strict';
window.NP = window.NP || {};

/* ════════════════════════════════════════════════════════════
   KEK EXPLORER — Special Economic Zone catalogue
   Renders a filterable card grid from NP.KEK_DATA. Clicking a
   card flies the map to that KEK and opens its detail card.
   ════════════════════════════════════════════════════════════ */
NP.KekExplorer = (function() {
  var visible = false;
  var filterType = 'all';
  var searchText = '';

  var TYPE_COLORS = {
    Manufaktur:  '#60A5FA',
    Pariwisata:  '#F9A8D4',
    Digital:     '#2DD4BF',
    'Jasa Lainnya':'#6EE7B7'
  };

  function esc(s) {
    if (s == null) return '';
    return String(s).replace(/[&<>"]/g, function(c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; });
  }

  function getList() {
    if (!NP.KEK_DATA) return [];
    var list = NP.KEK_DATA.slice();
    if (filterType !== 'all') {
      list = list.filter(function(k) { return k.type === filterType; });
    }
    if (searchText) {
      var st = searchText.toLowerCase();
      list = list.filter(function(k) {
        return (k.name||'').toLowerCase().indexOf(st) >= 0
            || (k.province||'').toLowerCase().indexOf(st) >= 0
            || (k.activities||'').toLowerCase().indexOf(st) >= 0;
      });
    }
    // Sort: Operasional first, then by cumulative investment desc
    list.sort(function(a, b) {
      var sa = a.status === 'Operasional' ? 0 : 1;
      var sb = b.status === 'Operasional' ? 0 : 1;
      if (sa !== sb) return sa - sb;
      return (b.invAccum || 0) - (a.invAccum || 0);
    });
    return list;
  }

  function renderTypeFilter() {
    var el = document.getElementById('kek-type-filter');
    if (!el || !NP.KEK_DATA) return;
    var types = ['all'].concat(Array.from(new Set(NP.KEK_DATA.map(function(k){ return k.type; }))));
    el.innerHTML = types.map(function(t) {
      var label = t === 'all' ? 'All' : t;
      var col = t === 'all' ? '' : TYPE_COLORS[t] || '#C9A84C';
      var active = filterType === t ? ' active' : '';
      var style = t !== 'all' && active ? ' style="background:'+col+'22;color:'+col+';border-color:'+col+'66"' : '';
      return '<button class="dt-island-btn'+active+'"'+style+' onclick="NP.KekExplorer.setType(\''+t+'\')">'+esc(label)+'</button>';
    }).join('') +
    ' <input class="dt-search" id="kek-search" type="text" placeholder="🔍  Search KEK / province / activity…" oninput="NP.KekExplorer.setSearch(this.value)" style="width:240px;margin-left:8px">';
  }

  function statusBadge(kek) {
    var op = kek.status === 'Operasional';
    var col = op ? '#2DD4BF' : '#FBBF24';
    var bg = op ? 'rgba(45,212,191,0.12)' : 'rgba(251,191,36,0.12)';
    return '<span class="kek-status-badge" style="background:'+bg+';color:'+col+';border:1px solid '+col+'55">● '+esc(kek.status)+'</span>';
  }

  function renderCards() {
    var el = document.getElementById('kek-grid');
    if (!el) return;
    var list = getList();
    if (list.length === 0) {
      el.innerHTML = '<div style="padding:40px;text-align:center;color:var(--tx-muted);font-size:11px">No KEK matches your filters.</div>';
      return;
    }
    el.innerHTML = list.map(function(k) {
      var col = TYPE_COLORS[k.type] || '#C9A84C';
      return '<div class="kek-card" onclick="NP.KekExplorer.openKEK(\''+esc(k.id)+'\')" style="border-top:3px solid '+col+'">'
        + '<div class="kek-card-head">'
        +   '<div class="kek-card-type" style="background:'+col+'1f;color:'+col+';border:1px solid '+col+'55">'+esc(k.type)+'</div>'
        +   statusBadge(k)
        + '</div>'
        + '<div class="kek-card-name">'+esc(k.name)+'</div>'
        + '<div class="kek-card-prov">'+esc(k.province)+'</div>'
        + '<div class="kek-card-stats">'
        +   '<div><span>Area</span><strong>'+(k.area? k.area.toLocaleString('id-ID')+' ha' : '—')+'</strong></div>'
        +   '<div><span>Cumul. Inv.</span><strong>'+(k.invAccum!=null? 'IDR '+k.invAccum.toFixed(1)+'T' : '—')+'</strong></div>'
        +   '<div><span>Inv. 2024</span><strong>'+(k.inv2024!=null? 'IDR '+k.inv2024.toFixed(1)+'T' : '—')+'</strong></div>'
        +   '<div><span>Workers</span><strong>'+(k.workers!=null? k.workers.toLocaleString('id-ID') : '—')+'</strong></div>'
        +   '<div><span>Businesses</span><strong>'+(k.businesses!=null? k.businesses : '—')+'</strong></div>'
        +   '<div><span>Operational</span><strong>'+esc(k.operational || '—')+'</strong></div>'
        + '</div>'
        + '<div class="kek-card-activities" title="'+esc(k.activities||'')+'">'+esc(k.activities||'—')+'</div>'
        + '<div class="kek-card-foot">'
        +   '<div class="kek-card-law">'+esc(k.law || '')+'</div>'
        +   '<div class="kek-card-go">View on map →</div>'
        + '</div>'
        + '</div>';
    }).join('');
  }

  function openKEK(id) {
    if (!NP.KEK_DATA) return;
    var kek = NP.KEK_DATA.find(function(k){ return k.id === id; });
    if (!kek) return;
    hide();
    if (NP.MapEngine && NP.MapEngine.flyTo) {
      NP.MapEngine.flyTo(kek.lat, kek.lon, 10);
    }
    if (NP.Detail && NP.Detail.renderKEK) {
      NP.Detail.renderKEK(kek);
    }
  }

  function setType(t) {
    filterType = t;
    renderTypeFilter();
    renderCards();
  }

  function setSearch(v) {
    searchText = v;
    renderCards();
  }

  function show() {
    visible = true;
    if (NP.DataTable && NP.DataTable.hide) NP.DataTable.hide();
    var panel = document.getElementById('kek-panel');
    if (panel) panel.classList.add('open');
    renderTypeFilter();
    renderCards();
  }

  function hide() {
    visible = false;
    var panel = document.getElementById('kek-panel');
    if (panel) {
      panel.classList.remove('open');
      // Reset inner scroll so reopening starts fresh and no stale scroll
      // position can leak through to the next paint.
      var body = panel.querySelector('.kek-pane-body');
      if (body) body.scrollTop = 0;
    }
  }

  function toggle() { if (visible) hide(); else show(); }

  return { show: show, hide: hide, toggle: toggle, setType: setType, setSearch: setSearch, openKEK: openKEK };
}());
