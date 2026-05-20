'use strict';
window.NP = window.NP || {};

/* ═══════════════════════════════════════════════════════════
   OSS-RBA Business Permit Guide
   Reads categories + activities from NP.BUSINESS_CATEGORIES,
   syncs selection via NP.SharedSelection so navigation to the
   Investment Calculator preserves the user's choices.
   Source: BKPM OSS-RBA · PP No. 5/2021 · UU No. 6/2023
═══════════════════════════════════════════════════════════ */
NP.OSSGuide = (function () {

  /* Per-risk permit steps (4 risk levels). */
  var PERMIT_STEPS = {
    'Rendah': {
      color: '#34D399', bgColor: 'rgba(52,211,153,0.10)',
      label: 'RISIKO RENDAH',
      permits: ['NIB (Nomor Induk Berusaha) — diterbitkan otomatis oleh OSS'],
      notes: 'Perizinan berusaha berlaku efektif setelah NIB terbit. Tidak diperlukan Sertifikat Standar atau Izin tambahan dari K/L/D.',
      basis: 'PP No. 5/2021 Pasal 8'
    },
    'Menengah Rendah': {
      color: '#60A5FA', bgColor: 'rgba(96,165,250,0.10)',
      label: 'RISIKO MENENGAH RENDAH',
      permits: [
        'NIB (Nomor Induk Berusaha)',
        'Sertifikat Standar (SS) — Pernyataan Mandiri pelaku usaha'
      ],
      notes: 'SS diterbitkan otomatis. Pelaku usaha bertanggung jawab atas kebenaran pernyataan mandiri. Pengawasan dilakukan secara periodik oleh K/L/D.',
      basis: 'PP No. 5/2021 Pasal 13'
    },
    'Menengah Tinggi': {
      color: '#FBBF24', bgColor: 'rgba(251,191,36,0.10)',
      label: 'RISIKO MENENGAH TINGGI',
      permits: [
        'NIB (Nomor Induk Berusaha)',
        'Sertifikat Standar (SS) — harus diverifikasi oleh Kementerian/Lembaga/Pemda',
        'Pemenuhan Persyaratan Dasar: KKPR (Kesesuaian Kegiatan Pemanfaatan Ruang)',
        'Persetujuan Lingkungan (AMDAL atau UKL-UPL)',
        'Persetujuan Bangunan Gedung (PBG) + Sertifikat Laik Fungsi (SLF)'
      ],
      notes: 'Kegiatan usaha dapat dimulai setelah SS diterbitkan. Verifikasi pemenuhan standar dilakukan dalam 7–30 hari kerja oleh instansi berwenang.',
      basis: 'PP No. 5/2021 Pasal 15 · PP No. 22/2021 (Lingkungan)'
    },
    'Tinggi': {
      color: '#FB7185', bgColor: 'rgba(251,113,133,0.10)',
      label: 'RISIKO TINGGI',
      permits: [
        'NIB (Nomor Induk Berusaha)',
        'Izin yang harus disetujui oleh Kementerian/Lembaga/Pemda terkait',
        'Sertifikat Standar (SS) — jika dipersyaratkan dalam KBLI',
        'Pemenuhan Persyaratan Dasar: KKPR + Persetujuan Lingkungan (AMDAL) + PBG + SLF',
        'Izin sektoral spesifik (sesuai K/L pembina KBLI)'
      ],
      notes: 'Kegiatan usaha TIDAK BOLEH dimulai sebelum Izin diterbitkan. Waktu pemrosesan bergantung pada kelengkapan dokumen dan kewenangan instansi.',
      basis: 'PP No. 5/2021 Pasal 17 · UU No. 6/2023 (Cipta Kerja)'
    }
  };

  function esc(s) {
    if (s == null) return '';
    return String(s).replace(/[&<>"]/g, function(c) {
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c];
    });
  }

  /* ── render ─────────────────────────────────────────── */
  function render() {
    var el = document.getElementById('oss-body');
    if (!el) return;
    if (!NP.BUSINESS_CATEGORIES || !NP.SharedSelection) {
      el.innerHTML = '<div style="padding:30px;text-align:center;color:var(--tx-muted)">Loading data…</div>';
      return;
    }

    var SECTORS  = NP.BUSINESS_CATEGORIES;
    var SCALES   = NP.BUSINESS_SCALES;
    var ENTITIES = NP.ENTITY_TYPES;
    var sel      = NP.SharedSelection.get();

    var sector   = NP.SharedSelection.getCategory();
    var sIdx     = SECTORS.indexOf(sector);
    var aIdx     = Math.min(sel.activityIdx, sector.activities.length - 1);
    var activity = sector.activities[aIdx];
    var ps       = PERMIT_STEPS[activity.risk];
    var scale    = SCALES[sel.scaleIdx] || SCALES[3];

    /* Timeline bar 0–100 */
    var maxDays = 1200;
    var barPct = Math.min(100, (activity.estimateDays / maxDays) * 100);

    el.innerHTML =
      /* selectors */
      '<div class="oss-selectors">' +
        '<div class="oss-sel-group">' +
          '<label>Business Sector</label>' +
          '<div class="oss-sector-grid">' +
            SECTORS.map(function(s, i) {
              return '<button class="oss-sector-btn' + (i === sIdx ? ' active' : '') +
                '" onclick="NP.OSSGuide.setSector(\'' + s.id + '\')">' +
                s.icon + '<span>' + esc(s.label) + '</span></button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="oss-sel-row">' +
          '<div class="oss-sel-group">' +
            '<label>Business Activity (KBLI)</label>' +
            '<select class="calc-select oss-select" onchange="NP.OSSGuide.setActivity(this.value)">' +
              sector.activities.map(function(a, i) {
                return '<option value="' + i + '"' + (i === aIdx ? ' selected' : '') + '>' +
                  esc(a.name) + ' — KBLI ' + esc(a.kbli) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="oss-sel-group">' +
            '<label>Business Scale (Investment Size)</label>' +
            '<div style="display:flex;gap:4px;flex-wrap:wrap">' +
              SCALES.map(function(sc, i) {
                return '<button class="tab-btn' + (i === sel.scaleIdx ? ' active' : '') +
                  '" onclick="NP.OSSGuide.setScale(' + i + ')" style="font-size:8px">' +
                  esc(sc.abbr) + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="oss-sel-group">' +
            '<label>Entity Type</label>' +
            '<select class="calc-select oss-select" onchange="NP.OSSGuide.setEntity(this.value)">' +
              ENTITIES.map(function(e, i) {
                return '<option value="' + i + '"' + (i === sel.entityIdx ? ' selected' : '') + '>' + esc(e) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* risk badge */
      '<div class="oss-result-card" style="border:1.5px solid ' + ps.color + ';background:' + ps.bgColor + '">' +
        '<div class="oss-result-top">' +
          '<div class="oss-risk-badge" style="background:' + ps.color + '20;border:1px solid ' + ps.color + ';color:' + ps.color + '">' +
            esc(ps.label) +
          '</div>' +
          '<div class="oss-kbli-tag">KBLI ' + esc(activity.kbli) + ' · ' + esc(scale.label) + ' · ' + esc(ENTITIES[sel.entityIdx]) + '</div>' +
        '</div>' +
        '<div class="oss-activity-name">' + sector.icon + ' ' + esc(activity.name) + '</div>' +
        '<div class="oss-authority">📋 Penerbit Perizinan: <strong>' + esc(activity.authority) + '</strong></div>' +
      '</div>' +

      /* CROSS-PANEL BRIDGE — Calculator handoff */
      '<div class="oss-bridge">' +
        '<div class="oss-bridge-msg">Same selection will load in the calculator.</div>' +
        '<button class="oss-bridge-btn" onclick="NP.OSSGuide._toCalculator()">💰 Calculate Investment Returns for this KBLI →</button>' +
        '<button class="oss-bridge-btn pdf-bridge-btn" onclick="NP.PdfExport &amp;&amp; NP.PdfExport.generate()">📥 Download Combined PDF Report (Calculator + Permit)</button>' +
      '</div>' +

      /* permit steps */
      '<div class="oss-steps-section">' +
        '<div class="cmp-section-title">LANGKAH PERIZINAN — ' + esc(activity.risk.toUpperCase()) + '</div>' +
        '<div class="oss-steps">' +
          ps.permits.map(function(permit, i) {
            return '<div class="oss-step">' +
              '<div class="oss-step-num" style="background:' + ps.color + '20;border:1px solid ' + ps.color + ';color:' + ps.color + '">' + (i + 1) + '</div>' +
              '<div class="oss-step-text">' + esc(permit) + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div class="oss-note">' + esc(ps.notes) + '</div>' +
      '</div>' +

      /* timeline estimate */
      '<div class="oss-timeline-section">' +
        '<div class="cmp-section-title">ESTIMASI WAKTU PROSES</div>' +
        '<div class="oss-timeline-bar-wrap">' +
          '<div class="oss-timeline-bar" style="width:' + barPct.toFixed(0) + '%;background:' + ps.color + '"></div>' +
        '</div>' +
        '<div class="oss-timeline-label">' +
          '<strong style="color:' + ps.color + '">' + esc(activity.timeline) + '</strong>' +
          '<span> (estimasi dari submission hingga izin efektif)</span>' +
        '</div>' +
      '</div>' +

      /* checklist */
      '<div class="oss-checklist-section">' +
        '<div class="cmp-section-title">DOKUMEN UTAMA YANG DISIAPKAN</div>' +
        '<div class="oss-checklist">' +
          _getChecklist(activity.risk, sel.entityIdx, sel.scaleIdx).map(function(item) {
            return '<div class="oss-check-item"><span class="oss-check-icon">☐</span>' + esc(item) + '</div>';
          }).join('') +
        '</div>' +
      '</div>' +

      /* legal basis */
      '<div class="oss-legal">' +
        '<div class="cmp-section-title">DASAR HUKUM</div>' +
        '<div class="oss-legal-items">' +
          '<div>📜 ' + esc(ps.basis) + '</div>' +
          '<div>📜 Per-BKPM No. 4/2021 — Pedoman & Tata Cara Pelayanan Perizinan Berusaha</div>' +
          '<div>📜 UU No. 6/2023 — Cipta Kerja (Omnibus Law)</div>' +
          '<div>📜 PP No. 5/2021 — Penyelenggaraan Perizinan Berusaha Berbasis Risiko</div>' +
          '<div>📜 Perpres No. 10/2021 jo. 49/2021 — Bidang Usaha Penanaman Modal</div>' +
        '</div>' +
      '</div>' +

      /* OSS link */
      '<div class="oss-footer">' +
        '<a href="https://oss.go.id" target="_blank" class="oss-cta-btn">🔗 Akses OSS RBA — oss.go.id</a>' +
        '<div class="oss-contact">Hotline: <strong>169</strong> · Email: kontak@oss.go.id · WA Business aktif 1 Oktober 2021</div>' +
      '</div>';
  }

  function _getChecklist(risk, entityIdx, scaleIdx) {
    var common = [
      'NIK e-KTP / Paspor (untuk perseorangan WNA)',
      'NPWP Perorangan atau Badan Usaha',
      'Akta Pendirian & Nomor Pengesahan AHU (untuk badan usaha)'
    ];
    var riskDocs = {
      'Rendah': [],
      'Menengah Rendah': ['Pernyataan Mandiri memenuhi standar kegiatan usaha'],
      'Menengah Tinggi': [
        'Surat pernyataan memenuhi standar usaha',
        'KKPR (Kesesuaian Kegiatan Pemanfaatan Ruang)',
        'Persetujuan Lingkungan (UKL-UPL)',
        'Persetujuan Bangunan Gedung (PBG)'
      ],
      'Tinggi': [
        'KKPR (Kesesuaian Kegiatan Pemanfaatan Ruang)',
        'AMDAL atau RKL-RPL (Lingkungan Hidup) + Persetujuan Lingkungan',
        'Persetujuan Bangunan Gedung (PBG) + SLF',
        'Feasibility Study (Studi Kelayakan)',
        'Izin Lokasi / HGU / HGB (ATR/BPN)',
        'Dokumen sektoral spesifik sesuai K/L pembina KBLI'
      ]
    };
    var pmaExtra = entityIdx === 4 ? [
      'Surat Pernyataan RUPS (Rapat Umum Pemegang Saham)',
      'Struktur kepemilikan saham asing (sesuai Perpres BUPM)',
      'Apostille atau Legalisir dokumen asing'
    ] : [];
    var largeExtra = scaleIdx >= 2 ? [
      'Rencana Ketenagakerjaan + BPJS Ketenagakerjaan & Kesehatan',
      'Laporan Kewajiban Divestasi (jika PMA)'
    ] : [];
    return common.concat(riskDocs[risk] || [], pmaExtra, largeExtra);
  }

  /* ── show / hide ──────────────────────────────────────── */
  function show() {
    var panel = document.getElementById('oss-panel');
    if (panel) panel.classList.add('open');
    render();
  }

  function hide() {
    var panel = document.getElementById('oss-panel');
    if (panel) panel.classList.remove('open');
  }

  function toggle() {
    var panel = document.getElementById('oss-panel');
    if (panel) { if (panel.classList.contains('open')) hide(); else show(); }
  }

  function setSector(id) {
    NP.SharedSelection.set({ categoryId: id, activityIdx: 0 });
    render();
  }

  function setActivity(i) {
    NP.SharedSelection.set({ activityIdx: parseInt(i) });
    render();
  }

  function setScale(i) {
    NP.SharedSelection.set({ scaleIdx: parseInt(i) });
    render();
  }

  function setEntity(i) {
    NP.SharedSelection.set({ entityIdx: parseInt(i) });
    render();
  }

  /* ── Cross-panel handoff to Calculator ────────────────── */
  function _toCalculator() {
    if (!NP.Calculator) return;
    hide();
    // Calculator will pull current selection from NP.SharedSelection on show()
    NP.Calculator.show();
  }

  /* Re-render automatically if the selection is changed elsewhere */
  if (NP.SharedSelection && NP.SharedSelection.onChange) {
    NP.SharedSelection.onChange(function() {
      var panel = document.getElementById('oss-panel');
      if (panel && panel.classList.contains('open')) render();
    });
  }

  return {
    show: show, hide: hide, toggle: toggle, render: render,
    setSector: setSector, setActivity: setActivity,
    setScale: setScale, setEntity: setEntity,
    _toCalculator: _toCalculator
  };
}());
