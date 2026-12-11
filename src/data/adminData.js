// Data pendukung untuk Dashboard Admin - Ibu Nur Herwiyanti (Marching Pose)

export const MONTHLY_SALES_DATA = [
  { month: 'Jan', omzet: 8500000, orders: 4 },
  { month: 'Feb', omzet: 11200000, orders: 6 },
  { month: 'Mar', omzet: 14500000, orders: 7 },
  { month: 'Apr', omzet: 12800000, orders: 5 },
  { month: 'Mei', omzet: 19500000, orders: 9 },
  { month: 'Jun', omzet: 24000000, orders: 12 },
  { month: 'Jul', omzet: 38500000, orders: 18 },
  { month: 'Agu', omzet: 52000000, orders: 28 }, // Puncak HUT RI 17 Agustus
  { month: 'Sep', omzet: 21500000, orders: 10 },
  { month: 'Okt', omzet: 27800000, orders: 13 },
  { month: 'Nov', omzet: 31000000, orders: 15 },
  { month: 'Des', omzet: 18500000, orders: 8 },
];

export const AVAILABLE_YEARS = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];

const YEAR_MULTIPLIERS = {
  2015: 0.34,
  2016: 0.41,
  2017: 0.49,
  2018: 0.58,
  2019: 0.69,
  2020: 0.28, // Masa pandemi
  2021: 0.38,
  2022: 0.72,
  2023: 0.86,
  2024: 1.0,
  2025: 1.12,
  2026: 1.24,
};

