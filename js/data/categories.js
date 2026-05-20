'use strict';
window.NP = window.NP || {};

/* ═══════════════════════════════════════════════════════════════════
   BUSINESS CATEGORIES — UNIFIED DATA
   Single source of truth for both the Investment Calculator AND
   the OSS-RBA Permit Guide. Each activity carries:
     · permit fields  → kbli, risk, authority, timeline, estimateDays
     · calculator fields → workerDensity, construction, equipment,
                           wageMult, utilityPct, facilityRange,
                           landRange, minWorkers, bestFit, note
   Sources (calc economics): KADIN Industry Benchmark 2024,
   World Bank Doing Business, PLN tariffs 2024, KJPP 2024.
   Sources (permit fields): PP No. 5/2021, UU No. 6/2023 (Cipta Kerja),
   BKPM OSS-RBA Petunjuk Teknis.
═══════════════════════════════════════════════════════════════════ */

NP.BUSINESS_CATEGORIES = [
  /* ────────────────────────────────────────────────────────── HEALTHCARE */
  {
    id: 'healthcare', icon: '🏥', label: 'Healthcare & Medical',
    activities: [
      { name: 'Rumah Sakit Umum (General Hospital)', kbli: '86101',
        risk: 'Tinggi', authority: 'Kemenkes + DPMPTSP Provinsi',
        timeline: '12–24 bulan', estimateDays: 540,
        workerDensity: 80, construction: 8000000, equipment: 12000000,
        wageMult: 1.7, utilityPct: 0.22,
        facilityRange: '15K–60K sqm', landRange: '2–10 Ha', minWorkers: 200,
        bestFit: 'DKI Jakarta, Jawa Barat, Bali',
        note: 'BPJS + accreditation KARS/JCI. 24/7 power & water mandatory.' },
      { name: 'Rumah Sakit Khusus (Specialist Hospital)', kbli: '86102',
        risk: 'Tinggi', authority: 'Kemenkes + DPMPTSP Provinsi',
        timeline: '12–18 bulan', estimateDays: 450,
        workerDensity: 70, construction: 8500000, equipment: 15000000,
        wageMult: 1.75, utilityPct: 0.24,
        facilityRange: '10K–40K sqm', landRange: '1–5 Ha', minWorkers: 120,
        bestFit: 'DKI Jakarta, Surabaya, Medan',
        note: 'Heart/cancer/eye centers. High-spec MRI/CT imaging suites.' },
      { name: 'Klinik Utama (Advanced Clinic)', kbli: '86103',
        risk: 'Menengah Tinggi', authority: 'DPMPTSP Kabupaten/Kota',
        timeline: '6–12 bulan', estimateDays: 270,
        workerDensity: 50, construction: 6500000, equipment: 8000000,
        wageMult: 1.5, utilityPct: 0.18,
        facilityRange: '1K–5K sqm', landRange: '500–2,000 sqm', minWorkers: 30,
        bestFit: 'Jawa, Bali, KEK Sanur',
        note: 'Out-patient + day-surgery. Lower OPEX than full hospital.' },
      { name: 'Klinik Pratama (Primary Clinic)', kbli: '86104',
        risk: 'Menengah Rendah', authority: 'DPMPTSP Kabupaten/Kota',
        timeline: '3–6 bulan', estimateDays: 120,
        workerDensity: 40, construction: 5000000, equipment: 3500000,
        wageMult: 1.3, utilityPct: 0.15,
        facilityRange: '200–1K sqm', landRange: '<500 sqm', minWorkers: 8,
        bestFit: 'All provinces (BPJS-priority kabupaten)',
        note: 'BPJS partnership critical. Walk-in primary care.' },
      { name: 'Apotik / Farmasi (Pharmacy)', kbli: '47731',
        risk: 'Menengah Tinggi', authority: 'Dinkes + BPOM',
        timeline: '4–8 bulan', estimateDays: 180,
        workerDensity: 25, construction: 4000000, equipment: 2500000,
        wageMult: 1.15, utilityPct: 0.12,
        facilityRange: '50–300 sqm', landRange: '<200 sqm', minWorkers: 4,
        bestFit: 'Urban Java, Bali, Sumatra capitals',
        note: 'Pharmacist on-duty. Cold-chain storage for vaccines/insulin.' },
      { name: 'Medical Tourism & Wellness Center', kbli: '86903',
        risk: 'Menengah Tinggi', authority: 'Kemenkes + Kemenpar + DPMPTSP',
        timeline: '8–14 bulan', estimateDays: 360,
        workerDensity: 60, construction: 7000000, equipment: 10000000,
        wageMult: 1.6, utilityPct: 0.20,
        facilityRange: '5K–20K sqm', landRange: '1–4 Ha', minWorkers: 60,
        bestFit: 'Bali, Yogyakarta, Batam (KEK Health)',
        note: 'English/Mandarin staff. Tourism-grade hospitality blend.' },
    ]
  },
  /* ────────────────────────────────────────────────────────── HOSPITALITY */
  {
    id: 'hospitality', icon: '🏨', label: 'Hospitality & Tourism',
    activities: [
      { name: 'Hotel Bintang 1–3 (3-Star Hotel)', kbli: '55110',
        risk: 'Menengah Tinggi', authority: 'DPMPTSP Kab/Kota + Kemenpar',
        timeline: '6–12 bulan', estimateDays: 270,
        workerDensity: 75, construction: 5000000, equipment: 4000000,
        wageMult: 1.15, utilityPct: 0.18,
        facilityRange: '3K–15K sqm', landRange: '0.3–2 Ha', minWorkers: 40,
        bestFit: 'Sumatera capitals, Sulawesi, secondary Jawa cities',
        note: 'Mid-market. 80–200 rooms typical. OTA distribution critical.' },
      { name: 'Hotel Bintang 4–5 / Luxury Resort', kbli: '55111',
        risk: 'Menengah Tinggi', authority: 'DPMPTSP Provinsi + Kemenpar',
        timeline: '9–18 bulan', estimateDays: 405,
        workerDensity: 110, construction: 9000000, equipment: 8000000,
        wageMult: 1.40, utilityPct: 0.22,
        facilityRange: '10K–50K sqm', landRange: '1–10 Ha', minWorkers: 150,
        bestFit: 'Bali, Lombok, Labuan Bajo, Bintan',
        note: 'International brand mgmt agreement common. F&B 30%+ revenue.' },
      { name: 'Villa / Boutique Resort', kbli: '55192',
        risk: 'Menengah Rendah', authority: 'DPMPTSP Kab/Kota',
        timeline: '4–8 bulan', estimateDays: 180,
        workerDensity: 130, construction: 5500000, equipment: 3500000,
        wageMult: 1.2, utilityPct: 0.16,
        facilityRange: '1K–8K sqm', landRange: '0.2–3 Ha', minWorkers: 12,
        bestFit: 'Bali, NTB, Yogyakarta, Sumba',
        note: 'High RevPAR. Owner-operator or boutique chain. Pinisi-Boutique style.' },
      { name: 'Restoran & Rumah Makan', kbli: '56101',
        risk: 'Menengah Rendah', authority: 'DPMPTSP Kab/Kota + Dinkes',
        timeline: '2–4 bulan', estimateDays: 90,
        workerDensity: 30, construction: 4000000, equipment: 3000000,
        wageMult: 1.2, utilityPct: 0.18,
        facilityRange: '100–800 sqm', landRange: '<500 sqm', minWorkers: 10,
        bestFit: 'All urban Indonesia',
        note: 'BPJPH Halal cert advised. Hygiene rating compulsory.' },
      { name: 'Penyediaan Makanan & Katering', kbli: '56210',
        risk: 'Menengah Rendah', authority: 'DPMPTSP Kab/Kota',
        timeline: '1–3 bulan', estimateDays: 60,
        workerDensity: 25, construction: 3500000, equipment: 2200000,
        wageMult: 1.1, utilityPct: 0.15,
        facilityRange: '200–1K sqm', landRange: '<500 sqm', minWorkers: 8,
        bestFit: 'Industrial estates, urban catchments',
        note: 'B2B canteen contracts. HACCP compliance.' },
      { name: 'Theme Park & Atraksi Wisata', kbli: '93210',
        risk: 'Menengah Tinggi', authority: 'DPMPTSP + Kemenpar',
        timeline: '6–12 bulan', estimateDays: 270,
        workerDensity: 150, construction: 6000000, equipment: 12000000,
        wageMult: 1.25, utilityPct: 0.25,
        facilityRange: '20K–200K sqm', landRange: '5–50 Ha', minWorkers: 250,
        bestFit: 'Jabodetabek, Bali, Batam, Lombok',
        note: 'Ride safety SNI. Seasonal staffing. 70% revenue ticket-driven.' },
    ]
  },
  /* ────────────────────────────────────────────────── MANUFACTURING */
  {
    id: 'manufacturing', icon: '🏭', label: 'Manufacturing & Industry',
    activities: [
      { name: 'Industri Makanan & Minuman (F&B)', kbli: '10799',
        risk: 'Menengah Tinggi', authority: 'Kemenperin + BPOM + DPMPTSP',
        timeline: '6–12 bulan', estimateDays: 270,
        workerDensity: 20, construction: 4000000, equipment: 3000000,
        wageMult: 1.15, utilityPct: 0.18,
        facilityRange: '5K–25K sqm', landRange: '1–10 Ha', minWorkers: 100,
        bestFit: 'Jawa Timur, Jawa Barat, Lampung',
        note: 'BPOM/Halal cert. Cold chain. Near agri supply.' },
      { name: 'Industri Tekstil & Garmen', kbli: '14130',
        risk: 'Menengah Rendah', authority: 'Kemenperin + DPMPTSP',
        timeline: '3–6 bulan', estimateDays: 120,
        workerDensity: 15, construction: 3500000, equipment: 2000000,
        wageMult: 1.1, utilityPct: 0.15,
        facilityRange: '15K–50K sqm', landRange: '2–20 Ha', minWorkers: 200,
        bestFit: 'Jawa Tengah, Jawa Timur',
        note: 'Bonded Zone KITE-IKM eligible. Water supply critical.' },
      { name: 'Industri Elektronik & Perakitan', kbli: '26519',
        risk: 'Menengah Tinggi', authority: 'Kemenperin + DPMPTSP',
        timeline: '6–12 bulan', estimateDays: 270,
        workerDensity: 12, construction: 4000000, equipment: 5000000,
        wageMult: 1.2, utilityPct: 0.20,
        facilityRange: '10K–30K sqm', landRange: '2–15 Ha', minWorkers: 300,
        bestFit: 'Kepulauan Riau, Jawa Barat',
        note: 'ESD flooring. 24/7 power. Near seaport mandatory.' },
      { name: 'Peleburan Nikel / Mineral Smelter', kbli: '24202',
        risk: 'Tinggi', authority: 'ESDM + Kemenperin + DPMPTSP Provinsi',
        timeline: '18–36 bulan', estimateDays: 810,
        workerDensity: 50, construction: 7500000, equipment: 25000000,
        wageMult: 1.40, utilityPct: 0.70,
        facilityRange: '30K–150K sqm', landRange: '20–100 Ha', minWorkers: 400,
        bestFit: 'Sulawesi Tengah, Maluku Utara, NTB',
        note: 'RKEF or HPAL. 150–300 MW power block dedicated.' },
      { name: 'Industri Kimia & Petrokimia', kbli: '20119',
        risk: 'Tinggi', authority: 'Kemenperin + KLHK + DPMPTSP',
        timeline: '18–30 bulan', estimateDays: 720,
        workerDensity: 60, construction: 8000000, equipment: 35000000,
        wageMult: 1.45, utilityPct: 0.65,
        facilityRange: '100K–500K sqm', landRange: '50–300 Ha', minWorkers: 300,
        bestFit: 'Riau, Banten, Sumatera Selatan',
        note: 'Gas feedstock proximity. HAZMAT zoning + dedicated jetty.' },
      { name: 'Manufaktur Kendaraan / Otomotif & EV', kbli: '29100',
        risk: 'Menengah Tinggi', authority: 'Kemenperin + DPMPTSP',
        timeline: '9–18 bulan', estimateDays: 405,
        workerDensity: 35, construction: 6000000, equipment: 18000000,
        wageMult: 1.3, utilityPct: 0.40,
        facilityRange: '50K–200K sqm', landRange: '20–80 Ha', minWorkers: 800,
        bestFit: 'Jawa Barat, Jawa Timur',
        note: 'JIT supply chain. Tier-1/2 ecosystem needed. EV battery subsidy.' },
    ]
  },
  /* ────────────────────────────────────────────────── MINING & ENERGY */
  {
    id: 'mining', icon: '⛏', label: 'Mining & Energy',
    activities: [
      { name: 'Penambangan Nikel / Mineral Mining', kbli: '07299',
        risk: 'Tinggi', authority: 'ESDM Pusat + DPMPTSP Provinsi',
        timeline: '24–48 bulan', estimateDays: 1080,
        workerDensity: 300, construction: 2500000, equipment: 15000000,
        wageMult: 1.5, utilityPct: 0.40,
        facilityRange: '500K–3M sqm', landRange: '500–5,000 Ha', minWorkers: 800,
        bestFit: 'Sulawesi Tengah, Maluku Utara, NTB, Papua Tengah',
        note: 'IUP holder + RKAB approval. Hilirisasi mandatory for export.' },
      { name: 'Penambangan Batu Bara', kbli: '05100',
        risk: 'Tinggi', authority: 'ESDM Pusat',
        timeline: '24–36 bulan', estimateDays: 900,
        workerDensity: 350, construction: 2000000, equipment: 12000000,
        wageMult: 1.4, utilityPct: 0.35,
        facilityRange: '1M–5M sqm', landRange: '1K–10K Ha', minWorkers: 600,
        bestFit: 'Kalimantan Timur, Kalimantan Selatan, Sumatera Selatan',
        note: 'IUPK / PKP2B. DMO obligation. Coal price ceiling rules.' },
      { name: 'PLTS — Solar Power Plant', kbli: '35119',
        risk: 'Tinggi', authority: 'ESDM + PLN + DPMPTSP',
        timeline: '12–24 bulan', estimateDays: 540,
        workerDensity: 250, construction: 3000000, equipment: 8000000,
        wageMult: 1.3, utilityPct: 0.30,
        facilityRange: '100K–2M sqm', landRange: '20–500 Ha', minWorkers: 80,
        bestFit: 'NTT, NTB, Sulawesi Selatan, Bali',
        note: 'PPA with PLN. >5 sun-hours/day in dry season. Land lease 25yr.' },
      { name: 'PLTP — Geothermal Power Plant', kbli: '35112',
        risk: 'Tinggi', authority: 'ESDM Pusat + DPMPTSP Provinsi',
        timeline: '24–48 bulan', estimateDays: 1080,
        workerDensity: 200, construction: 5000000, equipment: 15000000,
        wageMult: 1.4, utilityPct: 0.35,
        facilityRange: '50K–300K sqm', landRange: '5–50 Ha', minWorkers: 150,
        bestFit: 'Jawa Barat, Sumatera Utara, NTT, Sulawesi Utara',
        note: 'WKP tender. Deep-well drilling. Long lead-time exploration phase.' },
      { name: 'LNG Terminal & Regasifikasi', kbli: '49220',
        risk: 'Tinggi', authority: 'ESDM + Kemenhub + DPMPTSP',
        timeline: '24–42 bulan', estimateDays: 990,
        workerDensity: 300, construction: 8000000, equipment: 25000000,
        wageMult: 1.5, utilityPct: 0.50,
        facilityRange: '50K–200K sqm', landRange: '10–80 Ha', minWorkers: 120,
        bestFit: 'Banten, Lampung, Kalimantan Timur, Papua Barat',
        note: 'Deep-water jetty. ISPS-coded. SKK Migas coordination.' },
      { name: 'Distribusi Gas Bumi', kbli: '35212',
        risk: 'Tinggi', authority: 'ESDM + PGN + DPMPTSP',
        timeline: '18–30 bulan', estimateDays: 720,
        workerDensity: 150, construction: 4000000, equipment: 10000000,
        wageMult: 1.3, utilityPct: 0.30,
        facilityRange: '10K–50K sqm', landRange: '2–20 Ha', minWorkers: 80,
        bestFit: 'Java industrial corridors, Sumatera Selatan',
        note: 'BPH Migas license. Right-of-way negotiations are bottleneck.' },
    ]
  },
  /* ────────────────────────────────────────────────────── AGRIBUSINESS */
  {
    id: 'agribusiness', icon: '🌾', label: 'Agribusiness & Food',
    activities: [
      { name: 'Perkebunan Kelapa Sawit', kbli: '01262',
        risk: 'Tinggi', authority: 'Kementan + KLHK + ATR/BPN + DPMPTSP',
        timeline: '18–36 bulan', estimateDays: 810,
        workerDensity: 2000, construction: 1500000, equipment: 800000,
        wageMult: 1.05, utilityPct: 0.12,
        facilityRange: '5M–50M sqm', landRange: '5K–50K Ha', minWorkers: 800,
        bestFit: 'Riau, Sumatera Utara, Kalimantan Tengah, Kalimantan Barat',
        note: 'HGU tenure 35yr. ISPO + RSPO certification. Replanting cycle 25y.' },
      { name: 'Pengolahan Kelapa Sawit (CPO Mill)', kbli: '10431',
        risk: 'Menengah Tinggi', authority: 'Kementan + Kemenperin + DPMPTSP',
        timeline: '9–18 bulan', estimateDays: 405,
        workerDensity: 40, construction: 4000000, equipment: 8000000,
        wageMult: 1.2, utilityPct: 0.25,
        facilityRange: '20K–80K sqm', landRange: '5–30 Ha', minWorkers: 150,
        bestFit: 'Riau, Kalimantan, Sumatera Utara',
        note: 'FFB sourcing 60km radius. POME pond. Biogas off-take potential.' },
      { name: 'Perikanan Budidaya (Aquaculture)', kbli: '03210',
        risk: 'Menengah Rendah', authority: 'KKP + DPMPTSP Kab/Kota',
        timeline: '3–6 bulan', estimateDays: 120,
        workerDensity: 300, construction: 2000000, equipment: 3000000,
        wageMult: 1.1, utilityPct: 0.18,
        facilityRange: '50K–500K sqm', landRange: '10–200 Ha', minWorkers: 30,
        bestFit: 'Sulawesi Selatan, Maluku, Lampung, NTB',
        note: 'Shrimp/lobster. CBIB certification. Water quality intake.' },
      { name: 'Industri Pengolahan Ikan (Fish Processing)', kbli: '10202',
        risk: 'Menengah Tinggi', authority: 'KKP + BPOM + DPMPTSP',
        timeline: '6–12 bulan', estimateDays: 270,
        workerDensity: 25, construction: 4000000, equipment: 4500000,
        wageMult: 1.15, utilityPct: 0.22,
        facilityRange: '5K–20K sqm', landRange: '1–8 Ha', minWorkers: 120,
        bestFit: 'Maluku, Sulawesi Utara, Bitung KEK, Jawa Timur',
        note: 'HACCP + EU/FDA approval-numbers. Cold storage essential.' },
      { name: 'Food Estate & Pertanian Skala Besar', kbli: '01199',
        risk: 'Tinggi', authority: 'Kementan + ATR/BPN + KLHK + DPMPTSP',
        timeline: '18–30 bulan', estimateDays: 720,
        workerDensity: 1500, construction: 1200000, equipment: 1500000,
        wageMult: 1.00, utilityPct: 0.10,
        facilityRange: '1M–10M sqm', landRange: '1K–30K Ha', minWorkers: 200,
        bestFit: 'Kalimantan Tengah, Papua Selatan, Sumatera Selatan',
        note: 'Multi-stakeholder. Mechanization. Off-take agreements critical.' },
      { name: 'Industri Halal & Sertifikasi Halal', kbli: '10797',
        risk: 'Menengah Tinggi', authority: 'BPJPH + BPOM + Kemenperin + DPMPTSP',
        timeline: '6–12 bulan', estimateDays: 270,
        workerDensity: 22, construction: 4200000, equipment: 3200000,
        wageMult: 1.15, utilityPct: 0.18,
        facilityRange: '5K–20K sqm', landRange: '1–8 Ha', minWorkers: 80,
        bestFit: 'Jawa Timur, Jawa Tengah, Sumatera Utara',
        note: 'BPJPH cert mandatory by 2026. Halal value-chain segregation.' },
    ]
  },
  /* ───────────────────────────────────────────────────────── TECHNOLOGY */
  {
    id: 'technology', icon: '💻', label: 'Technology & Digital',
    activities: [
      { name: 'Data Center (Pusat Data)', kbli: '63111',
        risk: 'Menengah Tinggi', authority: 'Kominfo + DPMPTSP + PLN',
        timeline: '9–18 bulan', estimateDays: 405,
        workerDensity: 40, construction: 6000000, equipment: 18000000,
        wageMult: 1.5, utilityPct: 0.40,
        facilityRange: '3K–30K sqm', landRange: '0.5–10 Ha', minWorkers: 35,
        bestFit: 'DKI Jakarta, Jawa Barat, Batam, Bali',
        note: 'Uptime Tier III+. Carrier-neutral. ≥10 MW power. PDP/PSE TKDN.' },
      { name: 'Software Development & Startup', kbli: '62010',
        risk: 'Rendah', authority: 'OSS (NIB only)',
        timeline: '1 hari', estimateDays: 1,
        workerDensity: 12, construction: 4000000, equipment: 4000000,
        wageMult: 1.8, utilityPct: 0.12,
        facilityRange: '200–3K sqm', landRange: '<500 sqm', minWorkers: 15,
        bestFit: 'DKI Jakarta, DI Yogyakarta, Bandung, Bali',
        note: 'NIB-only. Tax holiday 5–20y for super-deduction R&D.' },
      { name: 'Platform Digital & E-Commerce', kbli: '47911',
        risk: 'Menengah Rendah', authority: 'Kominfo + DPMPTSP',
        timeline: '1–3 bulan', estimateDays: 60,
        workerDensity: 14, construction: 4000000, equipment: 3500000,
        wageMult: 1.6, utilityPct: 0.12,
        facilityRange: '300–5K sqm', landRange: '<1,000 sqm', minWorkers: 25,
        bestFit: 'DKI Jakarta, Bandung, Surabaya',
        note: 'PSE registration. Consumer-protection law. PMSE tax 11%.' },
      { name: 'BPO / Call Center', kbli: '82200',
        risk: 'Menengah Rendah', authority: 'Kominfo + Kemenaker + DPMPTSP',
        timeline: '2–4 bulan', estimateDays: 90,
        workerDensity: 10, construction: 3500000, equipment: 3000000,
        wageMult: 1.2, utilityPct: 0.15,
        facilityRange: '1K–10K sqm', landRange: '<5,000 sqm', minWorkers: 200,
        bestFit: 'DKI Jakarta, Yogyakarta, Semarang, Bandung',
        note: 'English-proficient. 24/7 shift mgmt. Multi-redundant ISP.' },
      { name: 'Fintech & Pembayaran Digital', kbli: '64999',
        risk: 'Tinggi', authority: 'OJK + Bank Indonesia + Kominfo',
        timeline: '12–24 bulan', estimateDays: 540,
        workerDensity: 13, construction: 5000000, equipment: 4500000,
        wageMult: 1.9, utilityPct: 0.14,
        facilityRange: '500–5K sqm', landRange: '<1,000 sqm', minWorkers: 30,
        bestFit: 'DKI Jakarta, Surabaya',
        note: 'OJK sandbox → POJK license. Min. paid-up capital Rp 25B+.' },
      { name: 'Telekomunikasi & ISP', kbli: '61100',
        risk: 'Tinggi', authority: 'Kominfo + SDPPI',
        timeline: '12–24 bulan', estimateDays: 540,
        workerDensity: 50, construction: 5000000, equipment: 12000000,
        wageMult: 1.4, utilityPct: 0.25,
        facilityRange: '5K–30K sqm', landRange: '1–10 Ha', minWorkers: 80,
        bestFit: 'National rollout (USO support outer islands)',
        note: 'Spectrum auction (5G). USO obligation. Right-of-way negotiations.' },
    ]
  },
  /* ───────────────────────────────────────────────────────── LOGISTICS */
  {
    id: 'logistics', icon: '⚓', label: 'Logistics & Port',
    activities: [
      { name: 'Pelabuhan & Terminal Peti Kemas', kbli: '52221',
        risk: 'Tinggi', authority: 'Kemenhub + DPMPTSP Provinsi',
        timeline: '18–36 bulan', estimateDays: 810,
        workerDensity: 250, construction: 5000000, equipment: 8000000,
        wageMult: 1.2, utilityPct: 0.25,
        facilityRange: '100K–500K sqm', landRange: '20–200 Ha', minWorkers: 150,
        bestFit: 'Jawa Timur, Kepulauan Riau, Sulawesi Utara (Bitung)',
        note: 'STS / RTG cranes. Concession agreement w/ Pelindo. ISPS Code.' },
      { name: 'Gudang & Pergudangan (Warehouse)', kbli: '52101',
        risk: 'Menengah Rendah', authority: 'DPMPTSP Kab/Kota',
        timeline: '2–4 bulan', estimateDays: 90,
        workerDensity: 200, construction: 3000000, equipment: 1500000,
        wageMult: 1.1, utilityPct: 0.12,
        facilityRange: '5K–50K sqm', landRange: '1–10 Ha', minWorkers: 25,
        bestFit: 'Jabodetabek, Surabaya outskirts, Karawang',
        note: 'Class A spec. Truck dock 1 per 1,200 sqm. Tilt-up panel.' },
      { name: 'Angkutan Barang & Jasa Ekspedisi', kbli: '49410',
        risk: 'Menengah Rendah', authority: 'Kemenhub + DPMPTSP',
        timeline: '2–5 bulan', estimateDays: 90,
        workerDensity: 60, construction: 3000000, equipment: 2000000,
        wageMult: 1.15, utilityPct: 0.15,
        facilityRange: '1K–8K sqm', landRange: '0.3–4 Ha', minWorkers: 40,
        bestFit: 'All major corridors',
        note: 'Fleet ownership + GPS tracking. Driver-fatigue rules.' },
      { name: 'Cold Chain & Rantai Dingin', kbli: '52102',
        risk: 'Menengah Tinggi', authority: 'BPOM + DPMPTSP',
        timeline: '4–8 bulan', estimateDays: 180,
        workerDensity: 120, construction: 4000000, equipment: 6000000,
        wageMult: 1.2, utilityPct: 0.35,
        facilityRange: '2K–20K sqm', landRange: '0.5–5 Ha', minWorkers: 30,
        bestFit: 'Major fishing ports, Java industrial belts',
        note: 'Multi-temp zones (-25/-18/0/+5°C). Backup gensets mandatory.' },
      { name: 'Kawasan Industri (Industrial Estate)', kbli: '68200',
        risk: 'Tinggi', authority: 'Kemenperin + ATR/BPN + DPMPTSP',
        timeline: '24–48 bulan', estimateDays: 1080,
        workerDensity: 1000, construction: 2000000, equipment: 3000000,
        wageMult: 1.2, utilityPct: 0.15,
        facilityRange: '500K–10M sqm', landRange: '50–1,000 Ha', minWorkers: 60,
        bestFit: 'Jawa Barat, Banten, Karawang, Bekasi',
        note: 'IPL master plan. Estate operator + utility company. Min 50ha.' },
      { name: 'Free Trade Zone / KEK Logistik', kbli: '52290',
        risk: 'Tinggi', authority: 'DKEK / BKPM + Kemenperin',
        timeline: '12–24 bulan', estimateDays: 540,
        workerDensity: 400, construction: 4000000, equipment: 5000000,
        wageMult: 1.2, utilityPct: 0.18,
        facilityRange: '100K–1M sqm', landRange: '20–500 Ha', minWorkers: 80,
        bestFit: 'Batam, Bintan, Karimun, KEK Galang Batang',
        note: 'Tax holiday up to 25y. Bonded inventory. Customs duty exemption.' },
    ]
  },
  /* ─────────────────────────────────────────────── REAL ESTATE & CONSTRUCTION */
  {
    id: 'real_estate', icon: '🏗', label: 'Real Estate & Construction',
    activities: [
      { name: 'Developer Perumahan (Residential)', kbli: '41011',
        risk: 'Menengah Tinggi', authority: 'ATR/BPN + DPMPTSP Kab/Kota',
        timeline: '6–18 bulan', estimateDays: 360,
        workerDensity: 100, construction: 5000000, equipment: 2500000,
        wageMult: 1.2, utilityPct: 0.12,
        facilityRange: '20K–500K sqm', landRange: '2–50 Ha', minWorkers: 30,
        bestFit: 'Jabodetabek peripheries, Surabaya, Bandung',
        note: 'KKPR + IMB/PBG. FLPP financing for landed-house segment.' },
      { name: 'Gedung Komersial & Perkantoran', kbli: '41012',
        risk: 'Menengah Tinggi', authority: 'DPMPTSP + ATR/BPN + PUPR',
        timeline: '9–18 bulan', estimateDays: 405,
        workerDensity: 80, construction: 6000000, equipment: 4000000,
        wageMult: 1.3, utilityPct: 0.15,
        facilityRange: '10K–100K sqm', landRange: '0.3–5 Ha', minWorkers: 40,
        bestFit: 'DKI Jakarta CBD, BSD, Surabaya Tunjungan',
        note: 'Green Mark / LEED Gold target. Strata or rental model.' },
      { name: 'Kawasan Pariwisata (Tourism Estate)', kbli: '93210',
        risk: 'Menengah Tinggi', authority: 'DPMPTSP + Kemenpar + ATR/BPN',
        timeline: '12–24 bulan', estimateDays: 540,
        workerDensity: 150, construction: 6000000, equipment: 8000000,
        wageMult: 1.25, utilityPct: 0.18,
        facilityRange: '50K–2M sqm', landRange: '10–500 Ha', minWorkers: 100,
        bestFit: 'KEK Mandalika, Likupang, Tanjung Lesung, Morotai',
        note: 'KSPN designation. Master plan w/ Kemenpar. Mix of villas + hotel.' },
      { name: 'Jasa Konstruksi Asing (BUJKA)', kbli: '41030',
        risk: 'Tinggi', authority: 'PUPR + BKPM + DPMPTSP',
        timeline: '6–12 bulan', estimateDays: 270,
        workerDensity: 50, construction: 4000000, equipment: 6000000,
        wageMult: 1.35, utilityPct: 0.12,
        facilityRange: '1K–10K sqm', landRange: '<5,000 sqm', minWorkers: 25,
        bestFit: 'Major IKN/strategic infra contracts',
        note: 'Min. equity USD 5M. JV with local BUJKN. SBU + SKK Konstruksi.' },
    ]
  }
];

