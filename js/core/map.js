'use strict';
window.NP = window.NP || {};

// ── Leaflet-based map engine ──────────────────────────────────
NP.MapEngine = (function() {
  let map, provinceGeoLayer, kekLayer, glyphLayer;
  let currentLayer = 'score';
  let showKEK = true;
  let selectedId = null;
  let onHoverCb = null, onClickCb = null;
  let provinces = [];
  let provDataMap = {}; // geoName → province data

  // Match GeoJSON NAME_1 to our province id
  function matchProv(geoName) {
    const g = geoName.toLowerCase()
      .replace(/provinsi|daerah istimewa|nanggroe|kepulauan/g,'')
      .replace(/[-_]/g,' ').trim();
    return provinces.find(p => {
      const n = p.geoName.toLowerCase()
        .replace(/provinsi|daerah istimewa|nanggroe|kepulauan/g,'')
        .replace(/[-_]/g,' ').trim();
      return n === g || n.includes(g) || g.includes(n);
    }) || null;
  }

  function getScore(prov) {
    if (!prov) return 0;
    const s = prov.scores;
    switch (currentLayer) {
      case 'market': return s.market;
      case 'infra':  return s.infra;
      case 'cost':   return s.cost;
      case 'human':  return s.human;
      case 'fdi':    return Math.min(100, (prov.fdi / 300) * 100);
      case 'gdp':    return Math.min(100, (prov.gdp / 4000) * 100);
      default:       return prov.dynScore !== undefined ? prov.dynScore : s.final;
    }
  }

  function scoreToFill(score) {
    // Soft, readable gradient: muted blue-gray → teal
    if (score >= 70) return '#2DD4BF';
    if (score >= 55) return '#60A5FA';
    if (score >= 40) return '#FBBF24';
    return '#FB7185';
  }

  function getStyle(feature) {
    const name = feature.properties.NAME_1 || '';
    const prov = matchProv(name);
    const score = getScore(prov);
    const fill = scoreToFill(score);
    const isSel = prov && prov.id === selectedId;
    return {
      fillColor: fill,
      fillOpacity: isSel ? 0.78 : 0.48,
      color: isSel ? '#C9A84C' : 'rgba(255,255,255,0.22)',
      weight: isSel ? 2.2 : 1.0,
      dashArray: null,
      lineJoin: 'round',
      lineCap: 'round',
    };
  }

  function onEachFeature(feature, layer) {
    const name = feature.properties.NAME_1 || '';
    const prov = matchProv(name);
    if (!prov) return;

    layer.on({
      mouseover: e => {
        layer.setStyle({ fillOpacity: 0.65, weight: 1.5, color: 'rgba(255,255,255,0.45)' });
        if (onHoverCb) onHoverCb(prov, e.originalEvent);
      },
      mouseout: e => {
        provinceGeoLayer.resetStyle(layer);
        if (selectedId === prov.id) layer.setStyle({ fillOpacity: 0.70, color: '#C9A84C', weight: 2 });
        if (onHoverCb) onHoverCb(null, null);
      },
      click: e => {
        if (onClickCb) onClickCb(prov);
      },
    });

    // Bind a lightweight tooltip
    const score = getScore(prov);
    layer.bindTooltip(`<strong>${prov.name}</strong><br>Score: ${score.toFixed(1)}`, {
      className: 'leaflet-np-tooltip',
      direction: 'top',
      offset: [0, -4],
      sticky: true,
    });
  }

  function buildSectorGlyphs() {
    if (glyphLayer) { glyphLayer.remove(); glyphLayer = null; }
    if (!provinceGeoLayer || !NP.SECTOR_GLYPHS) return;

    // sector → tint
    const SECTOR_COLOR = {
      Energy:'#FBBF24', Agriculture:'#34D399', Industry:'#60A5FA',
      Mining:'#FB7185', Tourism:'#F9A8D4', Technology:'#A78BFA', Maritime:'#22D3EE'
    };

    const markers = [];
    provinceGeoLayer.eachLayer(layer => {
      const name = layer.feature && layer.feature.properties && layer.feature.properties.NAME_1;
      const prov = name ? matchProv(name) : null;
      if (!prov || !prov.sector) return;
      const glyphPath = NP.SECTOR_GLYPHS[prov.sector];
      if (!glyphPath) return;
      const c = layer.getBounds().getCenter();
      const col = SECTOR_COLOR[prov.sector] || '#C9A84C';
      // Use 'M' command vs path-data heuristic: complex multi-stroke vs filled
      // Treat all as stroke-and-fill mix; we use stroke for line-style glyphs
      const isStroke = /\sM\d/i.test(glyphPath) || prov.sector === 'Agriculture' || prov.sector === 'Tourism' || prov.sector === 'Technology';
      const svgFill   = isStroke ? 'none' : col;
      const svgStroke = col;
      const html = '<div class="sector-glyph-marker">'
        + '<svg width="22" height="22" viewBox="0 0 24 24" fill="' + svgFill + '" stroke="' + svgStroke + '" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.9">'
        + '<path d="' + glyphPath + '"/></svg></div>';
      const ico = L.divIcon({
        className: 'sector-glyph-icon',
        html: html,
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      });
      markers.push(L.marker([c.lat, c.lng], { icon: ico, interactive:false, keyboard:false }));
    });
    glyphLayer = L.layerGroup(markers).addTo(map);
  }

  function buildKEKMarkers() {
    if (kekLayer) { kekLayer.remove(); kekLayer = null; }
    if (!showKEK || !NP.KEK_DATA) return;

    const TYPE_COLORS = { Manufaktur:'#60A5FA', Pariwisata:'#F9A8D4', Digital:'#2DD4BF', 'Jasa Lainnya':'#6EE7B7' };
    const markers = NP.KEK_DATA.map(kek => {
      const col = TYPE_COLORS[kek.type] || '#C9A84C';
      const isOp = kek.status === 'Operasional';
      const m = L.circleMarker([kek.lat, kek.lon], {
        radius: isOp ? 8 : 5,
        fillColor: col,
        color: 'rgba(0,0,0,0.4)',
        weight: 1.5,
        fillOpacity: isOp ? 0.85 : 0.45,
      });
      m.bindTooltip(`<strong>${kek.name}</strong><br>${kek.type} · ${kek.status}`, {
        className: 'leaflet-np-tooltip',
        direction: 'top',
        offset: [0, -6],
      });
      m.on('click', () => { if (onClickCb) onClickCb({ _kek: kek }); });
      return m;
    });

    kekLayer = L.layerGroup(markers).addTo(map);
  }

  function refresh() {
    if (!provinceGeoLayer) return;
    provinceGeoLayer.setStyle(getStyle);
    if (kekLayer) { kekLayer.remove(); kekLayer = null; }
    buildKEKMarkers();
  }

  function init(containerId, provs, onHover, onClick) {
    onHoverCb = onHover;
    onClickCb = onClick;
    provinces = provs;

    map = L.map(containerId, {
      center: [-2.5, 118.0],
      zoom: 5,
      zoomControl: false,
      attributionControl: true,
    });

    // Base tiles — Dark Matter (no API key)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a> contributors · © <a href="https://carto.com">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 18,
      opacity: 1,
    }).addTo(map);

    // Satellite layer option (ESRI, no key)
    NP._tileLayers = {
      dark: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { subdomains:'abcd', maxZoom:18, attribution:'© OpenStreetMap · © CARTO' }),
      satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom:19, attribution:'Tiles © Esri' }),
      terrain: L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { subdomains:'abcd', maxZoom:18, attribution:'© OpenStreetMap · © CARTO' }),
    };
    NP._currentBase = 'dark';

    // Zoom control (top-right to avoid overlap with our panels)
    L.control.zoom({ position: 'topright' }).addTo(map);

    // Province GeoJSON overlay
    provinceGeoLayer = L.geoJSON(NP.GEO_FALLBACK, {
      style: getStyle,
      onEachFeature: onEachFeature,
    }).addTo(map);

    // Sector industry glyphs (centroid SVG markers)
    buildSectorGlyphs();

    // KEK markers
    buildKEKMarkers();

    // Inject tooltip CSS into the page
    const style = document.createElement('style');
    style.textContent = `.leaflet-np-tooltip { background:#141E2A; border:1px solid rgba(255,255,255,0.12); color:#E8EDF2; font-family:'Inter',sans-serif; font-size:11px; padding:5px 8px; border-radius:4px; box-shadow:0 4px 12px rgba(0,0,0,0.5); white-space:nowrap; } .leaflet-np-tooltip::before { border-top-color:#141E2A !important; }`;
    document.head.appendChild(style);

    // Fit bounds to Indonesia
    setTimeout(() => {
      if (provinceGeoLayer.getBounds().isValid()) {
        map.fitBounds(provinceGeoLayer.getBounds(), { padding: [20, 20] });
      }
    }, 300);
  }

  function setLayer(layer) {
    currentLayer = layer;
    refresh();
  }

  function setKEK(show) {
    showKEK = show;
    if (!show && kekLayer) { kekLayer.remove(); kekLayer = null; }
    else if (show) buildKEKMarkers();
  }

  function setSelected(id) {
    selectedId = id;
    if (provinceGeoLayer) provinceGeoLayer.setStyle(getStyle);
  }

  function rebuild(provs) {
    provinces = provs;
    refresh();
  }

  function flyTo(lat, lon, zoom) {
    map.flyTo([lat, lon], zoom || 7, { duration: 1.2 });
  }

  function setBasemap(type) {
    if (NP._currentBase) NP._tileLayers[NP._currentBase].remove();
    NP._currentBase = type;
    NP._tileLayers[type].addTo(map);
    // Re-add province layer + glyphs + KEK on top
    if (provinceGeoLayer) { provinceGeoLayer.remove(); provinceGeoLayer.addTo(map); }
    if (glyphLayer) { glyphLayer.remove(); glyphLayer.addTo(map); }
    if (kekLayer) { kekLayer.remove(); kekLayer.addTo(map); }
  }

  function getProvCenter(prov) {
    // Use centroid from GeoJSON features
    if (!provinceGeoLayer) return null;
    let found = null;
    provinceGeoLayer.eachLayer(layer => {
      const name = layer.feature && layer.feature.properties && layer.feature.properties.NAME_1;
      if (name && matchProv(name) && matchProv(name).id === prov.id) {
        found = layer.getBounds().getCenter();
      }
    });
    return found;
  }

  return { init, rebuild, setLayer, setKEK, setSelected, flyTo, setBasemap, getProvCenter };
}());
