'use strict';
window.NP = window.NP || {};

NP.App = (function() {
  var provinces = [];
  var selectedId = null;
  var tooltipEl;

  function getProvince(id) {
    return provinces.find(function(p) { return p.id === id; }) || null;
  }

  function applyWeights(weights) {
    provinces = NP.Scoring.computeWithWeights(
      NP.PROVINCES, weights.w1, weights.w2, weights.w3, weights.w4
    );
    NP.MapEngine.rebuild(provinces);
    NP.Panels.renderRankings(provinces);
  }

  function selectProvince(id) {
    selectedId = id;
    var prov = getProvince(id);
    if (!prov) { return; }
    NP.MapEngine.setSelected(id);
    NP.Detail.render(prov);
    var ctr = NP.MapEngine.getProvCenter(prov);
    if (ctr) { NP.MapEngine.flyTo(ctr.lat, ctr.lng, 7); }
    document.querySelectorAll('.rank-item').forEach(function(el) {
      el.classList.toggle('active', el.dataset.id === id);
    });
  }

  function closeDetail() {
    selectedId = null;
    NP.MapEngine.setSelected(null);
    var panel = document.getElementById('detail-panel');
    if (panel) { panel.classList.remove('open'); }
    document.querySelectorAll('.rank-item').forEach(function(el) {
      el.classList.remove('active');
    });
  }

  function openCalculator(pId) {
    NP.Calculator.show(pId || selectedId);
  }

  function closeCalculator() {
    NP.Calculator.hide();
  }

  function setLayer(layer) {
    NP.MapEngine.setLayer(layer);
    document.querySelectorAll('.layer-btn').forEach(function(b) {
      b.classList.toggle('active', b.dataset.layer === layer);
      if (b.dataset.layer === layer) {
        var col = b.getAttribute('data-color') || '#C9A84C';
        b.style.background = col;
        b.style.color = '#0F1923';
        b.style.borderColor = col;
      } else {
        b.style.background = '';
        b.style.color = '';
        b.style.borderColor = '';
      }
    });
  }

  function showTooltip(prov, e) {
    var tt = tooltipEl;
    if (!tt) { return; }
    if (!prov || !e) { tt.style.display = 'none'; return; }

    var html = '';
    if (prov._kek) {
      var k = prov._kek;
      var stCol = k.status === 'Operasional' ? '#2DD4BF' : '#FBBF24';
      html = '<div class="tt-name">' + k.name + '</div>' +
        '<div class="tt-row"><span>Type</span><strong>' + k.type + '</strong></div>' +
        '<div class="tt-row"><span>Status</span><strong style="color:' + stCol + '">' + k.status + '</strong></div>' +
        '<div class="tt-row"><span>Cumul. Inv.</span><strong>' + (k.invAccum ? 'IDR ' + k.invAccum.toFixed(1) + 'T' : '—') + '</strong></div>' +
        '<div class="tt-row"><span>Workers</span><strong>' + (k.workers ? k.workers.toLocaleString() : '—') + '</strong></div>' +
        '<div class="tt-theme">' + k.activities + '</div>';
    } else {
      var score = prov.dynScore !== undefined ? prov.dynScore : prov.scores.final;
      var t = NP.Scoring.getTier(score);
      html = '<div class="tt-name" style="color:' + prov.color + '">' + prov.name + '</div>' +
        '<div class="tt-badge" style="background:' + t.t + '18;color:' + t.t + ';border:1px solid ' + t.t + '30">' + t.label + '</div>' +
        '<div class="tt-row"><span>Score</span><strong style="color:' + t.t + '">' + score.toFixed(1) + '</strong></div>' +
        '<div class="tt-row"><span>GDP 2025</span><strong>IDR ' + prov.gdp.toFixed(0) + 'T</strong></div>' +
        '<div class="tt-row"><span>FDI 2025</span><strong>IDR ' + prov.fdi.toFixed(1) + 'T</strong></div>' +
        '<div class="tt-row"><span>UMP 2025</span><strong>Rp ' + (prov.ump ? prov.ump.toLocaleString('id-ID') : '—') + '/mo</strong></div>' +
        '<div class="tt-theme">' + prov.theme + '</div>' +
        '<div class="tt-hint">Click to open full analysis →</div>';
    }
    tt.innerHTML = html;
    tt.style.display = 'block';
    var mx = e.clientX || 0;
    var my = e.clientY || 0;
    var tw = tt.offsetWidth;
    var th = tt.offsetHeight;
    tt.style.left = (mx + 16 + tw > window.innerWidth ? mx - tw - 16 : mx + 16) + 'px';
    tt.style.top  = (my + 14 + th > window.innerHeight ? my - th - 14 : my + 14) + 'px';
  }

  function bindUI() {
    document.querySelectorAll('[data-sort]').forEach(function(el) {
      el.addEventListener('click', function() {
        document.querySelectorAll('[data-sort]').forEach(function(e) { e.classList.remove('active'); });
        el.classList.add('active');
        NP.Panels.setSortFilter(el.dataset.sort, undefined);
        NP.Panels.renderRankings(provinces);
      });
    });

    document.querySelectorAll('[data-island]').forEach(function(el) {
      el.addEventListener('click', function() {
        document.querySelectorAll('[data-island]').forEach(function(e) { e.classList.remove('active'); });
        el.classList.add('active');
        NP.Panels.setSortFilter(undefined, el.dataset.island);
        NP.Panels.renderRankings(provinces);
      });
    });

    var kekToggle = document.getElementById('toggle-kek');
    if (kekToggle) {
      kekToggle.addEventListener('change', function(e) {
        NP.MapEngine.setKEK(e.target.checked);
      });
    }

    document.querySelectorAll('[data-basemap]').forEach(function(el) {
      el.addEventListener('click', function() {
        document.querySelectorAll('[data-basemap]').forEach(function(e) { e.classList.remove('active'); });
        el.classList.add('active');
        NP.MapEngine.setBasemap(el.dataset.basemap);
      });
    });

    var resetBtn = document.getElementById('reset-weights');
    if (resetBtn) {
      resetBtn.addEventListener('click', function() {
        var defaults = { w1: 3.5, w2: 3.0, w3: 2.0, w4: 1.5 };
        Object.keys(defaults).forEach(function(k) {
          NP.Panels.onWeightChange(k, defaults[k]);
          var sl = document.getElementById('sl-' + k);
          if (sl) { sl.value = defaults[k]; }
        });
      });
    }

    var calcClose = document.getElementById('calc-close');
    if (calcClose) {
      calcClose.addEventListener('click', function() { NP.Calculator.hide(); });
    }

    document.addEventListener('mousemove', function(e) {
      var tt = tooltipEl;
      if (!tt || tt.style.display === 'none') { return; }
      var tw = tt.offsetWidth;
      var th = tt.offsetHeight;
      tt.style.left = (e.clientX + 16 + tw > window.innerWidth ? e.clientX - tw - 16 : e.clientX + 16) + 'px';
      tt.style.top  = (e.clientY + 14 + th > window.innerHeight ? e.clientY - th - 14 : e.clientY + 14) + 'px';
    });
  }

  function init() {
    tooltipEl = document.getElementById('tooltip');
    provinces = NP.Scoring.computeWithWeights(NP.PROVINCES, 3.5, 3.0, 2.0, 1.5);
    NP.Panels.renderNationalKPIs();
    NP.Panels.renderWeightSliders();
    NP.Panels.renderLayerBar();
    NP.Panels.renderSectorLegend();
    NP.Panels.renderRankings(provinces);

    NP.MapEngine.init(
      'map-canvas',
      provinces,
      function(prov, e) { showTooltip(prov, e); },
      function(prov) {
        if (!prov) { return; }
        if (prov._kek) { NP.Detail.renderKEK(prov._kek); }
        else { selectProvince(prov.id); }
      }
    );

    bindUI();
    setTimeout(function() { selectProvince('jawa_barat'); }, 2000);
  }

  return {
    init: init,
    getProvince: getProvince,
    selectProvince: selectProvince,
    closeDetail: closeDetail,
    openCalculator: openCalculator,
    closeCalculator: closeCalculator,
    setLayer: setLayer,
    applyWeights: applyWeights
  };
}());

document.addEventListener('DOMContentLoaded', NP.App.init);