/* ── Helpful constants — shared between modules ─────────────── */
NP.BUSINESS_SCALES = [
  { label: 'Usaha Mikro',    desc: '< Rp 1 Miliar',              abbr: 'Mikro'    },
  { label: 'Usaha Kecil',    desc: 'Rp 1–5 Miliar',              abbr: 'Kecil'    },
  { label: 'Usaha Menengah', desc: 'Rp 5–10 Miliar',             abbr: 'Menengah' },
  { label: 'Usaha Besar',    desc: '> Rp 10 Miliar (PMA/PMDN)',  abbr: 'Besar'    }
];

NP.ENTITY_TYPES = [
  'PT (Perseroan Terbatas)',
  'CV (Persekutuan Komanditer)',
  'Koperasi',
  'PT Perorangan',
  'PMA (Foreign Investment)',
  'Yayasan / NGO'
];

/* ── Shared selection (cross-panel sync) ─────────────────────
   Both Calculator and OSS Permit Guide read/write here so that
   when a user switches between panels the chosen category +
   activity remain in lock-step.
─────────────────────────────────────────────────────────────── */
NP.SharedSelection = (function() {
  var state = { categoryId: 'healthcare', activityIdx: 0,
                scaleIdx: 3, entityIdx: 0 };
  var listeners = [];
  return {
    get: function() { return Object.assign({}, state); },
    getCategory: function() {
      return NP.BUSINESS_CATEGORIES.find(function(c) { return c.id === state.categoryId; })
          || NP.BUSINESS_CATEGORIES[0];
    },
    getActivity: function() {
      var c = this.getCategory();
      return c.activities[Math.min(state.activityIdx, c.activities.length - 1)] || c.activities[0];
    },
    /* Set categoryId + activityIdx. Either can be undefined. */
    set: function(patch) {
      var changed = false;
      ['categoryId','activityIdx','scaleIdx','entityIdx'].forEach(function(k) {
        if (patch[k] !== undefined && state[k] !== patch[k]) {
          state[k] = patch[k]; changed = true;
        }
      });
      // Clamp activityIdx into the category's range
      var c = NP.BUSINESS_CATEGORIES.find(function(x) { return x.id === state.categoryId; });
      if (c && state.activityIdx >= c.activities.length) {
        state.activityIdx = 0; changed = true;
      }
      if (changed) listeners.forEach(function(fn) { try { fn(state); } catch(e) {} });
    },
    onChange: function(fn) { listeners.push(fn); },
    /* Return the index inside the flat NP.BENCHMARKS array */
    benchmarkIdx: function() {
      var act = this.getActivity();
      if (!act || !NP.BENCHMARKS) return 0;
      var i = NP.BENCHMARKS.findIndex(function(b) { return b.kbli === act.kbli; });
      return i >= 0 ? i : 0;
    }
  };
}());