const YEAR_HIGHLIGHTS = {
  2015: { customersCount: 6, topCustomers: ['Bpk. Agus (Sewon)', 'Ibu Sari (Bantul)', 'Bpk. Budi (Kasihan)'] },
  2016: { customersCount: 8, topCustomers: ['Ibu Rina (Bantul)', 'Bpk. Bambang (Sleman)', 'Bpk. Hendra (Jogja)'] },
  2017: { customersCount: 10, topCustomers: ['Bpk. Prasetyo (Sleman)', 'Ibu Nina (Jogja)', 'Bpk. Andi (Bantul)'] },
  2018: { customersCount: 12, topCustomers: ['Bpk. Haryanto (Bantul)', 'Ibu Siti (Jogja)', 'Bpk. Hendra (Sleman)'] },
  2019: { customersCount: 14, topCustomers: ['Bpk. Hendra (Sleman)', 'Ibu Siti (Jogja)', 'Bpk. Haryanto (Bantul)'] },
  2020: { customersCount: 5, topCustomers: ['Bpk. Haryanto (Bantul)', 'Bpk. Prasetyo (Sleman)'] },
  2021: { customersCount: 7, topCustomers: ['Bpk. Prasetyo (Sleman)', 'Ibu Nina (Jogja)'] },
  2022: { customersCount: 15, topCustomers: ['Bpk. Hendra (Sleman)', 'Bpk. Prasetyo (Sleman)', 'Bpk. Bambang (Depok)'] },
  2023: { customersCount: 17, topCustomers: ['Bpk. Hendra (Sleman)', 'Bpk. Haryanto (Bantul)', 'Ibu Siti (Jogja)'] },
  2024: { customersCount: 20, topCustomers: ['Bpk. Prasetyo (Sleman)', 'Ibu Nina (Jogja)', 'Bpk. Haryanto (Bantul)'] },
  2025: { customersCount: 23, topCustomers: ['Bpk. Hendra (Sleman)', 'Ibu Ratna (Jogja)', 'Ibu Sri (Karanganyar)'] },
  2026: { customersCount: 25, topCustomers: ['Bpk. Hendra (Sleman)', 'Bpk. Fauzi (Jogja)', 'Bpk. Haryanto (Bantul)'] },
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export const YEARLY_SALES_BY_YEAR = Object.fromEntries(
  AVAILABLE_YEARS.map((year) => {
    const mult = YEAR_MULTIPLIERS[year] || 1;
    const months = MONTHLY_SALES_DATA.map((item, idx) => {
      // Sedikit variasi alami antar bulan per tahun
      const wave = 1 + (((year * 7 + idx * 3) % 5) - 2) * 0.04;
      const omzet = Math.round((item.omzet * mult * wave) / 100000) * 100000;
      const orders = Math.max(1, Math.round(item.orders * mult * wave));
      return {
        month: MONTH_NAMES[idx],
        omzet,
        orders,
      };
    });

    const meta = YEAR_HIGHLIGHTS[year] || { customersCount: 10, topCustomers: [] };
    return [
      year,
      {
        year,
        months,
        customersCount: meta.customersCount,
        topCustomers: meta.topCustomers,
      },
    ];
  })
);

export const INCOMING_NOTIFICATIONS = [
  {
    id: 1,
    title: 'Pesanan Baru Masuk!',
    desc: 'SMP Negeri 1 Bantul mengajukan sewa 24 Seragam Pasukan + 8 Snare High-Tension.',
    time: '5 menit lalu',
    unread: true,
    type: 'order',
  },
  {
    id: 2,
    title: 'Pelunasan SPK Dana BOS',
    desc: 'SMAN 1 Sleman telah melunasi pembayaran termin 1 via transfer Bank BPD DIY (Rp 4.250.000).',
    time: '1 jam lalu',
    unread: true,
    type: 'payment',
  },
  {
    id: 3,
    title: 'Jadwal Fitting Hari Ini',
    desc: 'Kontingen SD Percobaan 2 Depok dijadwalkan fitting ukuran mayoret pukul 14.00 WIB di workshop.',
    time: '3 jam lalu',
    unread: false,
    type: 'fitting',
  },
  {
    id: 4,
    title: 'Produksi Selesai (QC Lulus)',
    desc: 'Setelan 16 Seragam Pasukan MTsN Yogyakarta telah disetrika uap dan siap dikemas.',
    time: 'Kemarin',
    unread: false,
    type: 'production',
  },
];

export const CUSTOMER_PROFILES = [
  {
    id: 'CUST-001',
    schoolName: 'SMAN 1 Sleman',
    jenjang: 'SMA / SMK',
    pic: 'Drs. Prasetyo Wibowo, M.Pd',
    role: 'Pemesan / Penanggung Jawab',
    phone: '0812-3456-7891',
    address: 'Jl. Candi Gebang, Sleman, D.I. Yogyakarta',
    totalOrders: 4,
    totalSpent: 16800000,
    lastOrderDate: '12 Agustus 2024',
    status: 'Aktif / Prioritas',
  },
  {
    id: 'CUST-002',
    schoolName: 'SMP Muhammadiyah 2 Yogyakarta',
    jenjang: 'SMP / MTs',
    pic: 'Nina Kustiasari, S.Pd',
    role: 'Pembina Seni & Korsik',
    phone: '0813-9876-5432',
    address: 'Jl. Kapas II No. 9, Semaki, Umbulharjo, Kota Yogyakarta',
    totalOrders: 6,
    totalSpent: 22400000,
    lastOrderDate: '15 Agustus 2024',
    status: 'Aktif / Prioritas',
  },
  {
    id: 'CUST-003',
    schoolName: 'SD Percobaan 2 Depok',
    jenjang: 'SD / MI',
    pic: 'Bambang Sudibyo, S.Pd',
    role: 'Koordinator Ekstrakurikuler',
    phone: '0857-1234-5678',
    address: 'Jl. Gambiran No. 12, Depok, Sleman, DIY',
    totalOrders: 3,
    totalSpent: 9600000,
    lastOrderDate: '10 Agustus 2024',
    status: 'Aktif',
  },
  {
    id: 'CUST-004',
    schoolName: 'Korsik Pemkab Bantul',
    jenjang: 'Korsik / Dinas',
    pic: 'Haryanto, S.Sos',
    role: 'Kasubag Protokol',
    phone: '0811-2233-4455',
    address: 'Kompleks Pemda Bantul, Manding, Bantul, DIY',
    totalOrders: 8,
    totalSpent: 38000000,
    lastOrderDate: '01 Agustus 2024',
    status: 'Pelanggan Prioritas',
  },
  {
    id: 'CUST-005',
    schoolName: 'MAN 1 Yogyakarta',
    jenjang: 'SMA / SMK',
    pic: 'Siti Rahmawati, S.Pd.I',
    role: 'Pembina Marching Band',
    phone: '0878-3344-5566',
    address: 'Jl. Alun-Alun Utara No. 1, Gondomanan, Yogyakarta',
    totalOrders: 2,
    totalSpent: 7500000,
    lastOrderDate: '18 Agustus 2024',
    status: 'Aktif',
  },
];

export const INITIAL_ORDERS = [
  {
    id: 'ORD-2024-001',
    spkNumber: 'SPK/MP/2024/081',
    customerName: 'SMAN 1 Sleman',
    productCategory: 'Paket Drumband & Kostum',
    specifications: '6 Snare High-Tension 14", 3 Bass Drum Tonal, 6 Bell Lyra 30 nada, 2 Mayoret Royal',
    materialDetails: 'Velvet Bridal Navy-Gold, Head Remo USA, Carrier Aluminium Alloy, Drill American',
    sizes: 'Mayoret M & L (2 set), Carrier Snare Adjustable (6 unit)',
    finalPrice: 4250000,
    eventDate: '2024-08-16',
    status: 'Sedang Produksi', // 'Menunggu', 'Sedang Produksi', 'Fitting Workshop', 'Siap Kirim', 'Selesai'
    paymentStatus: 'Lunas SPK BOS',
    progress: 75,
  },
  {
    id: 'ORD-2024-002',
    spkNumber: 'SPK/MP/2024/082',
    customerName: 'SMP Muhammadiyah 2 Yogyakarta',
    productCategory: 'Kostum & Seragam Pasukan',
    specifications: '24 Seragam Drill Pasukan Drummer + 2 Setelan Mayoret Royal Gold + Topi Shako',
    materialDetails: 'Kain Drill American High-Grade, Payet Emas Jacquard, Furing Katun Adem',
    sizes: 'S (8 pcs), M (10 pcs), L (6 pcs), Sepatu Boots size 37-41',
    finalPrice: 3800000,
    eventDate: '2024-08-17',
    status: 'Fitting Workshop',
    paymentStatus: 'DP 50% (Sisa Pelunasan H-1)',
    progress: 90,
  },
  {
    id: 'ORD-2024-003',
    spkNumber: 'SPK/MP/2024/083',
    customerName: 'SD Percobaan 2 Depok',
    productCategory: 'Alat Musik Drumband',
    specifications: 'Paket Drumband Cilik 16 Personil (Snare, Bass, Trio Tom, Bellyra, Cymbal)',
    materialDetails: 'Head Evans Hydraulic, Strap Kulit Tebal berbusa, Shell Kayu Lapis 7-ply',
    sizes: 'Ukuran Khusus Anak SD (Ringan & Anatomis)',
    finalPrice: 2400000,
    eventDate: '2024-08-18',
    status: 'Menunggu',
    paymentStatus: 'Menunggu SPK Resmi',
    progress: 25,
  },
  {
    id: 'ORD-2024-004',
    spkNumber: 'SPK/MP/2024/084',
    customerName: 'Korsik Pemkab Bantul',
    productCategory: 'Pengadaan & Sewa Korsik',
    specifications: '4 Marching Brass Cymbals 14" + 2 Bass Drum 24" + 12 Seragam Pasukan Dinas Upacara',
    materialDetails: 'Kuningan Solid B20, Tali Kulit Sapi Asli, Kain Wool Drill Beremblem',
    sizes: 'Ukuran Pasukan Dewasa (L & XL)',
    finalPrice: 5600000,
    eventDate: '2024-08-17',
    status: 'Siap Kirim',
    paymentStatus: 'Faktur APBD / e-Bilyet',
    progress: 100,
  },
];

export const SALES_TRANSACTIONS = [
  {
    id: 'INV-2024-0801',
    date: '2024-08-15',
    schoolName: 'SMAN 1 Sleman',
    description: 'Sewa Paket Marching Band Lengkap Parade 17 Agustus',
    method: 'Transfer BOS BPD DIY',
    subtotal: 4250000,
    tax: 0,
    total: 4250000,
    status: 'Lunas',
  },
  {
    id: 'INV-2024-0802',
    date: '2024-08-14',
    schoolName: 'SMP Muhammadiyah 2 Yogyakarta',
    description: 'Sewa 24 Kostum Pasukan + 2 Mayoret Royal Gold',
    method: 'Transfer Bank Mandiri',
    subtotal: 3800000,
    tax: 0,
    total: 3800000,
    status: 'DP 50%',
  },
  {
    id: 'INV-2024-0803',
    date: '2024-08-12',
    schoolName: 'Korsik Pemkab Bantul',
    description: 'Sewa & Fitting Seragam Korsik Upacara Bendera HUT RI',
    method: 'SP2D / Faktur Pajak Pemda',
    subtotal: 5600000,
    tax: 560000,
    total: 6160000,
    status: 'Lunas',
  },
  {
    id: 'INV-2024-0804',
    date: '2024-08-10',
    schoolName: 'MAN 1 Yogyakarta',
    description: 'Sewa 4 Snare High-Tension & 2 Bass Drum Parade',
    method: 'Kas Tunai Workshop',
    subtotal: 1850000,
    tax: 0,
    total: 1850000,
    status: 'Lunas',
  },
  {
    id: 'INV-2024-0805',
    date: '2024-08-08',
    schoolName: 'SD Percobaan 2 Depok',
    description: 'Booking Fee & Sewa Drumband Cilik 16 Personil',
    method: 'Transfer BOS BRI',
    subtotal: 2400000,
    tax: 0,
    total: 2400000,
    status: 'Lunas',
  },
];

