import React, { useEffect, useRef, useState } from 'react';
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
  MONTHLY_SALES_DATA,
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
  const notifRef = useRef(null);
  
  // Data States
  const [orders, setOrders] = useState(getAdminOrders);
  const [customers, setCustomers] = useState(CUSTOMER_PROFILES);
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

  useEffect(() => {
    if (!getToken()) return;
    Promise.allSettled([
      adminApi.getOrders({ limit: 50 }),
      adminApi.getCustomers({ limit: 50 }),
      adminApi.getPayments({ limit: 50 }),
    ]).then(([ordersRes, customersRes, paymentsRes]) => {
      if (ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value?.data) && ordersRes.value.data.length > 0) {
        setOrders(ordersRes.value.data.map(mapBackendOrderToAdminOrder));
      }
      if (customersRes.status === 'fulfilled' && Array.isArray(customersRes.value?.data) && customersRes.value.data.length > 0) {
        setCustomers(
          customersRes.value.data.map((c) => ({
            id: c.id,
            schoolName: c.institution_name || c.name,
            pic: c.name,
            phone: c.phone_wa || '-',
            address: c.address || '-',
            jenjang: 'Instansi / Sekolah',
            ordersCount: Number(c.orders_count || 0),
            totalSpent: Number(c.total_spent || 0),
          }))
        );
      }
      if (paymentsRes.status === 'fulfilled' && Array.isArray(paymentsRes.value?.data) && paymentsRes.value.data.length > 0) {
        setTransactions(
          paymentsRes.value.data.map((p) => ({
            id: `PAY-${p.id}`,
            date: p.paid_at ? p.paid_at.split('T')[0] : '-',
            schoolName: p.customer_name || p.order_code || 'Pelanggan',
            description: `Pembayaran ${p.payment_type?.toUpperCase() || ''} (${p.order_code || ''})`,
            method: p.method || 'transfer',
            subtotal: Number(p.amount || 0),
            tax: 0,
            total: Number(p.amount || 0),
            status: p.payment_type === 'pelunasan' ? 'Lunas' : 'DP 50%',
          }))
        );
      }
    });
  }, []);

  // Filters & Search
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerJenjang, setCustomerJenjang] = useState('semua');
  const [orderStatusFilter, setOrderStatusFilter] = useState('semua');
  const [orderSearch, setOrderSearch] = useState('');
  const [reportPeriod, setReportPeriod] = useState('tahun');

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

    const orderId = `ORD-2024-${String(orders.length + 1).padStart(3, '0')}`;
    const spkNum = `SPK/MP/2024/${String(orders.length + 80).padStart(3, '0')}`;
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
      id: `INV-2024-08${String(transactions.length + 1).padStart(2, '0')}`,
      date: new Date().toISOString().split('T')[0],
      schoolName: newOrder.customerName,
      description: newOrder.specifications || 'Pengadaan Unit Drumband & Busana',
      method: 'Transfer BOS / Rekening Sekolah',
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
    alert('Pesanan baru berhasil dicatat & masuk rekapitulasi omzet otomatis!');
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
    const matchStatus = orderStatusFilter === 'semua' || o.status === orderStatusFilter;
    const matchSearch =
      o.customerName.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.spkNumber.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.specifications.toLowerCase().includes(orderSearch.toLowerCase());
    return matchStatus && matchSearch;
  });

  const filteredCustomers = customers.filter((c) => {
    const matchJenjang = customerJenjang === 'semua' || c.jenjang === customerJenjang;
    const matchSearch =
      c.schoolName.toLowerCase().includes(customerSearch.toLowerCase()) ||
      c.pic.toLowerCase().includes(customerSearch.toLowerCase()) ||
      c.address.toLowerCase().includes(customerSearch.toLowerCase());
    return matchJenjang && matchSearch;
  });

  return (
    <div className="min-h-screen bg-[#f6f8fb] font-sans text-slate-800 selection:bg-amber-100 selection:text-amber-900">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-navy-700 bg-navy-900 py-5 text-white transition-all duration-300 lg:flex ${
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
      <div className={`flex min-h-screen flex-col transition-all duration-300 ${isSidebarOpen ? 'lg:pl-64' : 'lg:pl-20'}`}>
        {/* 1. TOP NAVBAR */}
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md sm:px-7">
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

        {/* 2. HEADER BANNER UTAMA */}
        <div className="w-full px-4 sm:px-7 pt-6 pb-2">
          <div className="w-full bg-[#071527] text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6 border-b-4 border-[#996515]">
            <div className="space-y-2 z-10 max-w-3xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold text-amber-300 bg-amber-500/20 border border-amber-400/30">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>SISI PEMILIK (DASHBOARD ADMIN)</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Dashboard Admin - Ibu Nur Herwiyanti
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Pusat kendali performa bisnis, data pemesan instansi/sekolah, pencatatan pesanan &amp; spesifikasi bahan, serta rekapitulasi omzet otomatis tanpa nota manual.
              </p>
            </div>

            {/* Floating Metric Card (Pesanan Aktif) */}
            <div className="bg-navy-800 border border-navy-700 rounded-2xl p-4 sm:p-5 flex items-center gap-4 min-w-[240px] z-10">
              <div className="w-12 h-12 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-bold shadow-md">
                <Package className="w-6 h-6 text-slate-950" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-white leading-tight">
                  {totalPesananAktif} Pesanan Aktif
                </div>
                <div className="text-xs text-amber-300/90 font-medium mt-0.5">
                  Sedang diproduksi &amp; disiapkan
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3. KONTEN MODUL TAB */}
        <main className="flex-1 w-full px-4 sm:px-7 py-6 space-y-6">

        {/* ========================================================
            TAB 1: RINGKASAN PERFORMA BISNIS (MAIN DASHBOARD)
           ======================================================== */}
        {activeTab === 'ringkasan' && (
          <div className="space-y-6 animate-fadeIn">
            
            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-500 font-semibold block">Total Omzet Usaha 2024</span>
                  <span className="text-xl sm:text-2xl font-black text-slate-900 mt-1 block">
                    {formatRupiah(totalOmzetTahunan)}
                  </span>
                  <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1 mt-1">
                    <TrendingUp className="w-3 h-3" /> +18.4% vs tahun lalu
                  </span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-amber-600" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-500 font-semibold block">Pesanan Aktif Diproduksi</span>
                  <span className="text-xl sm:text-2xl font-black text-slate-900 mt-1 block">
                    {totalPesananAktif} Kontingen
                  </span>
                  <span className="text-[11px] text-blue-600 font-bold flex items-center gap-1 mt-1">
                    <Clock className="w-3 h-3" /> Siap event 17 Agustus
                  </span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Package className="w-6 h-6 text-blue-600" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-500 font-semibold block">Total Pelanggan Terdaftar</span>
                  <span className="text-xl sm:text-2xl font-black text-slate-900 mt-1 block">
                    {customers.length} Sekolah
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium mt-1 block">
                    DIY &amp; Jawa Tengah
                  </span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Users className="w-6 h-6 text-emerald-600" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-500 font-semibold block">Unit Alat &amp; Kostum Tersewa</span>
                  <span className="text-xl sm:text-2xl font-black text-slate-900 mt-1 block">
                    148 Unit
                  </span>
                  <span className="text-[11px] text-purple-600 font-bold mt-1 block">
                    100% Lolos Uji QC
                  </span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Scissors className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </div>

            {/* Full-Width Visualisasi Grafik Penjualan Bulanan */}
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Visualisasi Grafik Penjualan Bulanan (2024)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tren perolehan omzet persewaan instrumen &amp; produksi kostum karnaval
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-lg">
                    Puncak: Agustus (HUT RI)
                  </span>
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
                  {MONTHLY_SALES_DATA.map((item, idx) => {
                    const heightPercent = Math.max(8, Math.round((item.omzet / 52000000) * 100));
                    const isPeak = item.month === 'Agu';
                    const shortMillion = `${(item.omzet / 1000000).toFixed(item.omzet % 1000000 === 0 ? 0 : 1)}jt`;

                    return (
                      <div key={idx} className="relative min-w-0 flex flex-col items-center justify-end h-full group">
                        {/* Tooltip on Hover (absolute so it never widens columns) */}
                        <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-20 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[10px] font-bold py-1.5 px-2.5 rounded-lg whitespace-nowrap shadow-lg text-center">
                          <div>{item.month}: {formatRupiah(item.omzet)}</div>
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
                  Bulan Event Karnaval Tertinggi
                </span>
                <span>Rata-rata Omzet: <strong>Rp 23.400.000 / Bulan</strong></span>
              </div>
            </div>

            {/* Status Pesanan Aktif Yang Sedang Diproduksi */}
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Jumlah Pesanan Aktif Yang Sedang Diproduksi
                  </h3>
                  <p className="text-xs text-slate-500">
                    Pantauan tahapan pemotongan kain, jahit seragam, dan tuning presisi alat musik
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('pesanan')}
                  className="text-xs font-bold text-amber-700 hover:underline flex items-center gap-1"
                >
                  <span>Lihat Semua Pesanan</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                {orders.map((ord) => (
                  <div key={ord.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-blue-900 bg-blue-100/70 px-2 py-0.5 rounded">
                            {ord.spkNumber}
                          </span>
                          <span className="text-xs font-extrabold text-slate-900">{ord.customerName}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 line-clamp-1">{ord.specifications}</p>
                      </div>
                      <span className="text-xs font-extrabold text-slate-900 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                        {formatRupiah(ord.finalPrice)}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>Tahap: <strong>{ord.status}</strong></span>
                        <span>{ord.progress}% Selesai</span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${ord.progress}%` }}
                          className="h-full bg-[#996515] rounded-full"
                        ></div>
                      </div>
                    </div>
                  </div>
                ))}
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
                  Profil Pemesan &amp; Pelanggan Instansi / Sekolah
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rekapitulasi riwayat kontak, alamat, penanggung jawab (PIC), dan riwayat pesanan sekolah yang pernah memesan.
                </p>
              </div>

              {/* Action */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => alert('Fitur tambah data pelanggan baru.')}
                  className="px-4 py-2 bg-[#0f2744] hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Data Sekolah</span>
                </button>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama sekolah, PIC, alamat..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none text-slate-800"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
                <span className="text-slate-500 font-semibold flex items-center gap-1 flex-shrink-0">
                  <Filter className="w-3.5 h-3.5" /> Jenjang:
                </span>
                {['semua', 'SD / MI', 'SMP / MTs', 'SMA / SMK', 'Korsik / Dinas'].map((j) => (
                  <button
                    key={j}
                    onClick={() => setCustomerJenjang(j)}
                    className={`px-3 py-1.5 rounded-lg font-bold capitalize transition-all flex-shrink-0 ${
                      customerJenjang === j
                        ? 'bg-[#0f2744] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {j}
                  </button>
                ))}
              </div>
            </div>

            {/* Customer Directory Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3.5 px-4">ID &amp; Nama Instansi</th>
                    <th className="py-3.5 px-4">Jenjang</th>
                    <th className="py-3.5 px-4">PIC / Penanggung Jawab</th>
                    <th className="py-3.5 px-4">Alamat Domisili</th>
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
                        <strong className="text-sm text-slate-900 block mt-0.5">{cust.schoolName}</strong>
                        <span className="text-[10px] text-emerald-600 font-semibold">{cust.status}</span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-800 rounded font-semibold text-[11px]">
                          {cust.jenjang}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <strong className="text-slate-900 block">{cust.pic}</strong>
                        <span className="text-slate-500 text-[11px] block">{cust.role}</span>
                        <span className="text-slate-600 font-mono text-[11px] block">{cust.phone}</span>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs text-slate-600 text-[11px]">
                        {cust.address}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-bold">
                          {cust.totalOrders}x Sewa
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
                          <button
                            onClick={() => alert(`Detail riwayat pemesanan untuk ${cust.schoolName}`)}
                            title="Lihat Detail Riwayat"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                          >
                            <Eye className="w-4 h-4" />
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
                <span>+ Catat Pesanan Baru / SPK</span>
              </button>
            </div>

            {/* Filter Pesanan */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari SPK, nama sekolah, rincian barang..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none text-slate-800 bg-white"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
                {['semua', 'Menunggu Persetujuan', 'Menunggu Pembayaran', 'Menunggu', 'Sedang Produksi', 'Fitting Workshop', 'Siap Kirim', 'Selesai'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setOrderStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-all flex-shrink-0 ${
                      orderStatusFilter === st
                        ? 'bg-[#0f2744] text-white shadow-2xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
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
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6 animate-fadeIn">
            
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
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-200 transition-colors flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4 text-slate-600" />
                  <span>Cetak Laporan</span>
                </button>

                <button
                  onClick={() => alert('Laporan penjualan otomatis diekspor ke format Excel / PDF.')}
                  className="px-4 py-2 bg-[#0f2744] hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Ekspor PDF / Excel</span>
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
                  Rincian Transaksi Penjualan &amp; Persewaan Terkini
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
                      <th className="py-3 px-4">Nama Sekolah / Instansi</th>
                      <th className="py-3 px-4">Deskripsi Pesanan</th>
                      <th className="py-3 px-4">Metode Pembayaran</th>
                      <th className="py-3 px-4 text-right">Nominal Final</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {transactions.map((trx) => (
                      <tr key={trx.id} className="hover:bg-slate-50 transition-colors">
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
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
                  Nama Instansi / Sekolah Pelanggan *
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

      {/* FOOTER BAWAH */}
      <footer className="py-6 px-6 text-center border-t border-slate-200 bg-white">
        <span className="text-[11px] font-mono tracking-widest text-slate-400 uppercase">
          MARCHING POSE &bull; SISI PEMILIK (DASHBOARD ADMIN - IBU NUR HERWIYANTI) &bull; SISTEM INTERNAL
        </span>
      </footer>

      {/* Floating AI Chatbot 24/7 (Owner Mode) */}
      <AiChatbot mode="owner" />

      </div>
    </div>
  );
}