/* ═══════════════════════════════════════════════════════════════════
   INDUSTRY ECONOMICS — REAL-WORLD REVENUE & COST STRUCTURE
   ───────────────────────────────────────────────────────────────────
   Per-KBLI economic profile used by the calculator to compute realistic
   financials. Each entry specifies:
     · driverKey / driverLabel / driverDefault  — the unit by which the
       business actually scales (seats, keys, beds, MW, tons, hectares,
       sqm NLA, employees) instead of an over-simplified headcount.
     · revPerDriverYr — typical IDR revenue per unit of the driver per
       year (KADIN benchmarks, JLL, Cushman & Wakefield Indonesia,
       Wood Mackenzie commodity pricing, MarkPlus F&B reports).
     · sqmPerDriver — typical building footprint per unit of driver.
     · workersPerDriver — typical staffing per unit of driver.
     · capexPerDriver — additional fit-out / equipment IDR per unit.
     · cogsRevPct — COGS / raw-material cost as % of revenue.
     · wageMode = "ump" (province-driven) or "pct" (% of revenue).
     · utilMode = "wages" (legacy) or "rev" (% of revenue).
     · marketingRevPct · rentRevPct · otherOpexRevPct — overhead.
     · depreciationYrs — straight-line depreciation horizon.
     · citPct — Indonesian Corporate Income Tax (22% base, 0 for KEK
       tax-holiday qualifiers handled separately).
     · netMarginLo / netMarginHi — industry-typical net margin band for
       verdict sanity-check.
   Sources: KADIN Industry Benchmark 2024 · BKPM Investment Realization
   Reports · Bank Indonesia Sector Outlook · Wood Mackenzie · JLL APAC
   Hotel & Hospitality Q4 2024 · MarkPlus F&B Outlook 2025 · IRENA Solar
   PV LCOE 2024 · IDX Sector Average Margins 2024.
═══════════════════════════════════════════════════════════════════ */

