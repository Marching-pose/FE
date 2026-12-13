import React, { useEffect, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  ArrowLeft,
  LogOut,
  Music,
  TrendingUp,
  Package,
  Users,
  Calendar,
  DollarSign,
  Bell,
  Search,
  Filter,
  Plus,
  CheckCircle2,
  Clock,
  Printer,
  Download,
  Phone,
  MessageCircle,
  FileText,
  Scissors,
  Check,
  AlertCircle,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Eye,
  Menu,
  Trash2,
  X,
} from 'lucide-react';
import {
  AVAILABLE_YEARS,
  YEARLY_SALES_BY_YEAR,
  CUSTOMER_PROFILES,
} from '../data/adminData';
import {
  ORDERS_UPDATED_EVENT,
  approveSharedOrder,
  getAdminNotifications,
  getAdminOrders,
  getAdminTransactions,
  rejectSharedOrder,
  updateSharedOrderStatus,
} from '../data/orderStore';
import { WORKSHOP_INFO } from '../data/mockData';
import AiChatbot from './AiChatbot';
import { adminApi, getToken } from '../services/api';
import { mapBackendOrderToAdminOrder } from '../utils/mappers';

export default function AdminDashboard({ onNavigate, onLockPanel }) {
  const [activeTab, setActiveTab] = useState('ringkasan'); // 'ringkasan' | 'pelanggan' | 'pesanan' | 'rekapitulasi'
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [txPage, setTxPage] = useState(1);
  const [selectedYear, setSelectedYear] = useState(2025);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const notifRef = useRef(null);
  
  // Data States
  const CUSTOM_CUSTOMERS_KEY = 'marchingpose_admin_custom_customers_v1';
  const [orders, setOrders] = useState(getAdminOrders);
  const [customers, setCustomers] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CUSTOM_CUSTOMERS_KEY) || '[]');
      return Array.isArray(saved) && saved.length > 0 ? [...saved, ...CUSTOMER_PROFILES] : CUSTOMER_PROFILES;
    } catch {
      return CUSTOMER_PROFILES;
    }
  });
  const [transactions, setTransactions] = useState(getAdminTransactions);
  const [notifications, setNotifications] = useState(getAdminNotifications);
  const [priceDrafts, setPriceDrafts] = useState({});

  useEffect(() => {
    const syncStore = () => {
      setOrders(getAdminOrders());
      setTransactions(getAdminTransactions());
      setNotifications(getAdminNotifications());
    };
    window.addEventListener(ORDERS_UPDATED_EVENT, syncStore);
    window.addEventListener('storage', syncStore);
    return () => {
      window.removeEventListener(ORDERS_UPDATED_EVENT, syncStore);
      window.removeEventListener('storage', syncStore);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Portal Admin menggunakan data asli dari data_asli.csv (adminData.js) + pesanan baru lokal (orderStore)

  // Filters & Search
  const [customerSearch, setCustomerSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('Semua');
  const [orderSearch, setOrderSearch] = useState('');
  const [reportPeriod, setReportPeriod] = useState('tahun');

  // Modal / Form Tambah Pelanggan Baru
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    jenjang: 'Sekolah SMA',
    origin: 'D.I. Yogyakarta',
    phone: '',
    address: '',
    status: 'Aktif',
  });

  // Modal / Form Catat Pesanan Baru
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [newOrder, setNewOrder] = useState({
    customerName: '',
    productCategory: 'Paket Drumband & Kostum',
    specifications: '',
    materialDetails: 'Kain American Drill & Velvet Bridal',
    sizes: 'Mayoret S-L, Seragam M (20 pcs)',
    finalPrice: '',
    eventDate: '',
    status: 'Sedang Produksi',
    paymentStatus: 'DP 50%',
  });

  const formatRupiah = (number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(number);
  };

  // Calculations for Automated Sales Reports
  const totalOmzetTahunan = transactions.reduce((acc, curr) => acc + curr.total, 0);
  const totalPesananAktif = orders.filter((o) => o.status !== 'Selesai' && o.status !== 'Ditolak').length;
  const pendingApprovalCount = orders.filter((o) => o.status === 'Menunggu Persetujuan').length;
  const unreadNotifsCount = notifications.filter((n) => n.unread).length;

  const ADMIN_NAVIGATION = [
    { id: 'ringkasan', label: 'Ringkasan Bisnis', icon: TrendingUp },
    { id: 'pelanggan', label: 'Profil Pelanggan', icon: Users },
    {
      id: 'pesanan',
      label: 'Manajemen Pesanan',
      icon: Package,
      badge: pendingApprovalCount > 0 ? `${pendingApprovalCount} Baru` : null,
    },
    { id: 'rekapitulasi', label: 'Rekap Penjualan', icon: DollarSign },
  ];
  const activeNavIndex = Math.max(
    0,
    ADMIN_NAVIGATION.findIndex((item) => item.id === activeTab)
  );

  // Add New Order Handler
  const handleCreateOrder = (e) => {
    e.preventDefault();
    if (!newOrder.customerName || !newOrder.finalPrice) {
      alert('Mohon lengkapi nama pelanggan dan nominal harga final!');
      return;
    }

    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const orderId = `MP${randomNum}`;
    const spkNum = `SPK/${orderId}`;
    const created = {
      ...newOrder,
      id: orderId,
      spkNumber: spkNum,
      finalPrice: Number(newOrder.finalPrice),
      progress: 30,
    };

    setOrders([created, ...orders]);
    
    // Also record transaction automatically
    const newTrans = {
      id: `INV-${orderId}`,
      date: new Date().toISOString().split('T')[0],
      schoolName: newOrder.customerName,
      description: newOrder.specifications || 'Pengadaan Unit Drumband & Busana',
      method: 'Transfer Bank / QRIS',
      subtotal: Number(newOrder.finalPrice),
      tax: 0,
      total: Number(newOrder.finalPrice),
      status: newOrder.paymentStatus,
    };
    setTransactions([newTrans, ...transactions]);

    setIsOrderModalOpen(false);
    setNewOrder({
      customerName: '',
      productCategory: 'Paket Drumband & Kostum',
      specifications: '',
      materialDetails: 'Kain American Drill & Velvet Bridal',
      sizes: 'Mayoret S-L, Seragam M (20 pcs)',
      finalPrice: '',
      eventDate: '',
      status: 'Sedang Produksi',
      paymentStatus: 'DP 50%',
    });
    alert('Pesanan baru berhasil dicatat & masuk rekap omzet otomatis!');
  };

  const handleCreateCustomer = (e) => {
    e.preventDefault();
    const trimmedName = newCustomer.name.trim();
    const trimmedPhone = newCustomer.phone.trim();
    const trimmedAddress = newCustomer.address.trim();
    if (!trimmedName || !trimmedPhone || !trimmedAddress) return;

    const createdCustomer = {
      id: `CUST-${String(customers.length + 1).padStart(3, '0')}`,
      schoolName: trimmedName,
      jenjang: newCustomer.jenjang,
      pic: trimmedName,
      origin: newCustomer.origin.trim() || 'D.I. Yogyakarta',
      role: newCustomer.jenjang,
      phone: trimmedPhone,
      address: trimmedAddress,
      totalOrders: 0,
      totalSpent: 0,
      lastOrderDate: new Date().toISOString().slice(0, 10),
      status: newCustomer.status,
    };

    try {
      const existingCustom = JSON.parse(localStorage.getItem(CUSTOM_CUSTOMERS_KEY) || '[]');
      const nextCustom = [createdCustomer, ...(Array.isArray(existingCustom) ? existingCustom : [])];
      localStorage.setItem(CUSTOM_CUSTOMERS_KEY, JSON.stringify(nextCustom));
    } catch {
      // ignore storage errors
    }

    setCustomers((prev) => [createdCustomer, ...prev]);
    setIsCustomerModalOpen(false);
    setNewCustomer({
      name: '',
      jenjang: 'Sekolah SMA',
      origin: 'D.I. Yogyakarta',
      phone: '',
      address: '',
      status: 'Aktif',
    });
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    const target = orders.find((o) => o.id === orderId);
    const statusMap = {
      Menunggu: 'menunggu_dp',
      'Menunggu DP': 'menunggu_dp',
      'Sedang Produksi': 'dalam_produksi',
      'Fitting Workshop': 'dalam_produksi',
      'Siap Kirim': 'siap_kirim',
      Selesai: 'selesai',
      Dibatalkan: 'dibatalkan',
    };
    const backendStatus = statusMap[newStatus];
    if (getToken() && target?.backendId && backendStatus) {
      try {
        await adminApi.updateOrderStatus(target.backendId, { order_status: backendStatus });
      } catch (err) {
        alert(err.message || 'Gagal memperbarui status pesanan di server.');
        return;
      }
    } else if (target?.isCustomerOrder) {
      updateSharedOrderStatus(orderId, newStatus);
      setOrders(getAdminOrders());
      return;
    }

    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id === orderId) {
          let newProgress = ord.progress;
          if (newStatus === 'Menunggu' || newStatus === 'Menunggu DP') newProgress = 20;
          if (newStatus === 'Sedang Produksi') newProgress = 50;
          if (newStatus === 'Fitting Workshop') newProgress = 80;
          if (newStatus === 'Siap Kirim') newProgress = 95;
          if (newStatus === 'Selesai') newProgress = 100;
          return { ...ord, status: newStatus, progress: newProgress };
        }
        return ord;
      })
    );
  };

  const handleApproveCustomerOrder = (ord) => {
    const draftValue = priceDrafts[ord.id];
    const finalPriceToUse = draftValue !== undefined ? Number(draftValue) : Number(ord.finalPrice || 0);
    if (!finalPriceToUse || finalPriceToUse <= 0) {
      alert('Mohon masukkan nominal harga final (> 0) sebelum menyetujui pesanan.');
      return;
    }
    approveSharedOrder(ord.id, finalPriceToUse);
    setOrders(getAdminOrders());
  };

  const handleRejectCustomerOrder = (ord) => {
    rejectSharedOrder(ord.id, 'Pesanan ditolak oleh Admin Workshop.');
    setOrders(getAdminOrders());
  };

  const filteredOrders = orders.filter((o) => {
    const matchStatus =
      orderStatusFilter === 'Semua' ||
      orderStatusFilter === 'semua' ||
      (orderStatusFilter === 'Menunggu'
        ? o.status.toLowerCase().includes('menunggu')
        : o.status === orderStatusFilter);
    const matchSearch =
      o.customerName.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.spkNumber.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.specifications.toLowerCase().includes(orderSearch.toLowerCase());
    return matchStatus && matchSearch;
  });

  const filteredCustomers = customers.filter((c) => {
    const matchSearch =
      c.schoolName.toLowerCase().includes(customerSearch.toLowerCase()) ||
      c.pic.toLowerCase().includes(customerSearch.toLowerCase()) ||
      (c.origin || '').toLowerCase().includes(customerSearch.toLowerCase()) ||
      c.address.toLowerCase().includes(customerSearch.toLowerCase());
    return matchSearch;
  });

  const TX_PER_PAGE = 10;
  const totalTxPages = Math.max(1, Math.ceil(transactions.length / TX_PER_PAGE));
  const safeTxPage = Math.min(txPage, totalTxPages);
  const pageStartIdx = (safeTxPage - 1) * TX_PER_PAGE;
  const pageEndIdx = safeTxPage * TX_PER_PAGE;

  // Data Ringkasan Bisnis per Tahun (2025 - 2026) + sinkronisasi potongan data live
  const baseYearInfo = YEARLY_SALES_BY_YEAR[selectedYear] || YEARLY_SALES_BY_YEAR[2025] || Object.values(YEARLY_SALES_BY_YEAR)[0];
  const liveYearTransactions = transactions.filter((trx) => String(trx.date || '').startsWith(String(selectedYear)));
  const liveYearOrders = orders.filter((ord) => String(ord.eventDate || ord.date || '').includes(String(selectedYear)));

  const yearMonths = baseYearInfo.months.map((m, mIdx) => {
    const monthNum = String(mIdx + 1).padStart(2, '0');
    const prefix = `${selectedYear}-${monthNum}`;
    const extraTxOmzet = liveYearTransactions
      .filter((t) => !t.isHistorical && String(t.date || '').startsWith(prefix))
      .reduce((sum, t) => sum + Number(t.total || 0), 0);
    const extraOrdersCount = liveYearOrders.filter(
      (o) => !o.isHistorical && String(o.eventDate || '').startsWith(prefix)
    ).length;

    return {
      ...m,
      omzet: m.omzet + extraTxOmzet,
      orders: m.orders + extraOrdersCount,
    };
  });

  const yearTotalOmzet = yearMonths.reduce((sum, m) => sum + m.omzet, 0);
  const yearTotalOrders = yearMonths.reduce((sum, m) => sum + m.orders, 0);
  const yearAvgOmzet = Math.round(yearTotalOmzet / 12);
  const maxYearOmzet = Math.max(1, ...yearMonths.map((m) => m.omzet));
  const peakMonthObj = yearMonths.reduce(
    (best, cur) => (cur.omzet > best.omzet ? cur : best),
    yearMonths[0]
  );
  const yearCustomerCount = baseYearInfo.customersCount;
  const yearTopCustomers = baseYearInfo.topCustomers;
  const selectedYearIdx = AVAILABLE_YEARS.indexOf(selectedYear);

  const handleExportExcel = () => {
    const txRows = transactions.map((trx, index) => ({
      No: index + 1,
      'No. Invoice': trx.id,
      Tanggal: trx.date,
      'Nama Pemesan': trx.schoolName,
      'Deskripsi Pesanan': trx.description,
      'Keterangan Order': trx.method,
      'Nominal Final (Rp)': Number(trx.total || 0),
      Status: trx.status,
    }));

    const summaryRows = [
      { Keterangan: 'Total Omzet Transaksi', 'Nilai (Rp)': totalOmzetTahunan },
      { Keterangan: 'Estimasi Biaya Bahan & Servis (32%)', 'Nilai (Rp)': Math.round(totalOmzetTahunan * 0.32) },
      { Keterangan: 'Omzet Bersih Usaha / Net Profit (68%)', 'Nilai (Rp)': Math.round(totalOmzetTahunan * 0.68) },
      { Keterangan: 'Jumlah Transaksi Tercatat', 'Nilai (Rp)': transactions.length },
    ];

    const workbook = XLSX.utils.book_new();
    const txSheet = XLSX.utils.json_to_sheet(txRows);
    txSheet['!cols'] = [
      { wch: 5 },
      { wch: 18 },
      { wch: 13 },
      { wch: 28 },
      { wch: 42 },
      { wch: 24 },
      { wch: 18 },
      { wch: 14 },
    ];

    const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
    summarySheet['!cols'] = [{ wch: 38 }, { wch: 20 }];

    XLSX.utils.book_append_sheet(workbook, txSheet, 'Rincian Transaksi');
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Ringkasan Omzet');

    const dateTag = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `Rekapitulasi_Penjualan_Marching_Pose_${dateTag}.xlsx`);
  };

  return (
    <div className="min-h-screen bg-[#f6f8fb] print:bg-white font-sans text-slate-800 selection:bg-amber-100 selection:text-amber-900">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-navy-700 bg-navy-900 py-5 text-white transition-all duration-300 lg:flex print:hidden ${
          isSidebarOpen ? 'w-64 px-4' : 'w-20 px-3'
        }`}
      >
        <button
          type="button"
          onClick={() => setIsSidebarOpen((open) => !open)}
          aria-label={isSidebarOpen ? 'Tutup sidebar' : 'Buka sidebar'}
          title={isSidebarOpen ? 'Tutup sidebar' : 'Buka sidebar'}
          className="absolute -right-3 top-6 z-40 flex h-6 w-6 items-center justify-center rounded-full border border-gold-400 bg-gold-400 text-navy-900 shadow-sm transition hover:bg-gold-300"
        >
          {isSidebarOpen ? <ChevronLeft className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className={`mb-8 flex items-center gap-3 text-left ${isSidebarOpen ? 'px-2' : 'justify-center px-0'}`}
        >
          <img
            src="/logo.jpg"
            alt="Marching Pose"
            className="h-10 w-10 shrink-0 rounded-xl border-2 border-gold-400 object-cover"
          />
          {isSidebarOpen && (
            <span className="min-w-0">
              <strong className="block truncate text-sm font-extrabold text-white">Marching Pose</strong>
              <small className="block text-[10px] font-bold uppercase leading-tight tracking-wider text-gold-300">
                Portal Admin
                <span className="block">Yogyakarta</span>
              </small>
            </span>
          )}
        </button>

        {isSidebarOpen && (
          <p className="mb-2 px-3 text-[9px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
            Menu Admin
          </p>
        )}
        <nav className="relative flex flex-col gap-1.5">
          <span
            aria-hidden="true"
            style={{ transform: `translateY(calc(${activeNavIndex} * (2.5rem + 0.375rem)))` }}
            className="pointer-events-none absolute inset-x-0 top-0 h-10 rounded-xl bg-[#996515] shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
          {ADMIN_NAVIGATION.map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              type="button"
              title={!isSidebarOpen ? label : undefined}
              onClick={() => setActiveTab(id)}
              className={`relative z-10 flex h-10 w-full items-center rounded-xl text-left text-xs font-bold transition-colors duration-200 ${
                isSidebarOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
              } ${
                activeTab === id
                  ? 'text-white'
                  : 'text-slate-200 hover:bg-navy-800/70 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {isSidebarOpen && (
                <>
                  <span className="flex-1 truncate">{label}</span>
                  {badge && (
                    <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                      {badge}
                    </span>
                  )}
                </>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-auto pt-4">
          <div
            className={`flex items-center rounded-2xl border border-navy-700 bg-navy-800 ${
              isSidebarOpen ? 'gap-3 p-3' : 'flex-col gap-2 p-2'
            }`}
          >
            <div
              title={!isSidebarOpen ? 'Ibu Nur Herwiyanti (Pemilik)' : undefined}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-400 text-sm font-extrabold text-navy-900"
            >
              NH
            </div>
            {isSidebarOpen && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-extrabold text-white">Ibu Nur Herwiyanti</p>
                <p className="mt-0.5 truncate text-[10px] font-medium text-slate-300">Pemilik / Super Admin</p>
              </div>
            )}
            <button
              type="button"
              onClick={onLockPanel}
              aria-label="Kunci Panel"
              title="Kunci Panel"
              className="shrink-0 rounded-lg p-1.5 text-slate-300 transition hover:bg-rose-500/20 hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-slate-950/50 backdrop-blur-xs lg:hidden"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsMobileSidebarOpen(false);
          }}
        >
          <aside className="flex h-full w-64 flex-col border-r border-navy-700 bg-navy-900 px-4 py-5 text-white shadow-2xl">
            <div className="mb-6 flex items-center justify-between px-1">
              <div className="flex items-center gap-2.5">
                <img
                  src="/logo.jpg"
                  alt="Marching Pose"
                  className="h-9 w-9 rounded-xl border-2 border-gold-400 object-cover"
                />
                <span>
                  <strong className="block text-sm font-extrabold text-white">Marching Pose</strong>
                  <small className="block text-[9px] font-bold uppercase leading-tight tracking-wider text-gold-300">
                    Portal Admin
                    <span className="block">Yogyakarta</span>
                  </small>
                </span>
              </div>
              <button
                type="button"
                aria-label="Tutup menu"
                onClick={() => setIsMobileSidebarOpen(false)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-navy-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mb-2 px-3 text-[9px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
              Menu Admin
            </p>
            <nav className="relative flex flex-col gap-1.5">
              <span
                aria-hidden="true"
                style={{ transform: `translateY(calc(${activeNavIndex} * (2.5rem + 0.375rem)))` }}
                className="pointer-events-none absolute inset-x-0 top-0 h-10 rounded-xl bg-[#996515] shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              />
              {ADMIN_NAVIGATION.map(({ id, label, icon: Icon, badge }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveTab(id);
                    setIsMobileSidebarOpen(false);
                  }}
                  className={`relative z-10 flex h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-bold transition-colors duration-200 ${
                    activeTab === id
                      ? 'text-white'
                      : 'text-slate-200 hover:bg-navy-800/70 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1">{label}</span>
                  {badge && (
                    <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                      {badge}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            <div className="mt-auto pt-4">
              <div className="flex items-center gap-3 rounded-2xl border border-navy-700 bg-navy-800 p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-400 text-sm font-extrabold text-navy-900">
                  NH
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-white">Ibu Nur Herwiyanti</p>
                  <p className="mt-0.5 truncate text-[10px] font-medium text-slate-300">Pemilik / Super Admin</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileSidebarOpen(false);
                    onLockPanel();
                  }}
                  aria-label="Kunci Panel"
                  title="Kunci Panel"
                  className="shrink-0 rounded-lg p-1.5 text-slate-300 transition hover:bg-rose-500/20 hover:text-rose-300"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Wrapper shifted by Sidebar width */}
      <div className={`flex min-h-screen flex-col transition-all duration-300 print:pl-0 ${isSidebarOpen ? 'lg:pl-64' : 'lg:pl-20'}`}>
        {/* 1. TOP NAVBAR */}
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md sm:px-7 print:hidden">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(true)}
                aria-label="Buka menu sidebar"
                className="inline-flex rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 hover:text-navy-900 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div>
                <p className="text-[10px] font-semibold text-slate-400">
                  Portal Admin / {ADMIN_NAVIGATION.find((n) => n.id === activeTab)?.label}
                </p>
                <h2 className="truncate text-sm font-extrabold text-navy-900 sm:text-base">
                  Dashboard Admin &mdash; Ibu Nur Herwiyanti
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-slate-500" />
                <span className="hidden sm:inline">Kembali ke Beranda</span>
              </button>

              <button
                type="button"
                onClick={onLockPanel}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gold-200 bg-gold-50 px-3 py-1.5 text-xs font-bold text-[#996515] transition hover:bg-gold-100"
              >
                <LogOut className="h-3.5 w-3.5 rotate-180" />
                <span className="hidden sm:inline">Kunci Panel</span>
              </button>

              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setIsNotifOpen((open) => !open)}
                  aria-label="Notifikasi Pesanan"
                  className="relative rounded-xl border border-slate-200 bg-slate-50 p-2 text-navy-900 transition hover:bg-slate-100"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotifsCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-extrabold text-white">
                      {unreadNotifsCount}
                    </span>
                  )}
                </button>

                {isNotifOpen && (
                  <div className="absolute right-0 mt-2 z-50 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 bg-navy-900 px-4 py-3 text-white">
                      <div className="flex items-center gap-2">
                        <Bell className="h-4 w-4 text-gold-300" />
                        <h3 className="text-xs font-extrabold">Notifikasi Pesanan Masuk</h3>
                      </div>
                      <div className="flex items-center gap-2">
                        {unreadNotifsCount > 0 && (
                          <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                            {unreadNotifsCount} Baru
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="max-h-80 overflow-y-auto p-3 space-y-2.5 bg-slate-50/70">
                      {notifications.length > 0 ? (
                        notifications.map((notif) => (
                          <div
                            key={notif.id}
                            className={`p-3 rounded-xl border transition-all text-xs space-y-1 ${
                              notif.unread
                                ? 'bg-amber-50/80 border-amber-300'
                                : 'bg-white border-slate-200/80'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                                {notif.unread && <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span>}
                                {notif.title}
                              </span>
                              <span className="text-[10px] text-slate-400 shrink-0">{notif.time}</span>
                            </div>
                            <p className="text-slate-600 leading-relaxed text-[11px]">{notif.desc}</p>
                          </div>
                        ))
                      ) : (
                        <p className="py-6 text-center text-xs text-slate-400">Belum ada notifikasi.</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 bg-white px-4 py-2.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() =>
                          setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
                        }
                        className="font-bold text-[#996515] hover:underline"
                      >
                        Tandai semua dibaca
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('pesanan');
                          setIsNotifOpen(false);
                        }}
                        className="font-bold text-navy-900 hover:underline"
                      >
                        Buka Manajemen Pesanan &rarr;
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* 2. KONTEN MODUL TAB */}
        <main className="flex-1 w-full px-4 sm:px-7 py-6 space-y-6 print:p-0">

        {/* ========================================================
            TAB 1: RINGKASAN PERFORMA BISNIS (MAIN DASHBOARD)
           ======================================================== */}
        {activeTab === 'ringkasan' && (
          <div className="space-y-6 animate-fadeIn">
            
            {/* 3 Shortcut Cards matching Sidebar Menu: Profil Pelanggan, Manajemen Pesanan, Rekap Penjualan */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => setActiveTab('pelanggan')}
                className="w-full text-left bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between cursor-pointer transition-all hover:border-emerald-400 hover:shadow-md hover:-translate-y-0.5 group"
              >
                <div>
                  <span className="text-xs text-slate-500 font-semibold block">Profil Pelanggan</span>
                  <span className="text-xl sm:text-2xl font-black text-slate-900 mt-1 block">
                    {customers.length} Pelanggan
                  </span>
                  <span className="text-[11px] text-emerald-700 font-bold flex items-center gap-1 mt-1">
                    <span>Lihat data pemesan &amp; pelanggan</span>
                    <ChevronRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Users className="w-6 h-6 text-emerald-600" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('pesanan')}
                className="w-full text-left bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between cursor-pointer transition-all hover:border-blue-400 hover:shadow-md hover:-translate-y-0.5 group"
              >
                <div>
                  <span className="text-xs text-slate-500 font-semibold block">Manajemen Pesanan</span>
                  <span className="text-xl sm:text-2xl font-black text-slate-900 mt-1 block">
                    {orders.length} Total Pesanan
                  </span>
                  <span className="text-[11px] text-blue-700 font-bold flex items-center gap-1 mt-1">
                    <span>{totalPesananAktif} aktif &middot; {orders.length - totalPesananAktif} selesai</span>
                    <ChevronRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Package className="w-6 h-6 text-blue-600" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('rekapitulasi')}
                className="w-full text-left bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between cursor-pointer transition-all hover:border-amber-400 hover:shadow-md hover:-translate-y-0.5 group"
              >
                <div>
                  <span className="text-xs text-slate-500 font-semibold block">Rekap Penjualan</span>
                  <span className="text-xl sm:text-2xl font-black text-slate-900 mt-1 block">
                    {formatRupiah(totalOmzetTahunan)}
                  </span>
                  <span className="text-[11px] text-[#996515] font-bold flex items-center gap-1 mt-1">
                    <span>{transactions.length} transaksi &amp; laporan omzet</span>
                    <ChevronRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <DollarSign className="w-6 h-6 text-amber-600" />
                </div>
              </button>
            </div>

            {/* Full-Width Visualisasi Grafik Penjualan Bulanan Per Tahun (2015 - 2026) */}
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Visualisasi Grafik Penjualan Bulanan ({selectedYear})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Ringkasan hasil per bulan (Jan&ndash;Des) dari data asli Profil Pelanggan, Total Pesanan &amp; Rekap Penjualan (2025&ndash;2026).
                  </p>
                </div>

                {/* Year Dropdown Selector (2015 - 2026) */}
                <div className="flex items-center">
                  <select
                    aria-label="Pilih Tahun Grafik"
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="rounded-xl border border-navy-700 bg-navy-900 px-4 py-2 text-xs font-extrabold text-white outline-none cursor-pointer shadow-2xs"
                  >
                    {AVAILABLE_YEARS.map((yr) => (
                      <option key={yr} value={yr}>
                        Tahun {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 3 Potongan Data Tahun Terpilih: Profil Pelanggan, Total Pesanan, Rekap Penjualan */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                      Potongan Profil Pelanggan ({selectedYear})
                    </span>
                    <Users className="h-3.5 w-3.5 text-emerald-700" />
                  </div>
                  <p className="mt-1 text-base font-black text-emerald-950">{yearCustomerCount} Pelanggan</p>
                  <p className="mt-0.5 truncate text-[11px] text-emerald-800">
                    Aktif: {yearTopCustomers.join(', ')}
                  </p>
                </div>

                <div className="rounded-2xl border border-blue-200/80 bg-blue-50/60 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-800">
                      Potongan Total Pesanan ({selectedYear})
                    </span>
                    <Package className="h-3.5 w-3.5 text-blue-700" />
                  </div>
                  <p className="mt-1 text-base font-black text-blue-950">{yearTotalOrders} Pesanan Masuk</p>
                  <p className="mt-0.5 text-[11px] text-blue-800">
                    Puncak order: {peakMonthObj.month} ({peakMonthObj.orders} pesanan)
                  </p>
                </div>

                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/60 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-900">
                      Potongan Rekap Penjualan ({selectedYear})
                    </span>
                    <DollarSign className="h-3.5 w-3.5 text-[#996515]" />
                  </div>
                  <p className="mt-1 text-base font-black text-amber-950">{formatRupiah(yearTotalOmzet)}</p>
                  <p className="mt-0.5 text-[11px] text-amber-800">
                    Rata-rata: {formatRupiah(yearAvgOmzet)} / bulan
                  </p>
                </div>
              </div>

              {/* Bar Chart Visualization (12 Months Fit Cleanly) */}
              <div className="relative pt-8">
                {/* Subtle horizontal reference lines */}
                <div className="pointer-events-none absolute inset-x-0 top-8 bottom-7 flex flex-col justify-between">
                  <div className="border-b border-dashed border-slate-100" />
                  <div className="border-b border-dashed border-slate-100" />
                  <div className="border-b border-dashed border-slate-100" />
                  <div className="border-b border-slate-200" />
                </div>

                <div className="relative h-64 grid grid-cols-12 items-end gap-1.5 sm:gap-3 px-1 sm:px-2">
                  {yearMonths.map((item, idx) => {
                    const heightPercent = Math.max(8, Math.round((item.omzet / maxYearOmzet) * 100));
                    const isPeak = item.month === peakMonthObj.month;
                    const shortMillion = `${(item.omzet / 1000000).toFixed(item.omzet % 1000000 === 0 ? 0 : 1)}jt`;

                    return (
                      <div key={idx} className="relative min-w-0 flex flex-col items-center justify-end h-full group">
                        {/* Tooltip on Hover (absolute so it never widens columns) */}
                        <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-20 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[10px] font-bold py-1.5 px-2.5 rounded-lg whitespace-nowrap shadow-lg text-center">
                          <div>{item.month} {selectedYear}: {formatRupiah(item.omzet)}</div>
                          <div className="text-amber-400 font-normal">{item.orders} Pesanan</div>
                        </div>

                        {/* Bar + Compact Value */}
                        <div className="w-full flex-1 flex flex-col items-center justify-end gap-1">
                          <span className="hidden sm:block text-[9px] font-bold text-slate-400 group-hover:text-navy-900 transition-colors">
                            {shortMillion}
                          </span>
                          <div
                            style={{ height: `${heightPercent}%` }}
                            className={`w-full max-w-[44px] rounded-t-lg transition-all duration-300 ${
                              isPeak
                                ? 'bg-[#996515] shadow-md group-hover:bg-[#805310]'
                                : 'bg-[#234f8a] group-hover:bg-[#193963]'
                            }`}
                          ></div>
                        </div>

                        {/* Month Label */}
                        <span className={`mt-2 text-[10px] sm:text-[11px] font-bold ${isPeak ? 'text-[#996515] font-extrabold' : 'text-slate-500'}`}>
                          {item.month}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-3 border-t border-slate-100">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-[#996515]"></span>
                  Puncak Tertinggi {selectedYear}: {peakMonthObj.month} ({formatRupiah(peakMonthObj.omzet)})
                </span>
                <span>Rata-rata Omzet {selectedYear}: <strong>{formatRupiah(yearAvgOmzet)} / Bulan</strong></span>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 2: PROFIL PEMESAN & PELANGGAN
           ======================================================== */}
        {activeTab === 'pelanggan' && (
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6 animate-fadeIn">
            
            {/* Header Profil Pelanggan */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-200">
                  Basis Data Terpusat
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                  Profil Pelanggan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rekapitulasi riwayat kontak, asal daerah, alamat pengiriman, dan riwayat pesanan pelanggan.
                </p>
              </div>

              {/* Action */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCustomerModalOpen(true)}
                  className="px-4 py-2 bg-[#0f2744] hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Data Pelanggan</span>
                </button>
              </div>
            </div>

            {/* Search Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <div className="relative w-full sm:w-96">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama pemesan, asal daerah, alamat..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none text-slate-800"
                />
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {filteredCustomers.length} Pemesan Terdata
              </span>
            </div>

            {/* Customer Directory Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3.5 px-4">ID &amp; Nama Pemesan</th>
                    <th className="py-3.5 px-4">Asal Daerah &amp; Alamat</th>
                    <th className="py-3.5 px-4">Kontak</th>
                    <th className="py-3.5 px-4 text-center">Total Pesanan</th>
                    <th className="py-3.5 px-4 text-right">Total Transaksi</th>
                    <th className="py-3.5 px-4 text-center">Aksi Cepat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredCustomers.map((cust) => (
                    <tr key={cust.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-[10px] text-slate-400 block">{cust.id}</span>
                        <strong className="text-sm text-slate-900 block mt-0.5">{cust.pic || cust.schoolName}</strong>
                        <span className="text-[10px] text-emerald-600 font-semibold">{cust.status}</span>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs text-slate-600 text-[11px]">
                        <span className="font-bold text-slate-800 block">{cust.origin || 'Yogyakarta & Sekitarnya'}</span>
                        <span>{cust.address}</span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="text-slate-700 font-mono text-[11px] font-semibold flex items-center gap-1">
                          <Phone className="w-3 h-3 text-emerald-600" /> {cust.phone}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-bold">
                          {cust.totalOrders}x Pesanan
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right font-extrabold text-slate-900">
                        {formatRupiah(cust.totalSpent)}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              const msg = encodeURIComponent(`Halo ${cust.pic} dari ${cust.schoolName}, kami dari Marching Pose (Ibu Nur Herwiyanti).`);
                              window.open(`https://wa.me/62${cust.phone.replace(/[^0-9]/g, '').slice(1)}?text=${msg}`, '_blank');
                            }}
                            title="Hubungi WhatsApp"
                            className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors"
                          >
                            <MessageCircle className="w-4 h-4 fill-emerald-600" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
        )}

        {/* ========================================================
            TAB 3: PENCATATAN & MANAJEMEN PESANAN
           ======================================================== */}
        {activeTab === 'pesanan' && (
          <div className="space-y-6 animate-fadeIn">
            
            {/* Header Manajemen Pesanan */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-200">
                  Formulir Spesifikasi &amp; Produksi
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                  Pencatatan &amp; Manajemen Pesanan Pelanggan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Input spesifikasi produk, detail bahan jahit &amp; instrumen, ukuran personel, dan nominal harga final yang disepakati.
                </p>
              </div>

              <button
                onClick={() => setIsOrderModalOpen(true)}
                className="px-5 py-2.5 bg-[#996515] hover:bg-[#7c5010] text-white text-xs sm:text-sm font-bold uppercase tracking-wider rounded-xl shadow-md flex items-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Catat Pesanan Baru / SPK</span>
              </button>
            </div>

            {/* Filter Pesanan */}
            <div className="flex flex-col sm:flex-row items-center gap-3 text-xs w-full">
              <div className="relative w-full sm:flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari SPK, nama pemesan, rincian barang..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none text-slate-800 bg-white"
                />
              </div>

              <div className="w-full sm:w-64">
                <select
                  aria-label="Filter Status Pesanan"
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                >
                  {[
                    'Semua',
                    'Menunggu',
                    'Menunggu Persetujuan',
                    'Menunggu Pembayaran',
                    'Sedang Produksi',
                    'Fitting Workshop',
                    'Siap Kirim',
                    'Selesai',
                  ].map((st) => (
                    <option key={st} value={st}>
                      Status: {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Daftar Rincian Pesanan */}
            <div className="grid grid-cols-1 gap-4">
              {filteredOrders.map((ord) => (
                <div
                  key={ord.id}
                  className={`bg-white p-5 sm:p-6 rounded-3xl border shadow-sm hover:border-amber-400 transition-all space-y-4 ${
                    ord.status === 'Menunggu Persetujuan'
                      ? 'border-amber-400 ring-2 ring-amber-100'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 px-2.5 py-1 rounded border border-blue-200">
                        {ord.spkNumber}
                      </span>
                      {ord.isCustomerOrder && (
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                          Pesanan Pelanggan
                        </span>
                      )}
                      <h3 className="text-base font-extrabold text-slate-900">
                        {ord.customerName}
                      </h3>
                      <span className="text-xs text-slate-400">&bull; Event: {ord.eventDate}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {ord.status === 'Menunggu Persetujuan' ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold text-slate-500 uppercase">Harga Final (Rp):</span>
                            <input
                              type="number"
                              min="0"
                              value={priceDrafts[ord.id] !== undefined ? priceDrafts[ord.id] : ord.finalPrice || ''}
                              onChange={(e) =>
                                setPriceDrafts((prev) => ({ ...prev, [ord.id]: e.target.value }))
                              }
                              placeholder="Masukkan harga"
                              className="w-36 px-2.5 py-1.5 text-xs font-bold border border-amber-300 rounded-xl bg-amber-50/50 text-slate-900 outline-none focus:ring-2 focus:ring-amber-500"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleApproveCustomerOrder(ord)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition"
                          >
                            <Check className="w-3.5 h-3.5" /> Setujui Pesanan
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRejectCustomerOrder(ord)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition"
                          >
                            Tolak
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="text-right">
                            <span className="text-[10px] text-slate-400 block uppercase">Harga Final Disepakati</span>
                            <strong className="text-base font-black text-amber-900">
                              {formatRupiah(ord.finalPrice)}
                            </strong>
                          </div>

                          {/* Dropdown status update */}
                          <select
                            value={ord.status}
                            onChange={(e) => handleUpdateOrderStatus(ord.id, e.target.value)}
                            className="text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                          >
                            {ord.isCustomerOrder && (
                              <>
                                <option value="Menunggu Persetujuan">Menunggu Persetujuan</option>
                                <option value="Menunggu Pembayaran">Menunggu Pembayaran</option>
                              </>
                            )}
                            <option value="Menunggu">Menunggu</option>
                            <option value="Sedang Produksi">Sedang Produksi</option>
                            <option value="Fitting Workshop">Fitting Workshop</option>
                            <option value="Siap Kirim">Siap Kirim</option>
                            <option value="Selesai">Selesai</option>
                          </select>
                        </>
                      )}
                    </div>
                  </div>

                  {/* 3 Detail Boxes: Spesifikasi, Detail Bahan, Ukuran */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Spesifikasi Produk
                      </span>
                      <p className="text-slate-800 font-semibold leading-relaxed">
                        {ord.specifications}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Detail Bahan &amp; Material
                      </span>
                      <p className="text-slate-800 leading-relaxed">
                        {ord.materialDetails}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Ukuran Personil &amp; Status Pembayaran
                      </span>
                      <p className="text-slate-800 leading-relaxed">
                        {ord.sizes}
                      </p>
                      <span className="inline-block text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded mt-1 border border-emerald-200">
                        {ord.paymentStatus}
                      </span>
                    </div>
                  </div>

                  {/* Progress Indicator */}
                  <div className="flex items-center gap-3 pt-1">
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/60">
                      <div
                        style={{ width: `${ord.progress}%` }}
                        className="h-full bg-[#996515] rounded-full"
                      ></div>
                    </div>
                    <span className="text-xs font-bold text-slate-600">{ord.progress}% Rampung</span>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* ========================================================
            TAB 4: REKAPITULASI PENJUALAN OTOMATIS (SALES REPORTS)
           ======================================================== */}
        {activeTab === 'rekapitulasi' && (
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6 animate-fadeIn print:border-0 print:shadow-none print:p-2">
            
            {/* Header Rekapitulasi */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                  Laporan Keuangan Otomatis
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                  Rekapitulasi Penjualan &amp; Omzet Usaha Otomatis
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Laporan transaksi dan perhitungan omzet usaha secara otomatis tanpa perlu rekap nota kertas manual.
                </p>
              </div>

              {/* Action Buttons: Cetak & Ekspor */}
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-200 transition-colors flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4 text-slate-600" />
                  <span>Cetak Laporan</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Ekspor Excel (.xlsx)</span>
                </button>
              </div>
            </div>

            {/* Financial Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200/80">
                <span className="text-xs text-amber-900/70 font-semibold block uppercase">Total Omzet Transaksi</span>
                <span className="text-2xl font-black text-amber-950 mt-1 block">
                  {formatRupiah(totalOmzetTahunan)}
                </span>
                <span className="text-[11px] text-amber-800 mt-1 block">Tercatat di sistem database</span>
              </div>

              <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-200/80">
                <span className="text-xs text-blue-900/70 font-semibold block uppercase">Estimasi Biaya Bahan &amp; Servis</span>
                <span className="text-2xl font-black text-blue-950 mt-1 block">
                  {formatRupiah(totalOmzetTahunan * 0.32)}
                </span>
                <span className="text-[11px] text-blue-800 mt-1 block">Kain drill, sparepart head &amp; mallets</span>
              </div>

              <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
                <span className="text-xs text-emerald-900/70 font-semibold block uppercase">Omzet Bersih Usaha (Net Profit)</span>
                <span className="text-2xl font-black text-emerald-950 mt-1 block">
                  {formatRupiah(totalOmzetTahunan * 0.68)}
                </span>
                <span className="text-[11px] text-emerald-800 font-bold mt-1 block">Otomatis dihitung sistem</span>
              </div>
            </div>

            {/* Transactions Table */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Rincian Transaksi Penjualan Terkini
                </h3>
                <span className="text-xs text-slate-500">
                  {transactions.length} Transaksi Tercatat
                </span>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">No. Invoice</th>
                      <th className="py-3 px-4">Tanggal</th>
                      <th className="py-3 px-4">Nama Pemesan</th>
                      <th className="py-3 px-4">Deskripsi Pesanan</th>
                      <th className="py-3 px-4">Keterangan Order</th>
                      <th className="py-3 px-4 text-right">Nominal Final</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-center print:hidden">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {transactions.map((trx, idx) => {
                      const isOnCurrentPage = idx >= pageStartIdx && idx < pageEndIdx;
                      return (
                      <tr
                        key={trx.id}
                        className={`hover:bg-slate-50 transition-colors ${
                          isOnCurrentPage ? '' : 'hidden print:table-row'
                        }`}
                      >
                        <td className="py-3 px-4 font-mono font-bold text-blue-900">
                          {trx.id}
                        </td>
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                          {trx.date}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {trx.schoolName}
                        </td>
                        <td className="py-3 px-4 text-slate-600 max-w-xs">
                          {trx.description}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                            {trx.method}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-black text-slate-900">
                          {formatRupiah(trx.total)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            trx.status.includes('Lunas')
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}>
                            {trx.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => setSelectedTransaction(trx)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-navy-900 transition hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5 text-amber-600" />
                            <span>Detail</span>
                          </button>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls (10 data per halaman) */}
              {transactions.length > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs print:hidden">
                  <p className="text-slate-500">
                    Menampilkan{' '}
                    <strong className="text-slate-800">
                      {(safeTxPage - 1) * TX_PER_PAGE + 1}&ndash;
                      {Math.min(safeTxPage * TX_PER_PAGE, transactions.length)}
                    </strong>{' '}
                    dari <strong className="text-slate-800">{transactions.length}</strong> transaksi (10 per halaman)
                  </p>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safeTxPage <= 1}
                      onClick={() => setTxPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Sebelumnya
                    </button>

                    {Array.from({ length: totalTxPages }, (_, idx) => idx + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setTxPage(pageNum)}
                        className={`w-8 h-8 rounded-lg font-bold transition ${
                          safeTxPage === pageNum
                            ? 'bg-navy-900 text-white shadow-2xs'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={safeTxPage >= totalTxPages}
                      onClick={() => setTxPage((p) => Math.min(totalTxPages, p + 1))}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Berikutnya
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        )}

      </main>

      {/* 5. MODAL FORM: CATAT PESANAN BARU (MANAJEMEN SPESIFIKASI) */}
      {isOrderModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fadeIn">
          <div className="relative bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
            
            {/* Modal Header */}
            <div className="bg-[#0f2744] text-white p-6 sm:p-7 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                  Formulir Input Spesifikasi Produk &amp; Bahan
                </span>
                <h3 className="text-lg font-black text-white mt-0.5">
                  Catat Pesanan &amp; Kesepakatan Harga Baru
                </h3>
              </div>
              <button
                onClick={() => setIsOrderModalOpen(false)}
                className="p-2 rounded-full hover:bg-white/10 text-slate-300 hover:text-white"
              >
                &times;
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleCreateOrder} className="p-6 sm:p-8 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Pemesan *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: SMAN 2 Sleman / Korsik Pemkab"
                  value={newOrder.customerName}
                  onChange={(e) => setNewOrder({ ...newOrder, customerName: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kategori Pesanan
                  </label>
                  <select
                    value={newOrder.productCategory}
                    onChange={(e) => setNewOrder({ ...newOrder, productCategory: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                  >
                    <option value="Paket Drumband & Kostum">Paket Komplit (Alat + Seragam)</option>
                    <option value="Alat Musik Drumband">Hanya Alat Musik Marching Band</option>
                    <option value="Kostum & Seragam Pasukan">Hanya Kostum &amp; Seragam Mayoret</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tanggal Rencana Acara / Event
                  </label>
                  <input
                    type="date"
                    value={newOrder.eventDate}
                    onChange={(e) => setNewOrder({ ...newOrder, eventDate: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Spesifikasi Produk (Rincian Unit) *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Contoh: 6 Snare High-Tension 14 Inch, 2 Bass Drum 20 Inch, 4 Bell Lyra 30 nada..."
                  value={newOrder.specifications}
                  onChange={(e) => setNewOrder({ ...newOrder, specifications: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Detail Bahan / Material
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Kain American Drill, Head Remo, Velvet Bridal"
                    value={newOrder.materialDetails}
                    onChange={(e) => setNewOrder({ ...newOrder, materialDetails: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ukuran Personel / Kontingen
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Mayoret Size M, Pasukan S (10), M (10)"
                    value={newOrder.sizes}
                    onChange={(e) => setNewOrder({ ...newOrder, sizes: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nominal Harga Final Disepakati (Rp) *
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="Contoh: 4500000"
                    value={newOrder.finalPrice}
                    onChange={(e) => setNewOrder({ ...newOrder, finalPrice: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Status Pembayaran
                  </label>
                  <select
                    value={newOrder.paymentStatus}
                    onChange={(e) => setNewOrder({ ...newOrder, paymentStatus: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                  >
                    <option value="DP 50%">DP 50%</option>
                    <option value="Lunas SPK BOS">Lunas SPK BOS</option>
                    <option value="Faktur APBD / e-Bilyet">Faktur APBD / e-Bilyet</option>
                    <option value="Menunggu SPK">Menunggu SPK</option>
                  </select>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsOrderModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#0f2744] hover:bg-slate-900 text-white font-bold shadow-md"
                >
                  Simpan &amp; Masukkan ke Rekapitulasi
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* 5B. MODAL TAMBAH DATA PELANGGAN BARU */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10 rounded-t-3xl">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  Basis Data Pelanggan
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 mt-1">
                  Tambah Data Pelanggan Baru
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCustomerModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomer} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Pelanggan / Sekolah / Instansi *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Budi Santoso (SMAN 1 Yogyakarta)"
                  value={newCustomer.name}
                  onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kategori Pelanggan
                  </label>
                  <select
                    value={newCustomer.jenjang}
                    onChange={(e) => setNewCustomer({ ...newCustomer, jenjang: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                  >
                    <option value="Sekolah TK">Sekolah TK</option>
                    <option value="Sekolah SD">Sekolah SD</option>
                    <option value="Sekolah SMP">Sekolah SMP</option>
                    <option value="Sekolah SMA">Sekolah SMA</option>
                    <option value="Sekolah SMK">Sekolah SMK</option>
                    <option value="Sekolah Kedinasan / Taruna">Sekolah Kedinasan / Taruna</option>
                    <option value="Umum / Komunitas">Umum / Komunitas</option>
                    <option value="Toko Alat Musik">Toko Alat Musik</option>
                    <option value="Instansi Pemerintahan">Instansi Pemerintahan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Asal Daerah / Wilayah *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: D.I. Yogyakarta / Jawa Non-DIY"
                    value={newCustomer.origin}
                    onChange={(e) => setNewCustomer({ ...newCustomer, origin: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nomor WhatsApp / HP *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="Contoh: 081234567890"
                    value={newCustomer.phone}
                    onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Status Pelanggan
                  </label>
                  <select
                    value={newCustomer.status}
                    onChange={(e) => setNewCustomer({ ...newCustomer, status: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Aktif / Prioritas">Aktif / Prioritas</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Alamat Lengkap *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Contoh: Jl. Ringroad Selatan No. 88, Sewon, Bantul, D.I. Yogyakarta"
                  value={newCustomer.address}
                  onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none resize-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCustomerModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#0f2744] hover:bg-slate-900 text-white font-bold shadow-md"
                >
                  Simpan Pelanggan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. MODAL DETAIL TRANSAKSI */}
      {selectedTransaction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs print:hidden"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedTransaction(null);
          }}
        >
          <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#071527] px-6 py-4 text-white border-b-2 border-[#996515]">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-gold-300">
                  Detail Rincian Transaksi
                </p>
                <h3 className="mt-0.5 font-mono text-sm font-extrabold">
                  {selectedTransaction.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTransaction(null)}
                aria-label="Tutup detail transaksi"
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-xs">
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400">
                    Nama Pemesan
                  </span>
                  <strong className="mt-0.5 block text-sm font-extrabold text-slate-900">
                    {selectedTransaction.schoolName}
                  </strong>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
                    selectedTransaction.status.includes('Lunas')
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border border-amber-200 bg-amber-50 text-amber-700'
                  }`}
                >
                  {selectedTransaction.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <span className="block text-[10px] font-bold uppercase text-slate-400">
                    Tanggal Transaksi
                  </span>
                  <span className="mt-1 block font-bold text-slate-800">
                    {selectedTransaction.date}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <span className="block text-[10px] font-bold uppercase text-slate-400">
                    Keterangan Order
                  </span>
                  <span className="mt-1 block font-bold text-slate-800">
                    {selectedTransaction.method}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <span className="block text-[10px] font-bold uppercase text-slate-400">
                  Deskripsi Pesanan
                </span>
                <p className="mt-1 leading-relaxed font-medium text-slate-700">
                  {selectedTransaction.description}
                </p>
              </div>

              <div className="space-y-2 rounded-2xl border border-amber-200/80 bg-amber-50/60 p-4">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-bold text-slate-800">
                    {formatRupiah(selectedTransaction.subtotal ?? selectedTransaction.total)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>Pajak</span>
                  <span className="font-bold text-slate-800">
                    {formatRupiah(selectedTransaction.tax || 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-amber-200 pt-2 text-sm font-black text-navy-900">
                  <span>Nominal Final</span>
                  <span className="text-[#996515]">
                    {formatRupiah(selectedTransaction.total)}
                  </span>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedTransaction(null)}
                  className="rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-navy-800"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER BAWAH */}
      <footer className="py-6 px-6 text-center border-t border-slate-200 bg-white print:hidden">
        <span className="text-[11px] font-mono tracking-widest text-slate-400 uppercase">
          MARCHING POSE &bull; SISI PEMILIK (DASHBOARD ADMIN - IBU NUR HERWIYANTI) &bull; SISTEM INTERNAL
        </span>
      </footer>

      {/* Floating AI Chatbot 24/7 (Owner Mode) */}
      <div className="print:hidden">
        <AiChatbot mode="owner" />
      </div>

      </div>
    </div>
  );
}