NP.TAX_CIT_DEFAULT = 0.22;

NP.INDUSTRY_ECONOMICS = {
  /* ────────────────────────────────────────────────────────── HEALTHCARE
     Build cost per sqm reflects high MEP intensity (HVAC, medical gases,
     redundant power, infection control). Land class = "institutional"
     (hospitals sit on fasilitas-umum zoning at ~45% of commercial rate,
     not on prime CBD retail land).                                       */
  '86101': { driverKey:'beds', driverLabel:'Beds (in-patient capacity)', driverUnit:'beds', driverDefault:150,
             revPerDriverYr: 900e6,        // 850M-1.2B per bed-yr is the Indonesian private-hospital benchmark
             sqmPerDriver: 70,              // 70 sqm per bed including wards, OT, lab, public spaces
             workersPerDriver: 3.2,
             capexPerDriver: 800e6,         // medical equipment per bed (CT/MRI share, ICU, ward FF&E)
             buildPerSqm: 14e6,             // general hospital w/ MEP (real range: 12-18M/sqm)
             landRateMode:'institutional',
             cogsRevPct: 0.30, wageMode:'pct', wageRevPct: 0.32, utilMode:'rev', utilityRevPct: 0.05,
             marketingRevPct: 0.02, rentRevPct: 0.00, otherOpexRevPct: 0.08,
             depreciationYrs: 18, citPct: 0.22, netMarginLo: 0.06, netMarginHi: 0.14 },
  '86102': { driverKey:'beds', driverLabel:'Beds (specialist)', driverUnit:'beds', driverDefault:100,
             revPerDriverYr: 1300e6,       // specialist (cardiac/oncology) commands 40-60% premium per bed
             sqmPerDriver: 65, workersPerDriver: 3.8,
             capexPerDriver: 1500e6,        // specialist equip (cath lab, linac, hybrid OT)
             buildPerSqm: 17e6,             // higher MEP for specialist wards
             landRateMode:'institutional',
             cogsRevPct: 0.28, wageMode:'pct', wageRevPct: 0.30, utilMode:'rev', utilityRevPct: 0.06,
             marketingRevPct: 0.03, rentRevPct: 0.00, otherOpexRevPct: 0.09,
             depreciationYrs: 15, citPct: 0.22, netMarginLo: 0.08, netMarginHi: 0.18 },
  '86103': { driverKey:'consults_day', driverLabel:'Daily consultations (capacity)', driverUnit:'visits/day', driverDefault:120,
             revPerDriverYr: 220e6,        // 250-400K avg ticket × 250 working days × 2-3 visits/day-capacity
             sqmPerDriver: 9, workersPerDriver: 0.25,
             capexPerDriver: 50e6,          // diagnostic + treatment-room equip
             buildPerSqm: 10e6,             // out-patient clinic build
             landRateMode:'institutional',
             cogsRevPct: 0.22, wageMode:'pct', wageRevPct: 0.28, utilMode:'rev', utilityRevPct: 0.04,
             marketingRevPct: 0.04, rentRevPct: 0.08, otherOpexRevPct: 0.08,
             depreciationYrs: 8, citPct: 0.22, netMarginLo: 0.08, netMarginHi: 0.18 },
  '86104': { driverKey:'consults_day', driverLabel:'Daily consultations', driverUnit:'visits/day', driverDefault:60,
             revPerDriverYr: 110e6,
             sqmPerDriver: 6, workersPerDriver: 0.18,
             capexPerDriver: 22e6,          // primary clinic basic equip
             buildPerSqm: 7e6,
             landRateMode:'institutional',
             cogsRevPct: 0.20, wageMode:'pct', wageRevPct: 0.30, utilMode:'rev', utilityRevPct: 0.04,
             marketingRevPct: 0.05, rentRevPct: 0.10, otherOpexRevPct: 0.08,
             depreciationYrs: 7, citPct: 0.22, netMarginLo: 0.05, netMarginHi: 0.15 },
  '47731': { driverKey:'outlets', driverLabel:'Pharmacy outlets', driverUnit:'outlets', driverDefault:1,
             revPerDriverYr: 6e9,          // 500M/mo rev for an Apotik K24 / Kimia Farma scale
             sqmPerDriver: 120, workersPerDriver: 6,
             capexPerDriver: 450e6,         // POS + cold-chain + inventory float
             buildPerSqm: 5e6,              // retail fit-out
             cogsRevPct: 0.72,              // pharmacy is high-COGS retail
             wageMode:'pct', wageRevPct: 0.08, utilMode:'rev', utilityRevPct: 0.02,
             marketingRevPct: 0.02, rentRevPct: 0.05, otherOpexRevPct: 0.04,
             depreciationYrs: 5, citPct: 0.22, netMarginLo: 0.04, netMarginHi: 0.09 },
  '86903': { driverKey:'beds', driverLabel:'Beds / treatment rooms', driverUnit:'beds', driverDefault:50,
             revPerDriverYr: 1500e6,
             sqmPerDriver: 90, workersPerDriver: 2.8,
             capexPerDriver: 1200e6,
             buildPerSqm: 16e6,             // boutique medical with hospitality finish
             landRateMode:'hospitality-zone',
             cogsRevPct: 0.25, wageMode:'pct', wageRevPct: 0.28, utilMode:'rev', utilityRevPct: 0.05,
             marketingRevPct: 0.08, rentRevPct: 0.00, otherOpexRevPct: 0.09,
             depreciationYrs: 15, citPct: 0.22, netMarginLo: 0.10, netMarginHi: 0.22 },

  /* ────────────────────────────────────────────────────────── HOSPITALITY
     Construction rate is the lever that distinguishes a 3-star from a
     5-star: luxury façade, MEP, finishes and back-of-house complexity are
     in the BUILD, not the FF&E. Real-world capex split: Land 25-35% /
     Build 40-55% / FF&E 20-30%.                                          */
  '55110': { driverKey:'keys', driverLabel:'Keys (rooms)', driverUnit:'rooms', driverDefault:100,
             revPerDriverYr: 165e6,        // 3-star: ADR 450K × 365 × 60% occ × 1.4 (F&B + ancillary)
             sqmPerDriver: 45,              // includes lobby/F&B/MEP allowance
             workersPerDriver: 0.55,
             capexPerDriver: 250e6,         // 3-star FF&E + OS&E (Indo benchmark 200-350M/key)
             buildPerSqm: 12e6,             // standard hotel quality construction
             landRateMode:'hospitality-zone',
             cogsRevPct: 0.22, wageMode:'pct', wageRevPct: 0.26, utilMode:'rev', utilityRevPct: 0.08,
             marketingRevPct: 0.05, rentRevPct: 0.00, otherOpexRevPct: 0.10,
             depreciationYrs: 20, citPct: 0.22, netMarginLo: 0.06, netMarginHi: 0.14 },
  '55111': { driverKey:'keys', driverLabel:'Keys (4–5★ rooms)', driverUnit:'rooms', driverDefault:150,
             revPerDriverYr: 480e6,        // Upper-upscale ADR 1.4M × 365 × 65% occ × 1.45 (F&B+spa+MICE)
             sqmPerDriver: 60,              // larger keys + amenity allowance
             workersPerDriver: 1.3,
             capexPerDriver: 650e6,         // 4-5★ FF&E + OS&E (Indo: 500-900M/key — was 1.2B, recalibrated)
             buildPerSqm: 18e6,             // luxury MEP, façade, finishes (real range 16-24M/sqm)
             landRateMode:'hospitality-zone',
             cogsRevPct: 0.23, wageMode:'pct', wageRevPct: 0.27, utilMode:'rev', utilityRevPct: 0.08,
             marketingRevPct: 0.05, rentRevPct: 0.00, otherOpexRevPct: 0.09,
             depreciationYrs: 25, citPct: 0.22, netMarginLo: 0.10, netMarginHi: 0.20 },
  '55192': { driverKey:'keys', driverLabel:'Villas / units', driverUnit:'units', driverDefault:25,
             revPerDriverYr: 700e6,        // Boutique villa: ADR 2.2M × 365 × 65% × 1.3 ancillary
             sqmPerDriver: 110,             // more land per unit (villa product)
             workersPerDriver: 1.8,
             capexPerDriver: 750e6,         // bespoke FF&E for villa product
             buildPerSqm: 15e6,             // tropical luxury villa construction
             landRateMode:'hospitality-zone',
             cogsRevPct: 0.20, wageMode:'pct', wageRevPct: 0.24, utilMode:'rev', utilityRevPct: 0.07,
             marketingRevPct: 0.07, rentRevPct: 0.00, otherOpexRevPct: 0.10,
             depreciationYrs: 22, citPct: 0.22, netMarginLo: 0.14, netMarginHi: 0.26 },
  '56101': { driverKey:'seats', driverLabel:'Seats (dining capacity)', driverUnit:'seats', driverDefault:80,
             revPerDriverYr: 48e6,         // 80K avg ticket × 1.6 turns × 360 days ≈ 46M/seat-yr
             sqmPerDriver: 3.5, workersPerDriver: 0.45,
             capexPerDriver: 12e6,          // mid-tier restaurant FF&E + kitchen (was 14M)
             buildPerSqm: 10e6,             // premium restaurant fit-out with kitchen MEP
             cogsRevPct: 0.35, wageMode:'pct', wageRevPct: 0.27, utilMode:'rev', utilityRevPct: 0.05,
             marketingRevPct: 0.05, rentRevPct: 0.08, otherOpexRevPct: 0.05,
             depreciationYrs: 8, citPct: 0.22, netMarginLo: 0.05, netMarginHi: 0.15 },
  '56210': { driverKey:'meals_day', driverLabel:'Meals served per day', driverUnit:'meals/day', driverDefault:1500,
             revPerDriverYr: 12e6,
             sqmPerDriver: 0.4, workersPerDriver: 0.018,
             capexPerDriver: 1.5e6,         // commercial kitchen per meal-capacity-day
             buildPerSqm: 6e6,              // industrial-grade commercial kitchen build
             landRateMode:'industrial-park',
             cogsRevPct: 0.42, wageMode:'pct', wageRevPct: 0.20, utilMode:'rev', utilityRevPct: 0.05,
             marketingRevPct: 0.03, rentRevPct: 0.06, otherOpexRevPct: 0.06,
             depreciationYrs: 6, citPct: 0.22, netMarginLo: 0.04, netMarginHi: 0.12 },
  '93210': { driverKey:'visitors_yr', driverLabel:'Annual visitors (capacity)', driverUnit:'visitors/yr', driverDefault:1500000,
             revPerDriverYr: 0.42e6,        // ticket 200-300K + F&B + merch + parking
             sqmPerDriver: 0.10, workersPerDriver: 0.00018,
             capexPerDriver: 0.40e6,        // rides + landscaping + utilities per visitor-cap
             buildPerSqm: 8e6,
             landRateMode:'hospitality-zone',
             cogsRevPct: 0.18, wageMode:'pct', wageRevPct: 0.22, utilMode:'rev', utilityRevPct: 0.08,
             marketingRevPct: 0.10, rentRevPct: 0.00, otherOpexRevPct: 0.10,
             depreciationYrs: 15, citPct: 0.22, netMarginLo: 0.10, netMarginHi: 0.22 },

  /* ─────────────────────────────────────────────── MANUFACTURING & INDUSTRY
     Raw material is by far the dominant cost (52-68% of revenue). Build
     rate reflects industrial shed → heavy industrial range. Land class:
     industrial-park (Kawasan Industri rate).                              */
  '10799': { driverKey:'capacity_tons', driverLabel:'Annual capacity (tons)', driverUnit:'tons/yr', driverDefault:6000,
             revPerDriverYr: 35e6,
             sqmPerDriver: 2.5, workersPerDriver: 0.012,
             capexPerDriver: 9e6,           // F&B production line per ton/yr capacity (recalibrated from 15M)
             buildPerSqm: 6e6,              // food-grade factory with sanitation MEP
             landRateMode:'industrial-park',
             cogsRevPct: 0.55, wageMode:'ump', wageRevPct: 0.08, utilMode:'rev', utilityRevPct: 0.06,
             marketingRevPct: 0.05, rentRevPct: 0.00, otherOpexRevPct: 0.07,
             depreciationYrs: 12, citPct: 0.22, netMarginLo: 0.05, netMarginHi: 0.14 },
  '14130': { driverKey:'capacity_units', driverLabel:'Annual capacity (pcs)', driverUnit:'pcs/yr', driverDefault:1500000,
             revPerDriverYr: 0.18e6,        // 180K IDR per garment
             sqmPerDriver: 0.018, workersPerDriver: 0.00013,
             capexPerDriver: 35e3,          // 35K per pc-yr (sewing line share)
             buildPerSqm: 4.5e6,            // standard garment factory
             landRateMode:'industrial-park',
             cogsRevPct: 0.52, wageMode:'ump', wageRevPct: 0.18, utilMode:'rev', utilityRevPct: 0.05,
             marketingRevPct: 0.03, rentRevPct: 0.00, otherOpexRevPct: 0.06,
             depreciationYrs: 8, citPct: 0.22, netMarginLo: 0.04, netMarginHi: 0.12 },
  '26519': { driverKey:'capacity_units', driverLabel:'Annual capacity (units)', driverUnit:'units/yr', driverDefault:500000,
             revPerDriverYr: 1.5e6,         // 1.5M IDR avg unit (consumer electronics)
             sqmPerDriver: 0.03, workersPerDriver: 0.0006,
             capexPerDriver: 0.35e6,        // SMT line + test stations per unit-yr
             buildPerSqm: 6.5e6,            // ESD-controlled clean build
             landRateMode:'industrial-park',
             cogsRevPct: 0.60, wageMode:'ump', wageRevPct: 0.10, utilMode:'rev', utilityRevPct: 0.05,
             marketingRevPct: 0.02, rentRevPct: 0.00, otherOpexRevPct: 0.08,
             depreciationYrs: 7, citPct: 0.22, netMarginLo: 0.05, netMarginHi: 0.13 },
  '24202': { driverKey:'capacity_tons', driverLabel:'Annual capacity (Ni-content tons)', driverUnit:'tons/yr', driverDefault:30000,
             revPerDriverYr: 280e6,
             sqmPerDriver: 1.2, workersPerDriver: 0.013,
             capexPerDriver: 750e6,         // RKEF/HPAL smelter — $45-55K/ton-yr matte
             buildPerSqm: 11e6,             // heavy industrial shell
             landRateMode:'industrial-park',
             cogsRevPct: 0.45, wageMode:'ump', wageRevPct: 0.05, utilMode:'rev', utilityRevPct: 0.16,
             marketingRevPct: 0.01, rentRevPct: 0.00, otherOpexRevPct: 0.07,
             depreciationYrs: 22, citPct: 0.22, netMarginLo: 0.10, netMarginHi: 0.22 },
  '20119': { driverKey:'capacity_tons', driverLabel:'Annual capacity (tons)', driverUnit:'tons/yr', driverDefault:120000,
             revPerDriverYr: 22e6,
             sqmPerDriver: 3.5, workersPerDriver: 0.0025,
             capexPerDriver: 30e6,
             buildPerSqm: 8e6,
             landRateMode:'industrial-park',
             cogsRevPct: 0.60, wageMode:'ump', wageRevPct: 0.04, utilMode:'rev', utilityRevPct: 0.10,
             marketingRevPct: 0.01, rentRevPct: 0.00, otherOpexRevPct: 0.06,
             depreciationYrs: 20, citPct: 0.22, netMarginLo: 0.06, netMarginHi: 0.16 },
  '29100': { driverKey:'capacity_units', driverLabel:'Annual capacity (vehicles)', driverUnit:'units/yr', driverDefault:50000,
             revPerDriverYr: 250e6,
             sqmPerDriver: 2.5, workersPerDriver: 0.016,
             capexPerDriver: 70e6,          // auto assembly per unit-yr
             buildPerSqm: 7e6,
             landRateMode:'industrial-park',
             cogsRevPct: 0.68, wageMode:'ump', wageRevPct: 0.08, utilMode:'rev', utilityRevPct: 0.05,
             marketingRevPct: 0.04, rentRevPct: 0.00, otherOpexRevPct: 0.06,
             depreciationYrs: 14, citPct: 0.22, netMarginLo: 0.04, netMarginHi: 0.10 },

  /* ───────────────────────────────────────────────────── MINING & ENERGY  */
  '07299': { driverKey:'production_tons', driverLabel:'Annual production (Ni ore, wmt)', driverUnit:'tons/yr', driverDefault:1500000,
             revPerDriverYr: 0.40e6,
             sqmPerDriver: 0.6, workersPerDriver: 0.0006,
             capexPerDriver: 180e3,         // 180K/ton-yr ore capacity (haul road, plant)
             buildPerSqm: 2.5e6,
             landRateMode:'leased',         // IUP concession, no land CapEx
             cogsRevPct: 0.45, wageMode:'ump', wageRevPct: 0.10, utilMode:'rev', utilityRevPct: 0.04,
             marketingRevPct: 0.00, rentRevPct: 0.00, otherOpexRevPct: 0.13,
             depreciationYrs: 20, citPct: 0.22, netMarginLo: 0.12, netMarginHi: 0.28 },
  '05100': { driverKey:'production_tons', driverLabel:'Annual production (coal)', driverUnit:'tons/yr', driverDefault:3000000,
             revPerDriverYr: 1.2e6,
             sqmPerDriver: 0.5, workersPerDriver: 0.0004,
             capexPerDriver: 500e3,
             buildPerSqm: 2e6,
             landRateMode:'leased',
             cogsRevPct: 0.42, wageMode:'ump', wageRevPct: 0.08, utilMode:'rev', utilityRevPct: 0.06,
             marketingRevPct: 0.00, rentRevPct: 0.00, otherOpexRevPct: 0.14,
             depreciationYrs: 15, citPct: 0.22, netMarginLo: 0.12, netMarginHi: 0.30 },
  '35119': { driverKey:'capacity_mw', driverLabel:'Installed capacity (MW)', driverUnit:'MW', driverDefault:20,
             revPerDriverYr: 1.6e9,
             sqmPerDriver: 12000, workersPerDriver: 1.5,
             capexPerDriver: 13e9,          // utility-scale solar PV: $0.8M/MW = 13B IDR
             buildPerSqm: 300e3,            // site prep + light structures only
             landRateMode:'remote-marginal',
             cogsRevPct: 0.00, wageMode:'ump', wageRevPct: 0.05, utilMode:'rev', utilityRevPct: 0.02,
             marketingRevPct: 0.00, rentRevPct: 0.02, otherOpexRevPct: 0.22,
             depreciationYrs: 25, citPct: 0.22, netMarginLo: 0.14, netMarginHi: 0.26 },
  '35112': { driverKey:'capacity_mw', driverLabel:'Installed capacity (MW)', driverUnit:'MW', driverDefault:55,
             revPerDriverYr: 11e9,           // PPA tariff × CF 90% × 8760
             sqmPerDriver: 5000, workersPerDriver: 2.5,
             capexPerDriver: 55e9,          // geothermal: $3.5M/MW
             buildPerSqm: 800e3,
             landRateMode:'remote-marginal',
             cogsRevPct: 0.00, wageMode:'ump', wageRevPct: 0.06, utilMode:'rev', utilityRevPct: 0.04,
             marketingRevPct: 0.00, rentRevPct: 0.00, otherOpexRevPct: 0.26,
             depreciationYrs: 28, citPct: 0.22, netMarginLo: 0.16, netMarginHi: 0.28 },
  '49220': { driverKey:'capacity_mmtpa', driverLabel:'Capacity (MMTPA)', driverUnit:'MMTPA', driverDefault:3,
             revPerDriverYr: 10000e9,       // 1M tons × ~$625/ton long-term offtake
             sqmPerDriver: 30000, workersPerDriver: 35,
             capexPerDriver: 50000e9,       // LNG terminal: $3-3.5B/MMTPA modular (was $4B legacy)
             buildPerSqm: 4e6,
             landRateMode:'coastal-industrial',
             cogsRevPct: 0.55, wageMode:'ump', wageRevPct: 0.03, utilMode:'rev', utilityRevPct: 0.04,
             marketingRevPct: 0.00, rentRevPct: 0.00, otherOpexRevPct: 0.10,
             depreciationYrs: 35, citPct: 0.22, netMarginLo: 0.10, netMarginHi: 0.22 },
  '35212': { driverKey:'capacity_mmscfd', driverLabel:'Capacity (MMSCFD)', driverUnit:'MMSCFD', driverDefault:50,
             revPerDriverYr: 110e9,
             sqmPerDriver: 300, workersPerDriver: 1.5,
             capexPerDriver: 220e9,
             buildPerSqm: 5e6,
             landRateMode:'coastal-industrial',
             cogsRevPct: 0.50, wageMode:'ump', wageRevPct: 0.04, utilMode:'rev', utilityRevPct: 0.05,
             marketingRevPct: 0.01, rentRevPct: 0.00, otherOpexRevPct: 0.12,
             depreciationYrs: 20, citPct: 0.22, netMarginLo: 0.10, netMarginHi: 0.20 },

  /* ─────────────────────────────────────────────────────── AGRIBUSINESS  */
  '01262': { driverKey:'hectares', driverLabel:'Planted area (hectares)', driverUnit:'ha', driverDefault:5000,
             revPerDriverYr: 50e6,         // 4.4 t CPO/ha × 11M IDR/ton
             sqmPerDriver: 10000, workersPerDriver: 0.16,
             capexPerDriver: 65e6,         // planting + share of mill (60-90M/ha typical)
             buildPerSqm: 0,                // open-field plantation, build cost handled in capexPerDriver
             landRateMode:'agricultural-bulk',
             cogsRevPct: 0.18, wageMode:'ump', wageRevPct: 0.16, utilMode:'rev', utilityRevPct: 0.02,
             marketingRevPct: 0.00, rentRevPct: 0.00, otherOpexRevPct: 0.20,
             depreciationYrs: 20, citPct: 0.22, netMarginLo: 0.16, netMarginHi: 0.30 },
  '10431': { driverKey:'capacity_tons', driverLabel:'CPO capacity (tons/yr)', driverUnit:'tons/yr', driverDefault:30000,
             revPerDriverYr: 14e6,
             sqmPerDriver: 1.8, workersPerDriver: 0.005,
             capexPerDriver: 7e6,
             buildPerSqm: 5e6,
             landRateMode:'industrial-park',
             cogsRevPct: 0.65, wageMode:'ump', wageRevPct: 0.05, utilMode:'rev', utilityRevPct: 0.04,
             marketingRevPct: 0.01, rentRevPct: 0.00, otherOpexRevPct: 0.08,
             depreciationYrs: 15, citPct: 0.22, netMarginLo: 0.06, netMarginHi: 0.16 },
  '03210': { driverKey:'capacity_tons', driverLabel:'Annual production (tons)', driverUnit:'tons/yr', driverDefault:500,
             revPerDriverYr: 110e6,
             sqmPerDriver: 200, workersPerDriver: 0.05,
             capexPerDriver: 30e6,
             buildPerSqm: 400e3,            // pond construction + water mgmt is light infrastructure
             landRateMode:'agricultural-bulk',
             cogsRevPct: 0.45, wageMode:'ump', wageRevPct: 0.10, utilMode:'rev', utilityRevPct: 0.07,
             marketingRevPct: 0.02, rentRevPct: 0.00, otherOpexRevPct: 0.13,
             depreciationYrs: 8, citPct: 0.22, netMarginLo: 0.10, netMarginHi: 0.22 },
  '10202': { driverKey:'capacity_tons', driverLabel:'Annual processing (tons)', driverUnit:'tons/yr', driverDefault:4000,
             revPerDriverYr: 60e6,
             sqmPerDriver: 2.0, workersPerDriver: 0.024,
             capexPerDriver: 10e6,
             buildPerSqm: 5.5e6,            // cold-chain + processing build
             landRateMode:'industrial-park',
             cogsRevPct: 0.55, wageMode:'ump', wageRevPct: 0.10, utilMode:'rev', utilityRevPct: 0.08,
             marketingRevPct: 0.03, rentRevPct: 0.00, otherOpexRevPct: 0.07,
             depreciationYrs: 8, citPct: 0.22, netMarginLo: 0.06, netMarginHi: 0.14 },
  '01199': { driverKey:'hectares', driverLabel:'Cultivated area (hectares)', driverUnit:'ha', driverDefault:8000,
             revPerDriverYr: 25e6,
             sqmPerDriver: 10000, workersPerDriver: 0.10,
             capexPerDriver: 28e6,         // mechanization + irrigation + access
             buildPerSqm: 0,
             landRateMode:'agricultural-bulk',
             cogsRevPct: 0.32, wageMode:'ump', wageRevPct: 0.14, utilMode:'rev', utilityRevPct: 0.03,
             marketingRevPct: 0.00, rentRevPct: 0.00, otherOpexRevPct: 0.22,
             depreciationYrs: 15, citPct: 0.22, netMarginLo: 0.08, netMarginHi: 0.18 },
  '10797': { driverKey:'capacity_tons', driverLabel:'Annual capacity (tons)', driverUnit:'tons/yr', driverDefault:5000,
             revPerDriverYr: 36e6,
             sqmPerDriver: 2.2, workersPerDriver: 0.013,
             capexPerDriver: 11e6,
             buildPerSqm: 5.5e6,
             landRateMode:'industrial-park',
             cogsRevPct: 0.56, wageMode:'ump', wageRevPct: 0.08, utilMode:'rev', utilityRevPct: 0.05,
             marketingRevPct: 0.04, rentRevPct: 0.00, otherOpexRevPct: 0.07,
             depreciationYrs: 8, citPct: 0.22, netMarginLo: 0.06, netMarginHi: 0.14 },

  /* ────────────────────────────────────────────────────────── TECHNOLOGY */
  '63111': { driverKey:'capacity_mw', driverLabel:'IT load capacity (MW)', driverUnit:'MW', driverDefault:6,
             revPerDriverYr: 28e9,
             sqmPerDriver: 1100, workersPerDriver: 4,
             capexPerDriver: 90e9,          // Tier III DC: $6-8M/MW IT load
             buildPerSqm: 18e6,             // Tier III data hall build
             landRateMode:'industrial-park',
             cogsRevPct: 0.00, wageMode:'ump', wageRevPct: 0.08, utilMode:'rev', utilityRevPct: 0.30,
             marketingRevPct: 0.02, rentRevPct: 0.00, otherOpexRevPct: 0.10,
             depreciationYrs: 12, citPct: 0.22, netMarginLo: 0.18, netMarginHi: 0.32 },
  '62010': { driverKey:'employees', driverLabel:'Engineering headcount', driverUnit:'staff', driverDefault:50,
             revPerDriverYr: 600e6,
             sqmPerDriver: 12, workersPerDriver: 1.0,
             capexPerDriver: 25e6,
             buildPerSqm: 6e6,              // Grade-A office fit-out
             cogsRevPct: 0.05, wageMode:'pct', wageRevPct: 0.55, utilMode:'rev', utilityRevPct: 0.03,
             marketingRevPct: 0.12, rentRevPct: 0.06, otherOpexRevPct: 0.08,
             depreciationYrs: 5, citPct: 0.22, netMarginLo: 0.05, netMarginHi: 0.20 },
  '47911': { driverKey:'employees', driverLabel:'Operating headcount', driverUnit:'staff', driverDefault:80,
             revPerDriverYr: 900e6,
             sqmPerDriver: 14, workersPerDriver: 1.0,
             capexPerDriver: 30e6,
             buildPerSqm: 5e6,
             cogsRevPct: 0.55, wageMode:'pct', wageRevPct: 0.18, utilMode:'rev', utilityRevPct: 0.02,
             marketingRevPct: 0.12, rentRevPct: 0.04, otherOpexRevPct: 0.05,
             depreciationYrs: 5, citPct: 0.22, netMarginLo: 0.02, netMarginHi: 0.10 },
  '82200': { driverKey:'seats', driverLabel:'Workstation seats', driverUnit:'seats', driverDefault:400,
             revPerDriverYr: 220e6,
             sqmPerDriver: 8, workersPerDriver: 1.1,
             capexPerDriver: 12e6,
             buildPerSqm: 5e6,
             cogsRevPct: 0.00, wageMode:'ump', wageRevPct: 0.60, utilMode:'rev', utilityRevPct: 0.06,
             marketingRevPct: 0.03, rentRevPct: 0.10, otherOpexRevPct: 0.08,
             depreciationYrs: 5, citPct: 0.22, netMarginLo: 0.08, netMarginHi: 0.16 },
  '64999': { driverKey:'employees', driverLabel:'Operating headcount', driverUnit:'staff', driverDefault:120,
             revPerDriverYr: 1100e6,
             sqmPerDriver: 13, workersPerDriver: 1.0,
             capexPerDriver: 40e6,
             buildPerSqm: 7e6,
             cogsRevPct: 0.20, wageMode:'pct', wageRevPct: 0.32, utilMode:'rev', utilityRevPct: 0.03,
             marketingRevPct: 0.18, rentRevPct: 0.04, otherOpexRevPct: 0.10,
             depreciationYrs: 5, citPct: 0.22, netMarginLo: 0.05, netMarginHi: 0.18 },
  '61100': { driverKey:'subscribers', driverLabel:'Subscribers (000s)', driverUnit:'×1000 subs', driverDefault:500,
             revPerDriverYr: 420e6,
             sqmPerDriver: 0.5, workersPerDriver: 0.15,
             capexPerDriver: 800e6,         // network share per 1000 subs
             buildPerSqm: 6e6,
             landRateMode:'industrial-park',
             cogsRevPct: 0.08, wageMode:'ump', wageRevPct: 0.12, utilMode:'rev', utilityRevPct: 0.08,
             marketingRevPct: 0.10, rentRevPct: 0.02, otherOpexRevPct: 0.20,
             depreciationYrs: 10, citPct: 0.22, netMarginLo: 0.10, netMarginHi: 0.22 },

  /* ───────────────────────────────────────────────────────── LOGISTICS  */
  '52221': { driverKey:'capacity_teu', driverLabel:'Annual TEU capacity', driverUnit:'TEU/yr', driverDefault:600000,
             revPerDriverYr: 1.8e6,
             sqmPerDriver: 0.4, workersPerDriver: 0.0003,
             capexPerDriver: 2.5e6,         // STS cranes + RTG + yard handlers
             buildPerSqm: 5.5e6,            // heavy-duty pavement + back-of-house
             landRateMode:'coastal-industrial',
             cogsRevPct: 0.10, wageMode:'ump', wageRevPct: 0.18, utilMode:'rev', utilityRevPct: 0.08,
             marketingRevPct: 0.02, rentRevPct: 0.00, otherOpexRevPct: 0.20,
             depreciationYrs: 25, citPct: 0.22, netMarginLo: 0.15, netMarginHi: 0.28 },
  '52101': { driverKey:'nla_sqm', driverLabel:'Net leasable area (sqm)', driverUnit:'sqm', driverDefault:20000,
             revPerDriverYr: 1.2e6,
             sqmPerDriver: 1.3, workersPerDriver: 0.001,
             capexPerDriver: 0.55e6,        // racking + MHE per sqm NLA
             buildPerSqm: 3.5e6,            // Class A logistics build
             landRateMode:'industrial-park',
             cogsRevPct: 0.05, wageMode:'ump', wageRevPct: 0.10, utilMode:'rev', utilityRevPct: 0.06,
             marketingRevPct: 0.03, rentRevPct: 0.00, otherOpexRevPct: 0.15,
             depreciationYrs: 20, citPct: 0.22, netMarginLo: 0.16, netMarginHi: 0.30 },
  '49410': { driverKey:'fleet', driverLabel:'Fleet (truck-equivalents)', driverUnit:'trucks', driverDefault:100,
             revPerDriverYr: 720e6,
             sqmPerDriver: 30, workersPerDriver: 2.0,
             capexPerDriver: 380e6,         // truck + spare per fleet unit
             buildPerSqm: 3.5e6,            // yard + workshop
             landRateMode:'industrial-park',
             cogsRevPct: 0.42, wageMode:'ump', wageRevPct: 0.14, utilMode:'rev', utilityRevPct: 0.04,
             marketingRevPct: 0.03, rentRevPct: 0.04, otherOpexRevPct: 0.15,
             depreciationYrs: 7, citPct: 0.22, netMarginLo: 0.06, netMarginHi: 0.14 },
  '52102': { driverKey:'nla_sqm', driverLabel:'Cold storage area (sqm)', driverUnit:'sqm', driverDefault:6000,
             revPerDriverYr: 3.5e6,
             sqmPerDriver: 1.2, workersPerDriver: 0.004,
             capexPerDriver: 3.5e6,         // refrigeration system per sqm NLA
             buildPerSqm: 5e6,              // insulated cold-chain build
             landRateMode:'industrial-park',
             cogsRevPct: 0.10, wageMode:'ump', wageRevPct: 0.10, utilMode:'rev', utilityRevPct: 0.22,
             marketingRevPct: 0.03, rentRevPct: 0.00, otherOpexRevPct: 0.18,
             depreciationYrs: 15, citPct: 0.22, netMarginLo: 0.12, netMarginHi: 0.22 },
  '68200': { driverKey:'sla_ha', driverLabel:'Saleable land area (Ha)', driverUnit:'Ha', driverDefault:80,
             revPerDriverYr: 28e9,          // land sales 28B/ha-yr (proceeds over development window)
             sqmPerDriver: 10000, workersPerDriver: 0.6,
             capexPerDriver: 16e9,          // utilities + roads + utility plants
             buildPerSqm: 0,                // estate is mostly infra, captured in capexPerDriver
             landRateMode:'estate-raw',
             cogsRevPct: 0.45, wageMode:'ump', wageRevPct: 0.04, utilMode:'rev', utilityRevPct: 0.02,
             marketingRevPct: 0.05, rentRevPct: 0.00, otherOpexRevPct: 0.15,
             depreciationYrs: 30, citPct: 0.22, netMarginLo: 0.10, netMarginHi: 0.25 },
  '52290': { driverKey:'nla_sqm', driverLabel:'Bonded NLA (sqm)', driverUnit:'sqm', driverDefault:50000,
             revPerDriverYr: 2.2e6,
             sqmPerDriver: 1.4, workersPerDriver: 0.0014,
             capexPerDriver: 1.4e6,
             buildPerSqm: 4.5e6,
             landRateMode:'coastal-industrial',
             cogsRevPct: 0.10, wageMode:'ump', wageRevPct: 0.08, utilMode:'rev', utilityRevPct: 0.05,
             marketingRevPct: 0.03, rentRevPct: 0.00, otherOpexRevPct: 0.18,
             depreciationYrs: 25, citPct: 0.22, netMarginLo: 0.18, netMarginHi: 0.32 },

  /* ────────────────────────────────────── REAL ESTATE & CONSTRUCTION  */
  '41011': { driverKey:'units', driverLabel:'Residential units', driverUnit:'units', driverDefault:400,
             revPerDriverYr: 900e6,         // 900M/unit/yr sell-through during 5-yr development
             sqmPerDriver: 70, workersPerDriver: 0.06,
             capexPerDriver: 480e6,         // hard cost per unit (build)
             buildPerSqm: 6.5e6,            // residential mid-tier build (counted in sqm)
             landRateMode:'industrial-park',  // residential land rate ~ between agri and commercial
             cogsRevPct: 0.45, wageMode:'ump', wageRevPct: 0.04, utilMode:'rev', utilityRevPct: 0.01,
             marketingRevPct: 0.06, rentRevPct: 0.00, otherOpexRevPct: 0.10,
             depreciationYrs: 5, citPct: 0.22, netMarginLo: 0.12, netMarginHi: 0.28 },
  '41012': { driverKey:'nla_sqm', driverLabel:'Net leasable area (sqm)', driverUnit:'sqm', driverDefault:30000,
             revPerDriverYr: 5.2e6,         // 430K/sqm/mo gross effective rent
             sqmPerDriver: 1.45, workersPerDriver: 0.001,
             capexPerDriver: 5e6,           // beyond core-and-shell
             buildPerSqm: 14e6,             // Grade-A commercial: 12-18M/sqm build (incl. core+shell)
             cogsRevPct: 0.00, wageMode:'ump', wageRevPct: 0.05, utilMode:'rev', utilityRevPct: 0.08,
             marketingRevPct: 0.04, rentRevPct: 0.00, otherOpexRevPct: 0.20,
             depreciationYrs: 30, citPct: 0.22, netMarginLo: 0.20, netMarginHi: 0.40 },
  '41030': { driverKey:'employees', driverLabel:'Project headcount', driverUnit:'staff', driverDefault:60,
             revPerDriverYr: 3500e6,
             sqmPerDriver: 8, workersPerDriver: 1.0,
             capexPerDriver: 45e6,          // project equipment per staff
             buildPerSqm: 5e6,              // project office
             cogsRevPct: 0.72, wageMode:'pct', wageRevPct: 0.10, utilMode:'rev', utilityRevPct: 0.02,
             marketingRevPct: 0.02, rentRevPct: 0.03, otherOpexRevPct: 0.05,
             depreciationYrs: 6, citPct: 0.22, netMarginLo: 0.03, netMarginHi: 0.09 }
};

/* Helper: get the economics object for a given activity (by KBLI),
   filling sensible defaults if a KBLI is missing. */
NP.getEconomics = function(kbli) {
  var e = NP.INDUSTRY_ECONOMICS && NP.INDUSTRY_ECONOMICS[kbli];
  if (e) return e;
  return {
    driverKey:'employees', driverLabel:'Headcount', driverUnit:'staff', driverDefault:100,
    revPerDriverYr: 500e6, sqmPerDriver: 20, workersPerDriver: 1.0, capexPerDriver: 50e6,
    cogsRevPct: 0.30, wageMode:'ump', wageRevPct: 0.20, utilMode:'rev', utilityRevPct: 0.05,
    marketingRevPct: 0.05, rentRevPct: 0.05, otherOpexRevPct: 0.07,
    depreciationYrs: 10, citPct: 0.22, netMarginLo: 0.06, netMarginHi: 0.16
  };
};
