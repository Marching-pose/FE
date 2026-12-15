import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  ArrowLeft,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  DollarSign,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Globe,
  Layers,
  Loader2,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquareText,
  Package,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Repeat2,
  Search,
  Star,
  Trash2,
  TrendingUp,
  Trophy,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { CATALOG_CATEGORIES, PRODUCTS, WORKSHOP_INFO } from '../data/mockData';
import { useLanguage } from '../context/LanguageContext';
import AiChatbot from './AiChatbot';
import AdminCatalogTab from './AdminCatalogTab';
import AdminChatbotLogsTab from './AdminChatbotLogsTab';
import AdminImportModal from './AdminImportModal';
import AdminTestimonialsTab from './AdminTestimonialsTab';
import PaginationBar from './PaginationBar';
import CustomSelect from './CustomSelect';
import { adminApi, catalogApi, getToken, storeApi } from '../services/api';
import {
  ORDER_STATUS_LABEL,
  mapBackendCustomerToAdminCustomer,
  mapBackendOrderToAdminOrder,
  mapBackendPaymentToTransaction,
  mapBackendProduct,
} from '../utils/mappers';
import { INDONESIA_PROVINCES, formatApiError } from '../utils/upload';

const MONTH_NAMES_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const ORDER_STATUS_OPTIONS = [
  { value: 'menunggu_dp', label: 'Menunggu DP', dotClass: 'bg-amber-500' },
  { value: 'dalam_produksi', label: 'Dalam Produksi', dotClass: 'bg-blue-500' },
  { value: 'siap_kirim', label: 'Siap Kirim', dotClass: 'bg-indigo-500' },
  { value: 'selesai', label: 'Selesai', dotClass: 'bg-emerald-500' },
  { value: 'dibatalkan', label: 'Dibatalkan', dotClass: 'bg-rose-500' },
];

const PAYMENT_TYPE_OPTIONS = [
  { value: 'dp', label: 'DP (Pembayaran Awal)' },
  { value: 'pelunasan', label: 'Pelunasan' },
  { value: 'tambahan', label: 'Pembayaran Tambahan' },
];

const PAYMENT_METHOD_OPTIONS = [
  { value: 'transfer', label: 'Transfer Bank' },
  { value: 'qris', label: 'QRIS' },
  { value: 'tunai', label: 'Tunai' },
  { value: 'lainnya', label: 'Lainnya' },
];

const isOrderLockedStatus = (status) =>
  ['siap_kirim', 'selesai', 'dibatalkan'].includes(status);

function mapOrderItemsToEditable(items = []) {
  return (Array.isArray(items) ? items : []).map((it) => ({
    product_id: it.product_id ? String(it.product_id) : '',
    quantity: Number(it.quantity || 1),
    unit_price:
      it.unit_price_snapshot !== null && it.unit_price_snapshot !== undefined
        ? String(it.unit_price_snapshot)
        : '',
    material_spec: it.material_spec || '',
    size_spec: it.size_spec || '',
    customer_notes: it.customer_notes || '',
  }));
}

const formatRupiah = (number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(number || 0));

function formatWaLink(phone, message) {
  const raw = String(phone || '').trim();
  if (!raw || /x/i.test(raw)) return null;
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits.length < 9) return null;
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

function normalizeTrendEntries(rawTrend) {
  const arr = Array.isArray(rawTrend)
    ? rawTrend
    : Array.isArray(rawTrend?.trend)
      ? rawTrend.trend
      : Array.isArray(rawTrend?.items)
        ? rawTrend.items
        : [];
  return arr
    .map((entry) => {
      const period = String(entry.period || entry.month || entry.label || entry.date || '');
      const omzet = Number(entry.total_revenue ?? entry.revenue ?? entry.omzet ?? entry.total_sales ?? entry.total ?? 0);
      const ordersCount = Number(entry.orders_count ?? entry.total_orders ?? entry.orders ?? entry.count ?? 0);
      return { period, omzet, ordersCount };
    })
    .filter((e) => e.period);
}

function normalizeTopProducts(rawTop) {
  const arr = Array.isArray(rawTop)
    ? rawTop
    : Array.isArray(rawTop?.products)
      ? rawTop.products
      : Array.isArray(rawTop?.items)
        ? rawTop.items
        : [];
  return arr.map((p, idx) => ({
    id: p.product_id ?? p.id ?? idx,
    name: p.product_name ?? p.name ?? p.product_name_snapshot ?? 'Produk',
    quantity: Number(p.total_quantity ?? p.quantity ?? p.sold_qty ?? 0),
    revenue: Number(p.total_value ?? p.total_revenue ?? p.revenue ?? p.total_amount ?? 0),
  }));
}

async function fetchAllPages(fetcher, baseParams = {}, { maxPages = 30, concurrency = 4 } = {}) {
  const limit = Number(baseParams.limit || 100);
  const firstRes = await fetcher({ ...baseParams, page: 1, limit });
  const firstItems = Array.isArray(firstRes?.data) ? firstRes.data : [];
  const meta = firstRes?.meta || {};
  const totalPagesRaw =
    Number(meta.total_pages) ||
    (Number(meta.total) > 0 ? Math.ceil(Number(meta.total) / limit) : 1);
  const totalPages = Math.min(Math.max(1, totalPagesRaw), maxPages);

  if (totalPages <= 1) {
    return { data: firstItems, meta };
  }

  const allItems = [...firstItems];
  for (let p = 2; p <= totalPages; p += concurrency) {
    const batch = [];
    for (let page = p; page < p + concurrency && page <= totalPages; page += 1) {
      batch.push(fetcher({ ...baseParams, page, limit }));
    }
    const results = await Promise.allSettled(batch);
    results.forEach((res) => {
      if (res.status === 'fulfilled' && Array.isArray(res.value?.data)) {
        allItems.push(...res.value.data);
      }
    });
  }

  return { data: allItems, meta };
}

export default function AdminDashboard({
  onNavigate,
  onLockPanel,
  storeInfo = WORKSHOP_INFO,
  onCatalogUpdated,
}) {
  const [activeTab, setActiveTab] = useState('ringkasan'); // 'ringkasan' | 'pelanggan' | 'katalog' | 'pesanan' | 'rekapitulasi' | 'chatbot-logs'
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifsCount, setUnreadNotifsCount] = useState(0);
  const [isMarkingAllNotifs, setIsMarkingAllNotifs] = useState(false);
  const [txPage, setTxPage] = useState(1);
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const { lang, setLang, t } = useLanguage();
  const ta = t.admin;
  const statusLabels = t.customer.statusLabels;
  const notifRef = useRef(null);
  const [showLockConfirm, setShowLockConfirm] = useState(false);

  // Live BE Data States
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [healthStatus, setHealthStatus] = useState(null);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [salesSummary, setSalesSummary] = useState(null);
  const [salesTrendRaw, setSalesTrendRaw] = useState([]);
  const [topProductsRaw, setTopProductsRaw] = useState([]);
  const [topProductsBy, setTopProductsBy] = useState('quantity');
  const [isLoadingTopProducts, setIsLoadingTopProducts] = useState(false);
  const [reportsRefreshTick, setReportsRefreshTick] = useState(0);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [catalogProducts, setCatalogProducts] = useState(PRODUCTS);
  const [categories, setCategories] = useState(CATALOG_CATEGORIES);
  const [detailCustomer, setDetailCustomer] = useState(null);
  const [isLoadingCustomerDetail, setIsLoadingCustomerDetail] = useState(false);
  const [repeatingOrderId, setRepeatingOrderId] = useState(null);
  const [importEntity, setImportEntity] = useState(null);

  // Filters & Search
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerPage, setCustomerPage] = useState(1);
  const [orderStatusFilter, setOrderStatusFilter] = useState('Semua');
  const [orderSearch, setOrderSearch] = useState('');
  const [ordersPage, setOrdersPage] = useState(1);
  const [expandedOrderIds, setExpandedOrderIds] = useState({});

  const toggleOrderExpanded = (orderId) => {
    setExpandedOrderIds((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  // Modal Tambah / Edit Pelanggan
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [customerForm, setCustomerForm] = useState({
    name: '',
    email: '',
    phone_wa: '',
    institution_name: '',
    address: '',
    is_active: true,
  });
  const [isSavingCustomer, setIsSavingCustomer] = useState(false);

  // Modal Catat Pesanan Baru (POST /admin/orders)
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [newOrderForm, setNewOrderForm] = useState({
    customer_id: '',
    shipping_province: 'D.I. Yogyakarta',
    shipping_address: '',
    payment_scheme: 'dp_50',
    admin_notes: '',
    items: [
      {
        product_id: '',
        quantity: 1,
        unit_price: '',
        material_spec: '',
        size_spec: '',
        customer_notes: '',
      },
    ],
  });
  const [isSavingOrder, setIsSavingOrder] = useState(false);

  // Modal Detail / Edit Harga Final & Item Pesanan (GET & PATCH /admin/orders/:id)
  const [editingOrder, setEditingOrder] = useState(null);
  const [editOrderForm, setEditOrderForm] = useState({
    final_total: '',
    admin_notes: '',
    items: [],
  });
  const [isLoadingOrderDetail, setIsLoadingOrderDetail] = useState(false);
  const [isUpdatingOrder, setIsUpdatingOrder] = useState(false);

  // Modal Catat Pembayaran (POST /admin/orders/:id/payments & GET /admin/orders/:id/payments)
  const [paymentOrder, setPaymentOrder] = useState(null);
  const [orderPaymentsList, setOrderPaymentsList] = useState([]);
  const [isLoadingOrderPayments, setIsLoadingOrderPayments] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    payment_type: 'dp',
    method: 'transfer',
    note: '',
  });
  const [isSavingPayment, setIsSavingPayment] = useState(false);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(''), 3500);
  }, []);

  const loadAllAdminData = useCallback(async () => {
    if (!getToken()) return;
    setIsLoadingData(true);
    try {
      const [
        healthRes,
        dashRes,
        custRes,
        ordersRes,
        payRes,
        summaryRes,
        prodRes,
        catRes,
        notifRes,
      ] = await Promise.allSettled([
        storeApi.getHealth(),
        adminApi.getDashboard(),
        fetchAllPages(adminApi.getCustomers, { limit: 100 }),
        fetchAllPages(adminApi.getOrders, { limit: 100, sort: 'newest' }),
        fetchAllPages(adminApi.getPayments, { limit: 100 }),
        adminApi.getSalesSummary(),
        fetchAllPages(catalogApi.getProducts, { limit: 100, available: 'all' }),
        catalogApi.getCategories(),
        adminApi.getNotifications({ unread_only: false, page: 1, limit: 20 }),
      ]);

      if (healthRes.status === 'fulfilled' && healthRes.value?.data) {
        setHealthStatus(healthRes.value.data);
      } else if (healthRes.status === 'rejected') {
        setHealthStatus({ status: 'offline', database: 'down' });
      }
      if (dashRes.status === 'fulfilled' && dashRes.value?.data) {
        setDashboardStats(dashRes.value.data);
      }
      if (custRes.status === 'fulfilled' && Array.isArray(custRes.value?.data)) {
        setCustomers(custRes.value.data.map(mapBackendCustomerToAdminCustomer));
      }
      if (ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value?.data)) {
        setOrders(ordersRes.value.data.map(mapBackendOrderToAdminOrder));
      }
      if (payRes.status === 'fulfilled' && Array.isArray(payRes.value?.data)) {
        setTransactions(payRes.value.data.map(mapBackendPaymentToTransaction));
      }
      if (summaryRes.status === 'fulfilled' && summaryRes.value?.data) {
        setSalesSummary(summaryRes.value.data);
      }
      if (prodRes.status === 'fulfilled' && Array.isArray(prodRes.value?.data)) {
        setCatalogProducts(prodRes.value.data.map(mapBackendProduct));
      }
      if (catRes.status === 'fulfilled' && Array.isArray(catRes.value?.data)) {
        setCategories(catRes.value.data);
      }
      if (notifRes.status === 'fulfilled') {
        const list = Array.isArray(notifRes.value?.data) ? notifRes.value.data : [];
        setNotifications(list);
        const unreadMeta = notifRes.value?.meta?.unread_count;
        setUnreadNotifsCount(
          unreadMeta !== undefined && unreadMeta !== null
            ? Number(unreadMeta)
            : list.filter((n) => !n.is_read && !n.read_at).length
        );
      }
    } finally {
      setIsLoadingData(false);
      setReportsRefreshTick((tick) => tick + 1);
    }
  }, []);

  const handleTopProductsByChange = (by) => {
    setTopProductsBy(by);
  };

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  useEffect(() => {
    if (!getToken()) return;
    let cancelled = false;
    setIsLoadingTopProducts(true);

    const from = `${selectedYear}-01-01`;
    const to = `${selectedYear}-12-31`;

    Promise.allSettled([
      adminApi.getSalesTrend({ from, to, interval: 'month' }),
      adminApi.getTopProducts({
        from,
        to,
        limit: 20,
        by: topProductsBy === 'revenue' ? 'value' : 'quantity',
      }),
    ]).then(([trendRes, topRes]) => {
      if (cancelled) return;
      if (trendRes.status === 'fulfilled' && trendRes.value?.data) {
        setSalesTrendRaw(normalizeTrendEntries(trendRes.value.data));
      } else {
        setSalesTrendRaw([]);
      }
      if (topRes.status === 'fulfilled' && topRes.value?.data) {
        setTopProductsRaw(normalizeTopProducts(topRes.value.data));
      } else {
        setTopProductsRaw([]);
      }
      setIsLoadingTopProducts(false);
    });

    return () => {
      cancelled = true;
    };
  }, [selectedYear, topProductsBy, reportsRefreshTick]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = async (notif) => {
    const isUnread = !notif.is_read && !notif.read_at;
    if (isUnread && notif.id) {
      try {
        await adminApi.markNotificationRead(notif.id);
        setNotifications((prev) =>
          prev.map((item) =>
            item.id === notif.id
              ? { ...item, is_read: true, read_at: item.read_at || new Date().toISOString() }
              : item
          )
        );
        setUnreadNotifsCount((count) => Math.max(0, count - 1));
      } catch {
        // ignore mark-read failure
      }
    }

    if (notif.order_id || notif.order_code) {
      setActiveTab('pesanan');
      setOrderStatusFilter('Semua');
      setIsNotifOpen(false);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    if (isMarkingAllNotifs) return;
    setIsMarkingAllNotifs(true);
    try {
      await adminApi.markAllNotificationsRead();
      const nowIso = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((item) => ({ ...item, is_read: true, read_at: item.read_at || nowIso }))
      );
      setUnreadNotifsCount(0);
      showToast('Semua notifikasi ditandai sudah dibaca.');
    } catch (err) {
      showToast(formatApiError(err, 'Gagal menandai notifikasi.'));
    } finally {
      setIsMarkingAllNotifs(false);
    }
  };

  // Derived Financial & Order Metrics from BE
  const activeOrdersCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.rawStatus === 'menunggu_dp' ||
          o.rawStatus === 'dalam_produksi' ||
          o.rawStatus === 'siap_kirim'
      ).length,
    [orders]
  );

  const inProductionCount = useMemo(
    () => orders.filter((o) => o.rawStatus === 'dalam_produksi').length,
    [orders]
  );

  const pendingDpCount = useMemo(
    () => orders.filter((o) => o.rawStatus === 'menunggu_dp').length,
    [orders]
  );

  const nonCancelledOrders = useMemo(
    () => orders.filter((o) => o.rawStatus !== 'dibatalkan'),
    [orders]
  );

  const computedTotalOmzet = useMemo(
    () => nonCancelledOrders.reduce((sum, o) => sum + Number(o.finalPrice || 0), 0),
    [nonCancelledOrders]
  );

  const computedTotalPaid = useMemo(
    () => transactions.reduce((sum, t) => sum + Number(t.amount || 0), 0),
    [transactions]
  );

  const totalOmzet =
    orders.length > 0
      ? computedTotalOmzet
      : Number(
          salesSummary?.omzet ??
            salesSummary?.total_revenue ??
            salesSummary?.total_sales ??
            dashboardStats?.this_month?.omzet ??
            dashboardStats?.total_revenue ??
            0
        );

  const totalPaymentsReceived =
    transactions.length > 0
      ? computedTotalPaid
      : Number(
          salesSummary?.pemasukan_diterima ??
            salesSummary?.total_paid ??
            salesSummary?.total_payments ??
            dashboardStats?.this_month?.pemasukan_diterima ??
            dashboardStats?.total_paid ??
            0
        );

  const unpaidBalance = Math.max(0, totalOmzet - totalPaymentsReceived);

  // Available Years & Monthly Chart Data from BE salesTrend or orders fallback
  const availableYears = useMemo(() => {
    const years = new Set([new Date().getFullYear()]);
    salesTrendRaw.forEach((entry) => {
      const m = entry.period.match(/^(\d{4})/);
      if (m) years.add(Number(m[1]));
    });
    orders.forEach((o) => {
      const m = String(o.eventDate || '').match(/^(\d{4})/);
      if (m) years.add(Number(m[1]));
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [salesTrendRaw, orders]);

  useEffect(() => {
    if (availableYears.length > 0 && !availableYears.includes(selectedYear)) {
      setSelectedYear(availableYears[0]);
    }
  }, [availableYears, selectedYear]);

  const yearMonths = useMemo(() => {
    const months = MONTH_NAMES_ID.map((name, idx) => ({
      month: name,
      monthIndex: idx + 1,
      omzet: 0,
      orders: 0,
    }));

    const trendForYear = salesTrendRaw.filter((entry) =>
      entry.period.startsWith(`${selectedYear}-`)
    );

    if (trendForYear.length > 0) {
      trendForYear.forEach((entry) => {
        const parts = entry.period.split('-');
        const mIdx = Number(parts[1]) - 1;
        if (mIdx >= 0 && mIdx < 12) {
          months[mIdx].omzet += entry.omzet;
          months[mIdx].orders += entry.ordersCount;
        }
      });
    } else {
      nonCancelledOrders.forEach((ord) => {
        if (!ord.eventDate || !ord.eventDate.startsWith(`${selectedYear}-`)) return;
        const mIdx = Number(ord.eventDate.split('-')[1]) - 1;
        if (mIdx >= 0 && mIdx < 12) {
          months[mIdx].omzet += Number(ord.finalPrice || 0);
          months[mIdx].orders += 1;
        }
      });
    }

    return months;
  }, [salesTrendRaw, nonCancelledOrders, selectedYear]);

  const yearTotalOmzet = yearMonths.reduce((sum, m) => sum + m.omzet, 0);
  const yearTotalOrders = yearMonths.reduce((sum, m) => sum + m.orders, 0);
  const yearAvgOmzet = Math.round(yearTotalOmzet / 12);
  const maxYearOmzet = Math.max(1, ...yearMonths.map((m) => m.omzet));
  const peakMonthObj = yearMonths.reduce(
    (best, cur) => (cur.omzet > best.omzet ? cur : best),
    yearMonths[0]
  );

  const topProducts = useMemo(() => {
    if (topProductsRaw.length > 0) return topProductsRaw;
    const map = new Map();
    nonCancelledOrders.forEach((ord) => {
      ord.items?.forEach((it) => {
        const key = it.product_name_snapshot || 'Produk';
        const prev = map.get(key) || { id: key, name: key, quantity: 0, revenue: 0 };
        prev.quantity += Number(it.quantity || 0);
        prev.revenue += Number(
          it.subtotal_snapshot ??
            it.subtotal ??
            Number(it.unit_price_snapshot || 0) * Number(it.quantity || 0)
        );
        map.set(key, prev);
      });
    });
    return Array.from(map.values()).sort((a, b) =>
      topProductsBy === 'revenue' ? b.revenue - a.revenue : b.quantity - a.quantity
    );
  }, [topProductsRaw, nonCancelledOrders, topProductsBy]);

  const ADMIN_NAVIGATION = [
    { id: 'ringkasan', label: ta.nav.ringkasan, icon: TrendingUp },
    { id: 'pelanggan', label: ta.nav.pelanggan, icon: Users },
    { id: 'katalog', label: ta.nav.katalog, icon: Layers },
    {
      id: 'pesanan',
      label: ta.nav.pesanan,
      icon: Package,
      badge: pendingDpCount > 0 ? ta.newBadge(pendingDpCount) : null,
    },
    { id: 'testimoni', label: ta.nav.testimoni, icon: Star },
    { id: 'rekapitulasi', label: ta.nav.rekapitulasi, icon: DollarSign },
    { id: 'chatbot-logs', label: ta.nav['chatbot-logs'], icon: MessageSquareText },
  ];
  const activeNavIndex = Math.max(
    0,
    ADMIN_NAVIGATION.findIndex((item) => item.id === activeTab)
  );

  // Filtered Lists
  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    return customers.filter((c) =>
      [c.name, c.institution_name, c.email, c.phone_wa, c.address]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [customers, customerSearch]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus = orderStatusFilter === 'Semua' || o.rawStatus === orderStatusFilter;
      const matchesQuery = [
        o.orderCode,
        o.customerName,
        o.institutionName,
        o.specifications,
        o.materialDetails,
        o.sizes,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [orders, orderStatusFilter, orderSearch]);

  // Pagination for Customers, Orders, and Payments / Transactions
  const CUSTOMERS_PER_PAGE = 10;
  const safeCustomerPage = Math.min(
    customerPage,
    Math.max(1, Math.ceil(filteredCustomers.length / CUSTOMERS_PER_PAGE))
  );
  const paginatedCustomers = useMemo(() => {
    const start = (safeCustomerPage - 1) * CUSTOMERS_PER_PAGE;
    return filteredCustomers.slice(start, start + CUSTOMERS_PER_PAGE);
  }, [filteredCustomers, safeCustomerPage]);

  const ORDERS_PER_PAGE = 10;
  const safeOrdersPage = Math.min(
    ordersPage,
    Math.max(1, Math.ceil(filteredOrders.length / ORDERS_PER_PAGE))
  );
  const paginatedOrders = useMemo(() => {
    const start = (safeOrdersPage - 1) * ORDERS_PER_PAGE;
    return filteredOrders.slice(start, start + ORDERS_PER_PAGE);
  }, [filteredOrders, safeOrdersPage]);

  const TX_PER_PAGE = 10;
  const totalTxPages = Math.max(1, Math.ceil(transactions.length / TX_PER_PAGE));
  const safeTxPage = Math.min(txPage, totalTxPages);
  const pageStartIdx = (safeTxPage - 1) * TX_PER_PAGE;
  const pageEndIdx = safeTxPage * TX_PER_PAGE;

  // ================= HANDLERS: CUSTOMERS =================
  const openCreateCustomerModal = () => {
    setEditingCustomer(null);
    setCustomerForm({
      name: '',
      email: '',
      phone_wa: '',
      institution_name: '',
      address: '',
      is_active: true,
    });
    setIsCustomerModalOpen(true);
  };

  const openEditCustomerModal = (cust) => {
    setEditingCustomer(cust);
    setCustomerForm({
      name: cust.name || '',
      email: cust.email || '',
      phone_wa: cust.phone_wa === '-' ? '' : cust.phone_wa || '',
      institution_name: cust.institution_name === '-' ? '' : cust.institution_name || '',
      address: cust.address === '-' ? '' : cust.address || '',
      is_active: cust.is_active !== false,
    });
    setIsCustomerModalOpen(true);
  };

  const openCustomerDetailModal = async (cust) => {
    setDetailCustomer(cust);
    setIsLoadingCustomerDetail(true);
    try {
      const res = await adminApi.getCustomer(cust.id);
      if (res?.data) {
        const rawCustomer = res.data.customer || res.data;
        const mapped = mapBackendCustomerToAdminCustomer(rawCustomer);
        const recentOrders = Array.isArray(res.data.orders)
          ? res.data.orders.map(mapBackendOrderToAdminOrder)
          : Array.isArray(rawCustomer.orders)
            ? rawCustomer.orders.map(mapBackendOrderToAdminOrder)
            : [];
        setDetailCustomer({ ...mapped, orders: recentOrders });
      }
    } catch {
      // Keep list-level customer summary
    } finally {
      setIsLoadingCustomerDetail(false);
    }
  };

  const handleSaveCustomer = async (e) => {
    e.preventDefault();
    setIsSavingCustomer(true);
    try {
      if (editingCustomer) {
        await adminApi.updateCustomer(editingCustomer.id, {
          name: customerForm.name.trim(),
          phone_wa: customerForm.phone_wa.trim(),
          institution_name: customerForm.institution_name.trim(),
          address: customerForm.address.trim(),
          is_active: customerForm.is_active,
        });
        showToast('Data pelanggan berhasil diperbarui.');
      } else {
        await adminApi.createCustomer({
          name: customerForm.name.trim(),
          email: customerForm.email.trim(),
          phone_wa: customerForm.phone_wa.trim(),
          institution_name: customerForm.institution_name.trim() || undefined,
          address: customerForm.address.trim() || undefined,
        });
        showToast('Pelanggan baru berhasil ditambahkan ke database.');
      }
      setIsCustomerModalOpen(false);
      await loadAllAdminData();
    } catch (err) {
      alert(err.errors?.[0]?.message || err.message || 'Gagal menyimpan data pelanggan.');
    } finally {
      setIsSavingCustomer(false);
    }
  };

  // ================= HANDLERS: ORDERS =================
  const handleUpdateOrderStatus = async (order, nextStatus) => {
    try {
      await adminApi.updateOrderStatus(order.backendId, { order_status: nextStatus });
      showToast(`Status ${order.orderCode} diperbarui.`);
      await loadAllAdminData();
    } catch (err) {
      alert(formatApiError(err, 'Gagal memperbarui status pesanan.'));
    }
  };

  const handleRepeatAdminOrder = async (ord) => {
    if (!ord?.backendId) return;
    if (!window.confirm(`Buat pesanan ulang berdasarkan ${ord.orderCode} (${ord.customerName})?`)) {
      return;
    }
    setRepeatingOrderId(ord.id);
    try {
      const res = await adminApi.repeatOrder(ord.backendId);
      const createdCode = res?.data?.order?.order_code || '';
      showToast(`Repeat order ${createdCode || ''} berhasil dicatat.`);
      await loadAllAdminData();
    } catch (err) {
      alert(err.message || 'Gagal membuat repeat order.');
    } finally {
      setRepeatingOrderId(null);
    }
  };

  const openOrderDetailModal = async (ord) => {
    setEditingOrder(ord);
    setEditOrderForm({
      final_total: ord.finalTotal !== null && ord.finalTotal !== undefined ? String(ord.finalTotal) : '',
      admin_notes: ord.adminNotes || '',
      items: mapOrderItemsToEditable(ord.items),
    });
    setIsLoadingOrderDetail(true);
    try {
      const res = await adminApi.getOrder(ord.backendId);
      if (res?.data) {
        const mapped = mapBackendOrderToAdminOrder(res.data);
        setEditingOrder(mapped);
        setEditOrderForm({
          final_total:
            mapped.finalTotal !== null && mapped.finalTotal !== undefined
              ? String(mapped.finalTotal)
              : '',
          admin_notes: mapped.adminNotes || '',
          items: mapOrderItemsToEditable(mapped.items),
        });
      }
    } catch {
      // Keep list data
    } finally {
      setIsLoadingOrderDetail(false);
    }
  };

  const handleEditOrderItemChange = (index, field, value) => {
    setEditOrderForm((prev) => {
      const nextItems = prev.items.map((item, idx) => {
        if (idx !== index) return item;
        if (field === 'product_id') {
          const prod = catalogProducts.find((p) => String(p.id) === String(value));
          return {
            ...item,
            product_id: value,
            unit_price:
              prod?.price !== null && prod?.price !== undefined ? String(prod.price) : '',
            material_spec: prod?.default_material || '',
            size_spec: prod?.default_size_info || '',
          };
        }
        return { ...item, [field]: value };
      });
      return { ...prev, items: nextItems };
    });
  };

  const handleAddEditOrderItemRow = () => {
    const firstProduct = catalogProducts[0];
    setEditOrderForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          product_id: firstProduct ? String(firstProduct.id) : '',
          quantity: 1,
          unit_price:
            firstProduct?.price !== null && firstProduct?.price !== undefined
              ? String(firstProduct.price)
              : '',
          material_spec: firstProduct?.default_material || '',
          size_spec: firstProduct?.default_size_info || '',
          customer_notes: '',
        },
      ],
    }));
  };

  const handleRemoveEditOrderItemRow = (index) => {
    setEditOrderForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, idx) => idx !== index),
    }));
  };

  const handleRecalculateFinalTotal = () => {
    const sum = editOrderForm.items.reduce(
      (acc, it) => acc + Number(it.unit_price || 0) * Math.max(1, Number(it.quantity || 1)),
      0
    );
    setEditOrderForm((prev) => ({ ...prev, final_total: String(sum) }));
  };

  const handleSaveOrderDetails = async (e) => {
    e.preventDefault();
    if (!editingOrder || isOrderLockedStatus(editingOrder.rawStatus)) return;
    if (editOrderForm.items.some((it) => !it.product_id)) {
      alert('Pilih produk untuk setiap baris item pesanan.');
      return;
    }

    setIsUpdatingOrder(true);
    try {
      const payload = {
        admin_notes: editOrderForm.admin_notes.trim(),
      };
      if (editOrderForm.final_total !== '') {
        payload.final_total = Number(editOrderForm.final_total);
      }
      if (editOrderForm.items.length > 0) {
        payload.items = editOrderForm.items.map((item) => {
          const entry = {
            product_id: Number(item.product_id),
            quantity: Math.max(1, Number(item.quantity || 1)),
          };
          if (item.unit_price !== '') entry.unit_price = Number(item.unit_price);
          if (item.material_spec.trim()) entry.material_spec = item.material_spec.trim();
          if (item.size_spec.trim()) entry.size_spec = item.size_spec.trim();
          if (item.customer_notes.trim()) entry.customer_notes = item.customer_notes.trim();
          return entry;
        });
      }
      await adminApi.updateOrder(editingOrder.backendId, payload);
      setEditingOrder(null);
      showToast(`Detail & item pesanan ${editingOrder.orderCode} berhasil disimpan.`);
      await loadAllAdminData();
    } catch (err) {
      alert(formatApiError(err, 'Gagal memperbarui detail pesanan.'));
    } finally {
      setIsUpdatingOrder(false);
    }
  };

  const openNewOrderModal = () => {
    const firstCustomer = customers[0];
    const firstProduct = catalogProducts[0];
    setNewOrderForm({
      customer_id: firstCustomer ? String(firstCustomer.id) : '',
      shipping_province: firstCustomer?.province || 'D.I. Yogyakarta',
      shipping_address:
        firstCustomer?.address && firstCustomer.address !== '-' ? firstCustomer.address : '',
      payment_scheme: 'dp_50',
      admin_notes: '',
      items: [
        {
          product_id: firstProduct ? String(firstProduct.id) : '',
          quantity: 1,
          unit_price:
            firstProduct?.price !== null && firstProduct?.price !== undefined
              ? String(firstProduct.price)
              : '',
          material_spec: firstProduct?.default_material || '',
          size_spec: firstProduct?.default_size_info || '',
          customer_notes: '',
        },
      ],
    });
    setIsOrderModalOpen(true);
  };

  const handleSelectCustomerForNewOrder = (customerId) => {
    const selected = customers.find((c) => String(c.id) === String(customerId));
    setNewOrderForm((prev) => ({
      ...prev,
      customer_id: customerId,
      shipping_province: selected?.province || prev.shipping_province,
      shipping_address:
        selected?.address && selected.address !== '-' ? selected.address : prev.shipping_address,
    }));
  };

  const handleOrderItemChange = (index, field, value) => {
    setNewOrderForm((prev) => {
      const nextItems = prev.items.map((item, idx) => {
        if (idx !== index) return item;
        if (field === 'product_id') {
          const prod = catalogProducts.find((p) => String(p.id) === String(value));
          return {
            ...item,
            product_id: value,
            unit_price:
              prod?.price !== null && prod?.price !== undefined ? String(prod.price) : '',
            material_spec: prod?.default_material || '',
            size_spec: prod?.default_size_info || '',
          };
        }
        return { ...item, [field]: value };
      });
      return { ...prev, items: nextItems };
    });
  };

  const handleAddOrderItemRow = () => {
    const firstProduct = catalogProducts[0];
    setNewOrderForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          product_id: firstProduct ? String(firstProduct.id) : '',
          quantity: 1,
          unit_price:
            firstProduct?.price !== null && firstProduct?.price !== undefined
              ? String(firstProduct.price)
              : '',
          material_spec: firstProduct?.default_material || '',
          size_spec: firstProduct?.default_size_info || '',
          customer_notes: '',
        },
      ],
    }));
  };

  const handleRemoveOrderItemRow = (index) => {
    setNewOrderForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, idx) => idx !== index),
    }));
  };

  const handleCreateAdminOrder = async (e) => {
    e.preventDefault();
    if (!newOrderForm.customer_id) {
      alert('Pilih pelanggan terlebih dahulu.');
      return;
    }
    if (!newOrderForm.items.length || newOrderForm.items.some((i) => !i.product_id)) {
      alert('Pilih produk untuk setiap baris item pesanan.');
      return;
    }

    setIsSavingOrder(true);
    try {
      const payload = {
        customer_id: Number(newOrderForm.customer_id),
        payment_scheme: newOrderForm.payment_scheme,
        items: newOrderForm.items.map((item) => {
          const entry = {
            product_id: Number(item.product_id),
            quantity: Math.max(1, Number(item.quantity || 1)),
          };
          if (item.unit_price !== '') entry.unit_price = Number(item.unit_price);
          if (item.material_spec.trim()) entry.material_spec = item.material_spec.trim();
          if (item.size_spec.trim()) entry.size_spec = item.size_spec.trim();
          if (item.customer_notes.trim()) entry.customer_notes = item.customer_notes.trim();
          return entry;
        }),
      };
      if (newOrderForm.shipping_province.trim()) {
        payload.shipping_province = newOrderForm.shipping_province.trim();
      }
      if (newOrderForm.shipping_address.trim()) {
        payload.shipping_address = newOrderForm.shipping_address.trim();
      }
      if (newOrderForm.admin_notes.trim()) {
        payload.admin_notes = newOrderForm.admin_notes.trim();
      }

      await adminApi.createOrder(payload);
      setIsOrderModalOpen(false);
      showToast('Pesanan baru berhasil dicatat ke database.');
      await loadAllAdminData();
    } catch (err) {
      alert(err.errors?.[0]?.message || err.message || 'Gagal mencatat pesanan baru.');
    } finally {
      setIsSavingOrder(false);
    }
  };

  // ================= HANDLERS: PAYMENTS & REPORTS =================
  const openPaymentModal = async (ord) => {
    setPaymentOrder(ord);
    const remaining = Math.max(0, Number(ord.finalPrice || 0) - Number(ord.paidAmount || 0));
    setPaymentForm({
      amount: remaining > 0 ? String(ord.paidAmount === 0 && ord.paymentSchemeRaw === 'dp_50' ? Math.round(remaining * 0.5) : remaining) : '',
      payment_type: ord.paidAmount > 0 ? 'pelunasan' : 'dp',
      method: 'transfer',
      note: '',
    });
    setIsLoadingOrderPayments(true);
    try {
      const res = await adminApi.getOrderPayments(ord.backendId);
      if (Array.isArray(res?.data)) {
        setOrderPaymentsList(res.data.map(mapBackendPaymentToTransaction));
      } else {
        setOrderPaymentsList([]);
      }
    } catch {
      setOrderPaymentsList([]);
    } finally {
      setIsLoadingOrderPayments(false);
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!paymentOrder) return;
    const numericAmount = Number(paymentForm.amount);
    if (!numericAmount || numericAmount <= 0) {
      alert('Masukkan nominal pembayaran yang valid (> 0).');
      return;
    }
    setIsSavingPayment(true);
    try {
      await adminApi.createPayment(paymentOrder.backendId, {
        amount: numericAmount,
        payment_type: paymentForm.payment_type,
        method: paymentForm.method,
        note: paymentForm.note.trim() || undefined,
      });
      setPaymentOrder(null);
      showToast(`Pembayaran untuk ${paymentOrder.orderCode} berhasil dicatat.`);
      await loadAllAdminData();
    } catch (err) {
      alert(err.errors?.[0]?.message || err.message || 'Gagal mencatat pembayaran.');
    } finally {
      setIsSavingPayment(false);
    }
  };

  const handleDeletePayment = async (trx) => {
    if (!window.confirm(`Hapus catatan pembayaran ${trx.code} (${formatRupiah(trx.amount)})?`)) {
      return;
    }
    try {
      await adminApi.deletePayment(trx.id);
      if (selectedTransaction?.id === trx.id) setSelectedTransaction(null);
      showToast(`Pembayaran ${trx.code} dihapus.`);
      await loadAllAdminData();
    } catch (err) {
      alert(err.message || 'Gagal menghapus catatan pembayaran.');
    }
  };

  const handleExportCsv = async () => {
    try {
      const csvText = await adminApi.exportOrdersCsv();
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Laporan_Pesanan_Marching_Pose_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message || 'Gagal mengunduh laporan CSV dari server.');
    }
  };

  const handleExportExcel = () => {
    const txRows = transactions.map((trx, index) => ({
      No: index + 1,
      'ID Pembayaran': trx.code,
      'ID Pesanan': trx.orderCode,
      Tanggal: trx.date,
      Pelanggan: trx.customerName,
      Instansi: trx.institutionName || '-',
      Jenis: trx.paymentTypeLabel,
      Metode: trx.method,
      'Nominal (Rp)': trx.amount,
      Catatan: trx.note || '-',
    }));

    const summaryRows = [
      { Keterangan: 'Total Omzet Pesanan', 'Nilai (Rp)': totalOmzet },
      { Keterangan: 'Total Pembayaran Diterima', 'Nilai (Rp)': totalPaymentsReceived },
      { Keterangan: 'Sisa Tagihan Belum Lunas', 'Nilai (Rp)': unpaidBalance },
      { Keterangan: 'Total Pesanan Aktif', 'Nilai (Rp)': activeOrdersCount },
      { Keterangan: 'Total Pembayaran Tercatat', 'Nilai (Rp)': transactions.length },
    ];

    const workbook = XLSX.utils.book_new();
    const txSheet = XLSX.utils.json_to_sheet(txRows);
    const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
    XLSX.utils.book_append_sheet(workbook, txSheet, 'Rincian Pembayaran');
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Ringkasan Omzet');

    const dateTag = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `Rekapitulasi_Penjualan_Marching_Pose_${dateTag}.xlsx`);
  };

  const isFixedViewportTab = [
    'ringkasan',
    'pelanggan',
    'katalog',
    'pesanan',
    'testimoni',
    'rekapitulasi',
    'chatbot-logs',
  ].includes(activeTab);

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[#f2f5fa] print:h-auto print:overflow-visible print:bg-white font-sans text-slate-800 selection:bg-amber-100 selection:text-amber-900">
      {/* Desktop Sidebar */}
      <aside
        className={`fixed bottom-3 left-3 top-3 z-30 hidden flex-col rounded-[26px] border border-navy-700/80 bg-navy-900 py-5 text-white shadow-[0_14px_38px_rgba(7,21,39,0.2)] transition-all duration-300 min-[660px]:flex print:hidden ${
          isSidebarOpen
            ? 'w-52 px-3 xl:w-64 xl:px-4'
            : 'w-[72px] px-2.5 xl:w-20 xl:px-3'
        }`}
      >
        <button
          type="button"
          onClick={() => setIsSidebarOpen((open) => !open)}
          aria-label={isSidebarOpen ? ta.closeSidebar : ta.openSidebar}
          title={isSidebarOpen ? ta.closeSidebar : ta.openSidebar}
          className="absolute -right-3 top-7 z-40 flex h-6 w-6 items-center justify-center rounded-full border border-gold-400 bg-gold-400 text-navy-900 shadow-md transition hover:scale-105 hover:bg-gold-300"
        >
          {isSidebarOpen ? <ChevronLeft className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className={`group mb-7 flex items-center gap-2.5 text-left xl:mb-8 xl:gap-3 ${isSidebarOpen ? 'px-1' : 'justify-center px-0'}`}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/95 p-0.5 shadow-sm ring-2 ring-amber-400/70 transition-transform group-hover:scale-105 xl:h-10 xl:w-10">
            <img
              src="/logo.jpg"
              alt="Marching Pose Logo"
              className="h-full w-full rounded-full object-cover"
            />
          </span>
          {isSidebarOpen && (
            <span className="min-w-0">
              <strong className="block truncate text-xs font-extrabold uppercase leading-tight tracking-wide text-white xl:text-sm">
                Marching Pose
              </strong>
              <small className="mt-0.5 block truncate text-[8px] font-bold uppercase tracking-[0.12em] text-amber-300 xl:text-[9px] xl:tracking-[0.14em]">
                All About Marching
              </small>
            </span>
          )}
        </button>

        {isSidebarOpen && (
          <p className="mb-2.5 px-3.5 text-[9px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
            {ta.menuHeading}
          </p>
        )}
        <nav className="relative flex flex-col gap-1.5">
          <span
            aria-hidden="true"
            style={{ transform: `translateY(calc(${activeNavIndex} * (2.5rem + 0.375rem)))` }}
            className="pointer-events-none absolute inset-x-0 top-0 h-10 rounded-full bg-[#996515] shadow-md shadow-black/15 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
          {ADMIN_NAVIGATION.map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              type="button"
              title={!isSidebarOpen ? label : undefined}
              onClick={() => setActiveTab(id)}
              className={`relative z-10 flex h-10 w-full items-center rounded-full text-left text-xs font-bold transition-colors duration-200 ${
                isSidebarOpen ? 'gap-2.5 px-3.5' : 'justify-center px-0'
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
              title={!isSidebarOpen ? `${ta.ownerName} (${ta.ownerRole})` : undefined}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-400 text-sm font-extrabold text-navy-900"
            >
              NH
            </div>
            {isSidebarOpen && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-extrabold text-white">{ta.ownerName}</p>
                <p className="mt-0.5 truncate text-[10px] font-medium text-slate-300">{ta.ownerRole}</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowLockConfirm(true)}
              aria-label={ta.lockPanel}
              title={ta.lockPanel}
              className="shrink-0 rounded-lg p-1.5 text-slate-300 transition hover:bg-amber-400/20 hover:text-amber-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-slate-950/50 backdrop-blur-xs min-[660px]:hidden"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsMobileSidebarOpen(false);
          }}
        >
          <aside className="m-2.5 flex h-[calc(100%-1.25rem)] w-64 flex-col rounded-[26px] border border-navy-700/80 bg-navy-900 px-4 py-5 text-white shadow-2xl">
            <div className="mb-6 flex items-center justify-between px-1">
              <button
                type="button"
                onClick={() => {
                  setIsMobileSidebarOpen(false);
                  onNavigate('landing');
                }}
                className="group flex items-center gap-2.5 text-left"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/95 p-0.5 shadow-sm ring-2 ring-amber-400/70">
                  <img
                    src="/logo.jpg"
                    alt="Marching Pose Logo"
                    className="h-full w-full rounded-full object-cover"
                  />
                </span>
                <span className="min-w-0">
                  <strong className="block text-sm font-extrabold uppercase leading-tight tracking-wide text-white">
                    Marching Pose
                  </strong>
                  <small className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.14em] text-amber-300">
                    All About Marching
                  </small>
                </span>
              </button>
              <button
                type="button"
                aria-label={ta.closeMenu}
                onClick={() => setIsMobileSidebarOpen(false)}
                className="rounded-full p-1.5 text-slate-300 hover:bg-navy-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mb-2.5 px-3.5 text-[9px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
              {ta.menuHeading}
            </p>
            <nav className="relative flex flex-col gap-1.5">
              <span
                aria-hidden="true"
                style={{ transform: `translateY(calc(${activeNavIndex} * (2.5rem + 0.375rem)))` }}
                className="pointer-events-none absolute inset-x-0 top-0 h-10 rounded-full bg-[#996515] shadow-md shadow-black/15 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              />
              {ADMIN_NAVIGATION.map(({ id, label, icon: Icon, badge }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveTab(id);
                    setIsMobileSidebarOpen(false);
                  }}
                  className={`relative z-10 flex h-10 w-full items-center gap-2.5 rounded-full px-3.5 text-left text-xs font-bold transition-colors duration-200 ${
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
                  <p className="truncate text-xs font-extrabold text-white">{ta.ownerName}</p>
                  <p className="mt-0.5 truncate text-[10px] font-medium text-slate-300">{ta.ownerRole}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileSidebarOpen(false);
                    setShowLockConfirm(true);
                  }}
                  aria-label={ta.lockPanel}
                  className="shrink-0 rounded-lg p-1.5 text-slate-300 transition hover:bg-amber-400/20 hover:text-amber-300"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div
        className={`flex min-h-screen lg:h-screen lg:overflow-hidden flex-col pt-3 transition-all duration-300 print:h-auto print:overflow-visible print:pl-0 print:pt-0 ${
          isSidebarOpen
            ? 'min-[660px]:pl-[14rem] xl:pl-[17.5rem]'
            : 'min-[660px]:pl-[5.5rem] xl:pl-[6.5rem]'
        }`}
      >
        <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col px-3 sm:px-5 xl:px-6 print:px-0">
          <header className="shrink-0 z-20 rounded-2xl border border-slate-200/80 bg-white/95 px-3.5 py-2.5 shadow-sm shadow-slate-200/60 backdrop-blur-md sm:px-5 sm:py-3 print:hidden">
            <div className="flex items-center justify-between gap-2.5 sm:gap-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsMobileSidebarOpen(true)}
                  aria-label={ta.openSidebarMenu}
                  className="inline-flex rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 hover:text-navy-900 min-[660px]:hidden"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/95 p-0.5 shadow-xs ring-2 ring-amber-400/70 min-[660px]:hidden">
                  <img src="/logo.jpg" alt="Marching Pose Logo" className="h-full w-full rounded-full object-cover" />
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-extrabold text-navy-900 sm:text-base">
                    {activeTab === 'ringkasan'
                      ? `${ta.dashboardTitle} — ${ta.ownerName}`
                      : ADMIN_NAVIGATION.find((n) => n.id === activeTab)?.label || ta.dashboardTitle}
                  </h2>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <div
                  className="inline-flex h-9 items-center rounded-full border border-slate-200 bg-slate-50 px-1 shadow-2xs"
                  role="group"
                  aria-label="Language switcher"
                >
                  <Globe className="ml-1 mr-1 hidden h-3.5 w-3.5 text-amber-600 xl:block" />
                  <button
                    type="button"
                    onClick={() => setLang('id')}
                    className={`inline-flex h-7 items-center justify-center rounded-full px-2.5 text-[10px] font-bold transition-all ${
                      lang === 'id'
                        ? 'bg-[#071527] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    ID
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`inline-flex h-7 items-center justify-center rounded-full px-2.5 text-[10px] font-bold transition-all ${
                      lang === 'en'
                        ? 'bg-[#071527] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    EN
                  </button>
                </div>

                {healthStatus && (
                  <span
                    title={`API: ${healthStatus.status || 'ok'} · Database: ${healthStatus.database || 'up'}`}
                    className={`hidden 2xl:inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-[11px] font-bold ${
                      healthStatus.status === 'ok' && healthStatus.database === 'up'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-rose-200 bg-rose-50 text-rose-700'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        healthStatus.status === 'ok' && healthStatus.database === 'up'
                          ? 'bg-emerald-500 animate-pulse'
                          : 'bg-rose-500'
                      }`}
                    />
                    {healthStatus.status === 'ok' && healthStatus.database === 'up'
                      ? ta.serverOnline
                      : ta.serverOffline}
                  </span>
                )}

                <button
                  type="button"
                  onClick={loadAllAdminData}
                  disabled={isLoadingData}
                  title={ta.refreshTitle}
                  className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-60 xl:w-auto xl:px-3"
                >
                  <RefreshCw className={`h-4 w-4 shrink-0 ${isLoadingData ? 'animate-spin' : ''}`} />
                  <span className="hidden xl:inline">{ta.refresh}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('landing')}
                  title={ta.backHome}
                  className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900 lg:w-auto lg:px-3"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0 text-slate-500" />
                  <span className="hidden lg:inline">{ta.backHome}</span>
                </button>

                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => setIsNotifOpen((open) => !open)}
                    aria-label={ta.notifs.aria}
                    className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-navy-900 transition hover:bg-slate-100"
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
                          <h3 className="text-xs font-extrabold">{ta.notifs.title}</h3>
                        </div>
                        {unreadNotifsCount > 0 && (
                          <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                            {ta.newBadge(unreadNotifsCount)}
                          </span>
                        )}
                      </div>

                      <div className="max-h-80 overflow-y-auto p-3 space-y-2.5 bg-slate-50/70">
                        {notifications.length > 0 ? (
                          notifications.map((notif) => {
                            const isUnread = !notif.is_read && !notif.read_at;
                            const timeLabel = notif.created_at
                              ? new Date(notif.created_at).toLocaleString(lang === 'en' ? 'en-US' : 'id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : ta.notifs.newLabel;
                            return (
                              <button
                                key={notif.id}
                                type="button"
                                onClick={() => handleNotificationClick(notif)}
                                className={`w-full text-left p-3 rounded-xl border transition-all text-xs space-y-1 hover:border-amber-400 ${
                                  isUnread
                                    ? 'bg-amber-50/80 border-amber-300'
                                    : 'bg-white border-slate-200/80'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-slate-900 flex items-center gap-1.5">
                                    {isUnread && <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span>}
                                    {notif.title || (notif.order_code ? `${notif.order_code}` : ta.notifs.fallbackTitle)}
                                  </span>
                                  <span className="text-[10px] text-slate-400 shrink-0">{timeLabel}</span>
                                </div>
                                <p className="text-slate-600 leading-relaxed text-[11px]">
                                  {notif.message || notif.body || notif.desc || ''}
                                </p>
                              </button>
                            );
                          })
                        ) : (
                          <p className="py-6 text-center text-xs text-slate-400">
                            {ta.notifs.empty}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-100 bg-white px-4 py-2.5 text-[11px]">
                        <button
                          type="button"
                          disabled={isMarkingAllNotifs || unreadNotifsCount === 0}
                          onClick={handleMarkAllNotificationsRead}
                          className="font-bold text-[#996515] hover:underline disabled:opacity-50 disabled:no-underline"
                        >
                          {isMarkingAllNotifs ? ta.notifs.processing : ta.notifs.markAllRead}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('pesanan');
                            setOrderStatusFilter('menunggu_dp');
                            setIsNotifOpen(false);
                          }}
                          className="font-bold text-navy-900 hover:underline"
                        >
                          {ta.notifs.openOrders} &rarr;
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>

          <nav className="mt-3 flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-2xs min-[660px]:hidden print:hidden">
            {ADMIN_NAVIGATION.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[10px] font-bold transition ${
                  activeTab === id ? 'bg-navy-900 text-white shadow-xs' : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </nav>

          <main
            className={`flex-1 min-h-0 min-w-0 w-full py-3.5 sm:py-4 print:overflow-visible print:p-0 ${
              isFixedViewportTab
                ? 'flex flex-col overflow-y-auto lg:overflow-hidden'
                : 'overflow-y-auto space-y-6 pr-0.5'
            }`}
          >
          {/* TAB 1: RINGKASAN PERFORMA BISNIS */}
          {activeTab === 'ringkasan' && (
            <div className="flex flex-1 min-h-0 flex-col gap-4 animate-fadeIn">
              <div className="shrink-0 grid grid-cols-1 lg:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('pelanggan')}
                  className="w-full min-w-0 text-left bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between gap-3 cursor-pointer transition-all hover:border-emerald-400 hover:shadow-md hover:-translate-y-0.5 group"
                >
                  <div className="min-w-0">
                    <span className="text-xs text-slate-500 font-semibold block">{ta.overview.customersCard}</span>
                    <span className="text-lg sm:text-xl 2xl:text-2xl font-black text-slate-900 mt-1 block truncate tabular-nums">
                      {ta.overview.customersCount(customers.length)}
                    </span>
                    <span className="text-[11px] text-emerald-700 font-bold flex items-center gap-1 mt-1">
                      <span className="truncate">{ta.overview.customersSub}</span>
                      <ChevronRight className="w-3 h-3 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5 text-emerald-600" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('pesanan')}
                  className="w-full min-w-0 text-left bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between gap-3 cursor-pointer transition-all hover:border-blue-400 hover:shadow-md hover:-translate-y-0.5 group"
                >
                  <div className="min-w-0">
                    <span className="text-xs text-slate-500 font-semibold block">{ta.overview.ordersCard}</span>
                    <span className="text-lg sm:text-xl 2xl:text-2xl font-black text-slate-900 mt-1 block truncate tabular-nums">
                      {ta.overview.activeOrdersCount(activeOrdersCount)}
                    </span>
                    <span className="text-[11px] text-blue-700 font-bold flex items-center gap-1 mt-1">
                      <span className="truncate">
                        {ta.overview.ordersSub(inProductionCount, pendingDpCount)}
                      </span>
                      <ChevronRight className="w-3 h-3 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Package className="w-5 h-5 text-blue-600" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('rekapitulasi')}
                  className="w-full min-w-0 text-left bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between gap-3 cursor-pointer transition-all hover:border-amber-400 hover:shadow-md hover:-translate-y-0.5 group"
                >
                  <div className="min-w-0">
                    <span className="text-xs text-slate-500 font-semibold block">{ta.overview.salesCard}</span>
                    <span className="text-lg sm:text-xl 2xl:text-2xl font-black text-slate-900 mt-1 block truncate tabular-nums">
                      {formatRupiah(totalOmzet)}
                    </span>
                    <span className="text-[11px] text-[#996515] font-bold flex items-center gap-1 mt-1">
                      <span className="truncate">{ta.overview.receivedPrefix} {formatRupiah(totalPaymentsReceived)}</span>
                      <ChevronRight className="w-3 h-3 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <DollarSign className="w-5 h-5 text-amber-600" />
                  </div>
                </button>
              </div>

              {/* Monthly Sales Chart from BE */}
              <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.7fr)] gap-4">
                <div className="flex min-h-0 flex-col bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm gap-4 overflow-hidden">
                  <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {ta.overview.chartTitle(selectedYear)}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {ta.overview.chartSubtitle}
                      </p>
                    </div>

                    <CustomSelect
                      ariaLabel={ta.overview.chartTitle(selectedYear)}
                      value={selectedYear}
                      onChange={(val) => setSelectedYear(Number(val))}
                      align="right"
                      options={availableYears.map((yr) => ({
                        value: yr,
                        label: ta.overview.yearLabel(yr),
                      }))}
                      triggerClassName="rounded-xl border border-navy-700 bg-navy-900 px-3.5 py-2 text-xs font-extrabold text-white shadow-2xs hover:bg-navy-800"
                    />
                  </div>

                  <div className="shrink-0 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-2xl border border-blue-200/80 bg-blue-50/60 p-3">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-800">
                        {ta.overview.yearOrders(selectedYear)}
                      </span>
                      <p className="mt-1 text-base font-black text-blue-950">{ta.overview.ordersUnit(yearTotalOrders)}</p>
                    </div>
                    <div className="rounded-2xl border border-amber-200/80 bg-amber-50/60 p-3">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-900">
                        {ta.overview.yearRevenue(selectedYear)}
                      </span>
                      <p className="mt-1 text-base font-black text-amber-950">{formatRupiah(yearTotalOmzet)}</p>
                    </div>
                    <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-3">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                        {ta.overview.avgMonth}
                      </span>
                      <p className="mt-1 text-base font-black text-emerald-950">{formatRupiah(yearAvgOmzet)}</p>
                    </div>
                  </div>

                  <div className="relative flex-1 min-h-[190px] pt-6">
                    <div className="pointer-events-none absolute inset-x-0 top-6 bottom-7 flex flex-col justify-between">
                      <div className="border-b border-dashed border-slate-100" />
                      <div className="border-b border-dashed border-slate-100" />
                      <div className="border-b border-dashed border-slate-100" />
                      <div className="border-b border-slate-200" />
                    </div>

                    <div className="relative h-full min-h-[170px] grid grid-cols-12 items-end gap-1.5 sm:gap-3 px-1 sm:px-2">
                      {yearMonths.map((item, idx) => {
                        const heightPercent =
                          item.omzet > 0 ? Math.max(8, Math.round((item.omzet / maxYearOmzet) * 100)) : 4;
                        const isPeak = item.omzet > 0 && item.month === peakMonthObj.month;
                        const shortMillion =
                          item.omzet >= 1000000
                            ? `${(item.omzet / 1000000).toFixed(item.omzet % 1000000 === 0 ? 0 : 1)}jt`
                            : item.omzet > 0
                              ? `${Math.round(item.omzet / 1000)}rb`
                              : '0';

                        return (
                          <div key={idx} className="relative min-w-0 flex flex-col items-center justify-end h-full group">
                            <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-20 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[10px] font-bold py-1.5 px-2.5 rounded-lg whitespace-nowrap shadow-lg text-center">
                              <div>{item.month} {selectedYear}: {formatRupiah(item.omzet)}</div>
                              <div className="text-amber-400 font-normal">{item.orders} Pesanan</div>
                            </div>

                            <div className="w-full flex-1 flex flex-col items-center justify-end gap-1">
                              <span className="hidden sm:block text-[9px] font-bold text-slate-400 group-hover:text-navy-900 transition-colors">
                                {shortMillion}
                              </span>
                              <div
                                style={{ height: `${heightPercent}%` }}
                                className={`w-full max-w-[44px] rounded-t-lg transition-all duration-300 ${
                                  isPeak
                                    ? 'bg-[#996515] shadow-md group-hover:bg-[#805310]'
                                    : item.omzet > 0
                                      ? 'bg-[#234f8a] group-hover:bg-[#193963]'
                                      : 'bg-slate-200'
                                }`}
                              />
                            </div>

                            <span
                              className={`mt-2 text-[10px] sm:text-[11px] font-bold ${
                                isPeak ? 'text-[#996515] font-extrabold' : 'text-slate-500'
                              }`}
                            >
                              {item.month}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Top Products from BE */}
                <div className="flex min-h-0 flex-col bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm gap-3.5 overflow-hidden">
                  <div className="shrink-0 flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">{ta.overview.topProductsTitle}</h3>
                      <p className="text-[11px] text-slate-500">
                        {topProductsBy === 'revenue'
                          ? ta.overview.topByRevenue
                          : ta.overview.topByQty}
                      </p>
                    </div>
                    <Trophy className="w-5 h-5 text-amber-500" />
                  </div>

                  <div className="shrink-0 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-[11px] font-bold">
                    <button
                      type="button"
                      disabled={isLoadingTopProducts}
                      onClick={() => handleTopProductsByChange('quantity')}
                      className={`rounded-lg py-1.5 transition ${
                        topProductsBy === 'quantity'
                          ? 'bg-white text-navy-900 shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {ta.overview.byUnitsBtn}
                    </button>
                    <button
                      type="button"
                      disabled={isLoadingTopProducts}
                      onClick={() => handleTopProductsByChange('revenue')}
                      className={`rounded-lg py-1.5 transition ${
                        topProductsBy === 'revenue'
                          ? 'bg-white text-navy-900 shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {ta.overview.byRevenueBtn}
                    </button>
                  </div>

                  {topProducts.length > 0 ? (
                    <div className="flex-1 min-h-0 max-h-[340px] xl:max-h-none overflow-y-auto pr-1.5 space-y-2.5">
                      {topProducts.map((prod, idx) => (
                        <div
                          key={prod.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#996515]/30 hover:bg-[#996515]/[0.08] hover:shadow-[0_10px_24px_-6px_rgba(153,101,21,0.22)]"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-[11px] font-extrabold text-amber-300">
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-extrabold text-slate-900">{prod.name}</p>
                              <p className="text-[10px] text-slate-500">
                                {ta.overview.unitsOrdered(prod.quantity)}
                              </p>
                            </div>
                          </div>
                          {topProductsBy === 'revenue' && prod.revenue > 0 && (
                            <span className="shrink-0 text-xs font-bold text-[#996515]">
                              {formatRupiah(prod.revenue)}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="py-8 text-center text-xs text-slate-400">
                      {ta.overview.noTopProducts}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PROFIL PEMESAN & PELANGGAN */}
          {activeTab === 'pelanggan' && (
            <div className="flex flex-1 min-h-0 flex-col bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm gap-4 overflow-hidden animate-fadeIn">
              <div className="shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-200">
                    {ta.customersTab.badge}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                    {ta.customersTab.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {ta.customersTab.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setImportEntity('customers')}
                    className="px-4 py-2.5 bg-white hover:bg-slate-50 text-[#0f2744] text-xs font-bold rounded-xl border border-slate-200 shadow-2xs flex items-center gap-1.5 transition-colors"
                  >
                    <Upload className="w-4 h-4 text-[#996515]" />
                    <span>Import Excel / CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={openCreateCustomerModal}
                    className="px-4 py-2.5 bg-[#0f2744] hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{ta.customersTab.addBtn}</span>
                  </button>
                </div>
              </div>

              <div className="shrink-0 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <div className="relative w-full sm:w-96">
                  <Search className="w-4 h-4 text-[#996515]/75 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder={ta.customersTab.searchPh}
                    value={customerSearch}
                    onChange={(e) => {
                      setCustomerSearch(e.target.value);
                      setCustomerPage(1);
                    }}
                    className="w-full pl-9 pr-3.5 py-2 border border-[#996515]/35 hover:border-[#996515]/60 rounded-xl bg-white shadow-[0_6px_16px_-6px_rgba(153,101,21,0.22),0_2px_6px_-2px_rgba(7,21,39,0.06)] hover:shadow-[0_10px_22px_-6px_rgba(153,101,21,0.28)] focus:border-[#996515] focus:shadow-[0_10px_24px_-6px_rgba(153,101,21,0.32)] focus:ring-2 focus:ring-[#996515]/20 outline-none transition-all duration-200 text-slate-800"
                  />
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {ta.customersTab.countLabel(filteredCustomers.length)}
                </span>
              </div>

              <div className="flex-1 min-h-0 overflow-auto border border-slate-200 rounded-2xl">
                <table className="admin-hover-table w-full min-w-[720px] text-left text-xs">
                  <thead className="sticky top-0 z-10 bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
                    <tr>
                      <th className="py-3.5 px-4">{ta.customersTab.colCustomer}</th>
                      <th className="py-3.5 px-4">{ta.customersTab.colContact}</th>
                      <th className="py-3.5 px-4">{ta.customersTab.colAddress}</th>
                      <th className="py-3.5 px-4 text-center">{ta.customersTab.colOrders}</th>
                      <th className="py-3.5 px-4 text-right">{ta.customersTab.colSpent}</th>
                      <th className="py-3.5 px-4 text-center">{ta.customersTab.colActions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {paginatedCustomers.length > 0 ? (
                      paginatedCustomers.map((cust) => {
                        const waUrl = formatWaLink(
                          cust.phone_wa,
                          `Halo ${cust.name}, kami dari Toko Marching Pose (Ibu Nur Herwiyanti).`
                        );
                        return (
                          <tr key={cust.id} className="hover:bg-slate-50 transition-colors">
                            <td className="py-3.5 px-4">
                              <span className="font-mono text-[10px] text-slate-400 block">
                                ID #{cust.id}
                              </span>
                              <strong className="text-sm text-slate-900 block mt-0.5">{cust.name}</strong>
                              <span className="text-[11px] text-slate-600 block">
                                {cust.institution_name}
                              </span>
                              <span
                                className={`inline-block mt-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  cust.is_active
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-slate-100 text-slate-500'
                                }`}
                              >
                                {cust.is_active ? 'Aktif' : 'Nonaktif'}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-[11px]">
                              <span className="text-slate-700 font-mono font-semibold flex items-center gap-1">
                                <Phone className="w-3 h-3 text-emerald-600" /> {cust.phone_wa}
                              </span>
                              <span className="text-slate-500 block mt-0.5">{cust.email}</span>
                            </td>

                            <td className="py-3.5 px-4 max-w-xs text-slate-600 text-[11px]">
                              {cust.address}
                            </td>

                            <td className="py-3.5 px-4 text-center">
                              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-bold">
                                {cust.orders_count}x
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-right font-extrabold text-slate-900">
                              {formatRupiah(cust.total_spent)}
                            </td>

                            <td className="py-3.5 px-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openCustomerDetailModal(cust)}
                                  title="Lihat Detail Pelanggan"
                                  className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 transition-colors"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                {waUrl && (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    title="Hubungi WhatsApp"
                                    className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors"
                                  >
                                    <MessageCircle className="w-4 h-4" />
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openEditCustomerModal(cust)}
                                  title="Edit Data Pelanggan"
                                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                          {isLoadingData ? ta.customersTab.loading : ta.customersTab.empty}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="shrink-0">
                <PaginationBar
                  currentPage={safeCustomerPage}
                  totalItems={filteredCustomers.length}
                  itemsPerPage={CUSTOMERS_PER_PAGE}
                  onPageChange={setCustomerPage}
                  itemLabelId="pelanggan"
                  itemLabelEn="customers"
                />
              </div>
            </div>
          )}

          {/* TAB 2B: MANAJEMEN KATALOG (PRODUK & KATEGORI) */}
          {activeTab === 'katalog' && (
            <AdminCatalogTab
              products={catalogProducts}
              categories={categories}
              isLoading={isLoadingData}
              onRefresh={async () => {
                await loadAllAdminData();
                await onCatalogUpdated?.();
              }}
              onToast={showToast}
            />
          )}

          {/* TAB 3: PENCATATAN & MANAJEMEN PESANAN */}
          {activeTab === 'pesanan' && (
            <div className="flex flex-1 min-h-0 flex-col bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm gap-4 overflow-hidden animate-fadeIn">
              <div className="shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-200">
                    {ta.ordersTab.badge}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                    {ta.ordersTab.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {ta.ordersTab.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setImportEntity('orders')}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 text-xs font-bold text-[#0f2744] shadow-2xs transition-colors"
                  >
                    <Upload className="w-4 h-4 text-[#996515]" />
                    <span>Import Pesanan / Rekap</span>
                  </button>
                  <button
                    type="button"
                    onClick={openNewOrderModal}
                    className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#996515] hover:bg-[#7c5010] px-4 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{ta.ordersTab.addBtn}</span>
                  </button>
                </div>
              </div>

              <div className="shrink-0 flex flex-col sm:flex-row items-center gap-3 text-xs w-full">
                <div className="relative w-full sm:flex-1">
                  <Search className="w-4 h-4 text-[#996515]/75 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder={ta.ordersTab.searchPh}
                    value={orderSearch}
                    onChange={(e) => {
                      setOrderSearch(e.target.value);
                      setOrdersPage(1);
                    }}
                    className="w-full pl-9 pr-3.5 py-2.5 border border-[#996515]/35 hover:border-[#996515]/60 rounded-xl bg-white shadow-[0_6px_16px_-6px_rgba(153,101,21,0.22),0_2px_6px_-2px_rgba(7,21,39,0.06)] hover:shadow-[0_10px_22px_-6px_rgba(153,101,21,0.28)] focus:border-[#996515] focus:shadow-[0_10px_24px_-6px_rgba(153,101,21,0.32)] focus:ring-2 focus:ring-[#996515]/20 outline-none transition-all duration-200 text-slate-800"
                  />
                </div>

                <div className="w-full sm:w-64">
                  <CustomSelect
                    ariaLabel={ta.ordersTab.filterPrefix}
                    value={orderStatusFilter}
                    onChange={(val) => {
                      setOrderStatusFilter(val);
                      setOrdersPage(1);
                    }}
                    align="right"
                    className="w-full"
                    options={[
                      { value: 'Semua', label: ta.ordersTab.filterAll(orders.length) },
                      ...ORDER_STATUS_OPTIONS.map((st) => ({
                        value: st.value,
                        label: `${ta.ordersTab.filterPrefix} ${statusLabels[st.value] || st.label}`,
                        dotClass: st.dotClass,
                      })),
                    ]}
                    triggerClassName="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 hover:border-slate-300 focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-2.5">
                {paginatedOrders.length > 0 ? (
                  paginatedOrders.map((ord) => {
                    const isExpanded = Boolean(expandedOrderIds[ord.id]);
                    return (
                      <div
                        key={ord.id}
                        onClick={() => toggleOrderExpanded(ord.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleOrderExpanded(ord.id);
                          }
                        }}
                        aria-expanded={isExpanded}
                        className={`group cursor-pointer rounded-2xl border bg-white px-4 py-3.5 transition-all duration-200 hover:border-[#996515]/35 hover:bg-[#996515]/[0.07] hover:shadow-[0_10px_26px_-6px_rgba(153,101,21,0.22)] ${
                          isExpanded
                            ? 'border-[#996515]/40 shadow-sm ring-1 ring-[#996515]/20'
                            : 'border-slate-200/90'
                        }`}
                      >
                        {/* Compact Summary Header Row */}
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                          <div className="flex items-start gap-2.5 min-w-0 flex-1">
                            <span
                              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-transform duration-200 ${
                                isExpanded
                                  ? 'rotate-180 border-navy-900/20 bg-navy-900 text-amber-300'
                                  : 'border-slate-200 bg-slate-50 text-slate-500 group-hover:border-slate-300 group-hover:text-navy-900'
                              }`}
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-[11px] font-bold text-amber-300 bg-[#071527] px-2.5 py-0.5 rounded-md shadow-2xs">
                                  {ord.orderCode}
                                </span>
                                <h3 className="text-sm font-extrabold text-slate-900 truncate">
                                  {ord.customerName}
                                  {ord.institutionName ? (
                                    <span className="font-semibold text-slate-500">
                                      {' '}({ord.institutionName})
                                    </span>
                                  ) : null}
                                </h3>
                                <span className="text-[11px] text-slate-400">
                                  &bull; {ord.eventDate || '-'}
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                                    String(ord.paymentScheme || '').toLowerCase().includes('dp')
                                      ? 'bg-amber-50 text-[#996515] border-amber-200/90'
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-200/90'
                                  }`}
                                >
                                  {ord.paymentScheme}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-slate-500 truncate">
                                {ord.specifications || '-'}
                              </p>
                            </div>
                          </div>

                          <div
                            className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 pl-8 lg:pl-0 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="text-left lg:text-right">
                              <strong className="text-sm font-black text-navy-900 tabular-nums block leading-tight">
                                {ord.finalPrice > 0
                                  ? formatRupiah(ord.finalPrice)
                                  : lang === 'en'
                                    ? 'Not Agreed'
                                    : 'Belum Disepakati'}
                              </strong>
                              <span
                                className={`block text-[10px] font-semibold mt-0.5 ${
                                  ord.paidAmount > 0 ? 'text-emerald-700' : 'text-slate-400'
                                }`}
                              >
                                {lang === 'en' ? 'Paid:' : 'Terbayar:'}{' '}
                                {formatRupiah(ord.paidAmount)} ({ord.paymentStatus})
                              </span>
                            </div>

                            <CustomSelect
                              ariaLabel={`Ubah status ${ord.orderCode}`}
                              value={ord.rawStatus}
                              onChange={(val) => handleUpdateOrderStatus(ord, val)}
                              align="right"
                              className="min-w-[152px]"
                              options={ORDER_STATUS_OPTIONS.map((opt) => ({
                                value: opt.value,
                                label: statusLabels[opt.value] || opt.label,
                                dotClass: opt.dotClass,
                              }))}
                              triggerClassName="h-9 rounded-full border border-slate-200 bg-slate-50/90 px-3.5 text-xs font-bold text-slate-800 hover:border-slate-300 hover:bg-white focus:ring-2 focus:ring-amber-500"
                            />
                          </div>
                        </div>

                        {/* Compact Progress & Quick Actions Strip */}
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5 pl-8 pt-2.5 border-t border-slate-100">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-24 sm:w-32 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/60 shrink-0">
                              <div
                                style={{ width: `${ord.progress}%` }}
                                className="h-full bg-[#996515] rounded-full transition-all"
                              />
                            </div>
                            <span className="text-[11px] font-bold text-slate-600 tabular-nums">
                              {ord.progress}%
                            </span>
                            <span className="hidden sm:inline-flex items-center text-[11px] font-medium text-slate-400 group-hover:text-navy-900 transition-colors">
                              &bull;{' '}
                              {isExpanded
                                ? lang === 'en'
                                  ? 'Hide specifications'
                                  : 'Sembunyikan spesifikasi'
                                : lang === 'en'
                                  ? 'Click for specifications'
                                  : 'Klik untuk lihat spesifikasi'}
                            </span>
                          </div>

                          <div
                            className="flex flex-wrap items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              disabled={repeatingOrderId === ord.id}
                              onClick={() => handleRepeatAdminOrder(ord)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:text-navy-900 transition-colors disabled:opacity-60"
                            >
                              {repeatingOrderId === ord.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Repeat2 className="w-3.5 h-3.5 text-slate-500" />
                              )}
                              <span>Repeat Order</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openOrderDetailModal(ord)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:text-navy-900 transition-colors"
                            >
                              {isOrderLockedStatus(ord.rawStatus) ? (
                                <>
                                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                                  <span>{lang === 'en' ? 'View Detail' : 'Lihat Detail'}</span>
                                </>
                              ) : (
                                <>
                                  <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                                  <span>
                                    {lang === 'en' ? 'Detail & Edit' : 'Detail & Edit Item'}
                                  </span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => openPaymentModal(ord)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#071527] hover:bg-[#0f2744] px-3 text-[11px] font-bold text-white shadow-2xs transition-colors"
                            >
                              <CreditCard className="w-3.5 h-3.5 text-amber-300" />
                              <span>
                                {lang === 'en' ? 'Record Payment' : 'Catat Pembayaran'}
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* Expandable Specification & Address Details */}
                        {isExpanded && (
                          <div
                            className="mt-3 pl-0 sm:pl-8 pt-3 border-t border-slate-100 space-y-2.5 animate-fadeIn"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                  {lang === 'en' ? 'Product Specifications' : 'Spesifikasi Produk'}
                                </span>
                                <p className="text-slate-800 font-semibold leading-relaxed">
                                  {ord.specifications || '-'}
                                </p>
                              </div>

                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                  {lang === 'en' ? 'Material Details' : 'Detail Bahan & Material'}
                                </span>
                                <p className="text-slate-800 leading-relaxed">
                                  {ord.materialDetails || '-'}
                                </p>
                              </div>

                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                  {lang === 'en'
                                    ? 'Sizes & Shipping Address'
                                    : 'Ukuran & Alamat Pengiriman'}
                                </span>
                                <p className="text-slate-800 leading-relaxed">{ord.sizes || '-'}</p>
                                {ord.shippingAddress && (
                                  <p className="text-[11px] text-slate-500 pt-1">
                                    {lang === 'en' ? 'Ship to:' : 'Kirim:'} {ord.shippingAddress}
                                    {ord.shippingProvince ? `, ${ord.shippingProvince}` : ''}
                                  </p>
                                )}
                              </div>
                            </div>

                            {ord.adminNotes && (
                              <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs text-amber-950">
                                <strong>
                                  {lang === 'en' ? 'Agreement Notes:' : 'Catatan Kesepakatan:'}
                                </strong>{' '}
                                {ord.adminNotes}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-10 text-center text-xs text-slate-500">
                    {isLoadingData ? ta.ordersTab.loading : ta.ordersTab.empty}
                  </div>
                )}
              </div>

              <div className="shrink-0">
                <PaginationBar
                  currentPage={safeOrdersPage}
                  totalItems={filteredOrders.length}
                  itemsPerPage={ORDERS_PER_PAGE}
                  onPageChange={(nextPage) => {
                    setOrdersPage(nextPage);
                    setExpandedOrderIds({});
                  }}
                  itemLabelId="pesanan"
                  itemLabelEn="orders"
                />
              </div>
            </div>
          )}

          {/* TAB 3B: MANAJEMEN TESTIMONI */}
          {activeTab === 'testimoni' && <AdminTestimonialsTab onToast={showToast} />}

          {/* TAB 4: REKAPITULASI PENJUALAN OTOMATIS */}
          {activeTab === 'rekapitulasi' && (
            <div className="flex flex-1 min-h-0 flex-col min-w-0 bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm gap-4 overflow-hidden animate-fadeIn print:block print:overflow-visible print:border-0 print:shadow-none print:p-2">
              <div className="shrink-0 flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                <div className="min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                    {ta.salesTab.badge}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                    {ta.salesTab.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {ta.salesTab.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
                  <button
                    type="button"
                    onClick={() => setImportEntity('orders')}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-[#0f2744] shadow-2xs transition-colors hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Upload className="w-4 h-4 text-[#996515] shrink-0" />
                    <span>Import Rekap Excel / CSV</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-200 whitespace-nowrap"
                  >
                    <Printer className="w-4 h-4 text-slate-600 shrink-0" />
                    <span>{ta.salesTab.printBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-navy-900 px-3.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-slate-900 whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>{ta.salesTab.exportCsvBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportExcel}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-emerald-800 whitespace-nowrap"
                  >
                    <FileSpreadsheet className="w-4 h-4 shrink-0" />
                    <span>{ta.salesTab.exportExcelBtn}</span>
                  </button>
                </div>
              </div>

              {/* 3 Real Financial Summary Cards from BE */}
              <div className="shrink-0 grid grid-cols-1 lg:grid-cols-3 gap-3.5">
                <div className="min-w-0 overflow-hidden p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80">
                  <span className="text-[11px] text-amber-900/75 font-bold block uppercase tracking-wide">
                    {ta.salesTab.totalRevenue}
                  </span>
                  <span className="text-lg sm:text-xl xl:text-2xl font-black text-amber-950 mt-1 block tabular-nums tracking-tight break-words">
                    {formatRupiah(totalOmzet)}
                  </span>
                  <span className="text-[11px] text-amber-800 mt-0.5 block">
                    {ta.salesTab.fromActiveOrders(nonCancelledOrders.length)}
                  </span>
                </div>

                <div className="min-w-0 overflow-hidden p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
                  <span className="text-[11px] text-emerald-900/75 font-bold block uppercase tracking-wide">
                    {ta.salesTab.totalReceived}
                  </span>
                  <span className="text-lg sm:text-xl xl:text-2xl font-black text-emerald-950 mt-1 block tabular-nums tracking-tight break-words">
                    {formatRupiah(totalPaymentsReceived)}
                  </span>
                  <span className="text-[11px] text-emerald-800 mt-0.5 block">
                    {ta.salesTab.fromPayments(transactions.length)}
                  </span>
                </div>

                <div className="min-w-0 overflow-hidden p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80">
                  <span className="text-[11px] text-blue-900/75 font-bold block uppercase tracking-wide">
                    {ta.salesTab.unpaidBalance}
                  </span>
                  <span className="text-lg sm:text-xl xl:text-2xl font-black text-blue-950 mt-1 block tabular-nums tracking-tight break-words">
                    {formatRupiah(unpaidBalance)}
                  </span>
                  <span className="text-[11px] text-blue-800 mt-0.5 block">
                    {ta.salesTab.unpaidHint}
                  </span>
                </div>
              </div>

              {/* Payments Table */}
              <div className="flex flex-1 min-h-0 flex-col gap-2.5 min-w-0">
                <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    {ta.salesTab.recentTxTitle}
                  </h3>
                  <span className="text-xs text-slate-500">
                    {ta.salesTab.recordedPayments(transactions.length)}
                  </span>
                </div>

                <div className="flex-1 min-h-[220px] lg:min-h-0 overflow-auto border border-slate-200 rounded-2xl print:overflow-visible">
                  <table className="admin-hover-table w-full min-w-[780px] text-left text-xs">
                    <thead className="sticky top-0 z-10 bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
                      <tr>
                        <th className="py-3 px-4 whitespace-nowrap">{lang === 'en' ? 'Payment ID' : 'ID Pembayaran'}</th>
                        <th className="py-3 px-4 whitespace-nowrap">{lang === 'en' ? 'Order ID' : 'ID Pesanan'}</th>
                        <th className="py-3 px-4 whitespace-nowrap">{lang === 'en' ? 'Date' : 'Tanggal'}</th>
                        <th className="py-3 px-4 whitespace-nowrap">{lang === 'en' ? 'Customer' : 'Pelanggan'}</th>
                        <th className="py-3 px-4 whitespace-nowrap">{lang === 'en' ? 'Type' : 'Jenis'}</th>
                        <th className="py-3 px-4 whitespace-nowrap">{lang === 'en' ? 'Method' : 'Metode'}</th>
                        <th className="py-3 px-4 text-right whitespace-nowrap">{lang === 'en' ? 'Amount' : 'Nominal'}</th>
                        <th className="py-3 px-4 text-center whitespace-nowrap print:hidden">{lang === 'en' ? 'Actions' : 'Aksi'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {transactions.length > 0 ? (
                        transactions.map((trx, idx) => {
                          const isOnCurrentPage = idx >= pageStartIdx && idx < pageEndIdx;
                          return (
                            <tr
                              key={trx.id}
                              className={`hover:bg-slate-50 transition-colors ${
                                isOnCurrentPage ? '' : 'hidden print:table-row'
                              }`}
                            >
                              <td className="py-3 px-4 font-mono font-bold text-blue-900 whitespace-nowrap">{trx.code}</td>
                              <td className="py-3 px-4 font-mono font-semibold text-slate-700 whitespace-nowrap">
                                {trx.orderCode}
                              </td>
                              <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{trx.date}</td>
                              <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                                {trx.customerName}
                                {trx.institutionName && (
                                  <span className="block text-[10px] font-normal text-slate-500">
                                    {trx.institutionName}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                                    trx.paymentType === 'pelunasan'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                                  }`}
                                >
                                  {trx.paymentTypeLabel}
                                </span>
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium whitespace-nowrap">
                                  {trx.method}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right font-black text-slate-900 whitespace-nowrap tabular-nums">
                                {formatRupiah(trx.amount)}
                              </td>
                              <td className="py-3 px-4 text-center print:hidden">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedTransaction(trx)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-navy-900 transition hover:bg-slate-100"
                                  >
                                    <Eye className="h-3.5 w-3.5 text-amber-600" />
                                    <span>Detail</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePayment(trx)}
                                    title="Hapus pembayaran"
                                    className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 transition hover:bg-rose-100"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-xs text-slate-400">
                            Belum ada pembayaran tercatat di database.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="shrink-0">
                  <PaginationBar
                    currentPage={safeTxPage}
                    totalItems={transactions.length}
                    itemsPerPage={TX_PER_PAGE}
                    onPageChange={setTxPage}
                    itemLabelId="pembayaran"
                    itemLabelEn="payments"
                  />
                </div>
              </div>
            </div>
          )}
          {/* TAB 5: LOG CHATBOT AI */}
          {activeTab === 'chatbot-logs' && <AdminChatbotLogsTab />}
        </main>

        <footer className="shrink-0 mb-2.5 rounded-2xl border border-slate-200/80 bg-white py-2.5 px-6 text-center shadow-2xs print:hidden">
          <span className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">
            MARCHING POSE &bull; {ta.dashboardTitle.toUpperCase()} &bull; {ta.ownerName.toUpperCase()}
          </span>
        </footer>
        </div>

        <div className="print:hidden">
          <AiChatbot mode="owner" storeInfo={storeInfo} />
        </div>
      </div>

      {/* MODAL 1: TAMBAH / EDIT PELANGGAN */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="flex flex-col bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-hidden">
            <div className="shrink-0 bg-[#071527] px-6 py-5 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block">
                  Basis Data Pelanggan
                </span>
                <h3 className="text-lg font-extrabold text-white mt-0.5">
                  {editingCustomer ? 'Edit Data Pelanggan' : 'Tambah Data Pelanggan Baru'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCustomerModalOpen(false)}
                className="p-2 rounded-full text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Pelanggan *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Rina Kusuma"
                  value={customerForm.name}
                  onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Alamat Email *
                  </label>
                  <input
                    type="email"
                    required={!editingCustomer}
                    disabled={Boolean(editingCustomer)}
                    placeholder="rina@example.test"
                    value={customerForm.email}
                    onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
                    className={`w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl outline-none ${
                      editingCustomer ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : 'focus:ring-2 focus:ring-amber-500'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nomor WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="081298765432"
                    value={customerForm.phone_wa}
                    onChange={(e) => setCustomerForm({ ...customerForm, phone_wa: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Sekolah / Instansi / Komunitas
                </label>
                <input
                  type="text"
                  placeholder="Contoh: SMPN 2 Yogyakarta"
                  value={customerForm.institution_name}
                  onChange={(e) =>
                    setCustomerForm({ ...customerForm, institution_name: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Alamat Lengkap
                </label>
                <textarea
                  rows={2}
                  placeholder="Contoh: Jl. Malioboro No. 12, Yogyakarta"
                  value={customerForm.address}
                  onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none resize-none"
                />
              </div>

              {editingCustomer && (
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={customerForm.is_active}
                    onChange={(e) =>
                      setCustomerForm({ ...customerForm, is_active: e.target.checked })
                    }
                    className="w-4 h-4 rounded text-[#0f2744]"
                  />
                  <span>Akun Pelanggan Aktif</span>
                </label>
              )}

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
                  disabled={isSavingCustomer}
                  className="px-6 py-2.5 rounded-xl bg-[#0f2744] hover:bg-slate-900 text-white font-bold shadow-md disabled:opacity-60 inline-flex items-center gap-2"
                >
                  {isSavingCustomer && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingCustomer ? 'Simpan Perubahan' : 'Simpan Pelanggan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CATAT PESANAN BARU (POST /admin/orders) */}
      {isOrderModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fadeIn">
          <div className="relative bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div className="bg-[#0f2744] text-white p-6 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                  Formulir Input Spesifikasi Produk, Bahan, Ukuran &amp; Harga Final
                </span>
                <h3 className="text-lg font-black text-white mt-0.5">
                  Catat Pesanan Baru
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOrderModalOpen(false)}
                className="p-2 rounded-full hover:bg-white/10 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAdminOrder} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pelanggan *
                  </label>
                  <CustomSelect
                    ariaLabel="Pelanggan"
                    value={newOrderForm.customer_id}
                    onChange={(val) => handleSelectCustomerForNewOrder(String(val))}
                    placeholder="-- Pilih Pelanggan --"
                    className="w-full"
                    options={[
                      { value: '', label: '-- Pilih Pelanggan --' },
                      ...customers.map((c) => ({
                        value: String(c.id),
                        label: `${c.name}${
                          c.institution_name && c.institution_name !== '-'
                            ? ` (${c.institution_name})`
                            : ''
                        }`,
                      })),
                    ]}
                    triggerClassName="px-3.5 py-2.5 text-xs font-semibold text-slate-800 border border-slate-200 rounded-xl bg-white hover:border-amber-300 focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Skema Pembayaran *
                  </label>
                  <CustomSelect
                    ariaLabel="Skema Pembayaran"
                    value={newOrderForm.payment_scheme}
                    onChange={(val) =>
                      setNewOrderForm({ ...newOrderForm, payment_scheme: String(val) })
                    }
                    className="w-full"
                    options={[
                      { value: 'dp_50', label: 'DP 50%', dotClass: 'bg-amber-500' },
                      { value: 'full_payment', label: 'Pelunasan (Full)', dotClass: 'bg-emerald-500' },
                    ]}
                    triggerClassName="px-3.5 py-2.5 text-xs font-semibold text-slate-800 border border-slate-200 rounded-xl bg-white hover:border-amber-300 focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Provinsi Pengiriman
                  </label>
                  <input
                    list="admin-province-options"
                    value={newOrderForm.shipping_province}
                    onChange={(e) =>
                      setNewOrderForm({ ...newOrderForm, shipping_province: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <datalist id="admin-province-options">
                    {INDONESIA_PROVINCES.map((p) => (
                      <option key={p} value={p} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Alamat Pengiriman
                  </label>
                  <input
                    type="text"
                    value={newOrderForm.shipping_address}
                    onChange={(e) =>
                      setNewOrderForm({ ...newOrderForm, shipping_address: e.target.value })
                    }
                    placeholder="Alamat tujuan pengiriman"
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Items list */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800">
                    Daftar Item &amp; Spesifikasi *
                  </span>
                  <button
                    type="button"
                    onClick={handleAddOrderItemRow}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                  >
                    <Plus className="w-3.5 h-3.5" /> Tambah Item
                  </button>
                </div>

                {newOrderForm.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-navy-900">Item #{idx + 1}</span>
                      {newOrderForm.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveOrderItemRow(idx)}
                          className="text-[11px] font-bold text-rose-600 hover:underline"
                        >
                          Hapus
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <CustomSelect
                        ariaLabel={`Produk Item #${idx + 1}`}
                        value={item.product_id}
                        onChange={(val) => handleOrderItemChange(idx, 'product_id', String(val))}
                        placeholder="-- Pilih Produk --"
                        className="sm:col-span-1 w-full"
                        options={[
                          { value: '', label: '-- Pilih Produk --' },
                          ...catalogProducts.map((p) => ({
                            value: String(p.id),
                            label: p.title,
                          })),
                        ]}
                        triggerClassName="px-3 py-2 text-xs font-semibold text-slate-800 border border-slate-200 rounded-xl bg-white hover:border-amber-300 focus:ring-2 focus:ring-amber-500"
                      />

                      <input
                        type="number"
                        min="1"
                        required
                        placeholder="Jumlah"
                        value={item.quantity}
                        onChange={(e) => handleOrderItemChange(idx, 'quantity', e.target.value)}
                        className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white outline-none"
                      />

                      <input
                        type="number"
                        min="0"
                        placeholder="Harga Satuan Disepakati (Rp)"
                        value={item.unit_price}
                        onChange={(e) => handleOrderItemChange(idx, 'unit_price', e.target.value)}
                        className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white outline-none font-bold"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        placeholder="Detail bahan (mis. Stainless / Drill)"
                        value={item.material_spec}
                        onChange={(e) => handleOrderItemChange(idx, 'material_spec', e.target.value)}
                        className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Ukuran (mis. 14 inch / S, M, L)"
                        value={item.size_spec}
                        onChange={(e) => handleOrderItemChange(idx, 'size_spec', e.target.value)}
                        className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Catatan item (warna, bordir, dll)"
                        value={item.customer_notes}
                        onChange={(e) => handleOrderItemChange(idx, 'customer_notes', e.target.value)}
                        className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Kesepakatan Admin
                </label>
                <textarea
                  rows={2}
                  placeholder="Contoh: Harga disepakati via WhatsApp termasuk bordir logo sekolah"
                  value={newOrderForm.admin_notes}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, admin_notes: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl outline-none resize-none"
                />
              </div>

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
                  disabled={isSavingOrder}
                  className="px-6 py-2.5 rounded-xl bg-[#0f2744] hover:bg-slate-900 text-white font-bold shadow-md disabled:opacity-60 inline-flex items-center gap-2"
                >
                  {isSavingOrder && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Simpan Pesanan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: DETAIL & EDIT ITEM / HARGA FINAL PESANAN */}
      {editingOrder && (() => {
        const isLocked = isOrderLockedStatus(editingOrder.rawStatus);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="flex flex-col w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
              <div className="shrink-0 flex items-center justify-between bg-[#071527] px-6 py-4 text-white">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    {isLocked ? 'Detail Pesanan (Terkunci)' : 'Detail, Edit Item & Harga Final'}
                  </p>
                  <h3 className="font-mono text-sm font-extrabold">
                    {editingOrder.orderCode} &middot; {editingOrder.status}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveOrderDetails} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
                {isLoadingOrderDetail && (
                  <p className="flex items-center gap-2 text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Memuat rincian pesanan...
                  </p>
                )}

                {isLocked && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-amber-900">
                    <Lock className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
                    <p className="leading-relaxed">
                      Pesanan berstatus <strong>{editingOrder.status}</strong> terkunci oleh sistem. Item, harga final, dan catatan tidak dapat diubah lagi.
                    </p>
                  </div>
                )}

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-1">
                  <p className="font-bold text-slate-900">
                    {editingOrder.customerName}
                    {editingOrder.institutionName ? ` (${editingOrder.institutionName})` : ''}
                  </p>
                  <p className="text-slate-600">{editingOrder.specifications}</p>
                  <p className="text-[11px] text-slate-500">
                    Estimasi Awal: <strong>{formatRupiah(editingOrder.estimatedTotal)}</strong> &middot; Sudah Dibayar:{' '}
                    <strong>{formatRupiah(editingOrder.paidAmount)}</strong>
                  </p>
                </div>

                {/* Editable Items List */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-slate-700">Rincian Item Pesanan</p>
                    {!isLocked && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleRecalculateFinalTotal}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-navy-900 hover:bg-slate-100"
                        >
                          Hitung Total Item
                        </button>
                        <button
                          type="button"
                          onClick={handleAddEditOrderItemRow}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                        >
                          <Plus className="w-3.5 h-3.5" /> Tambah Item
                        </button>
                      </div>
                    )}
                  </div>

                  {editOrderForm.items.length > 0 ? (
                    editOrderForm.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-navy-900">Item #{idx + 1}</span>
                          {!isLocked && editOrderForm.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveEditOrderItemRow(idx)}
                              className="text-[11px] font-bold text-rose-600 hover:underline"
                            >
                              Hapus
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <CustomSelect
                            ariaLabel={`Produk Edit Item #${idx + 1}`}
                            disabled={isLocked}
                            value={item.product_id}
                            onChange={(val) =>
                              handleEditOrderItemChange(idx, 'product_id', String(val))
                            }
                            placeholder="-- Pilih Produk --"
                            className="w-full"
                            options={[
                              { value: '', label: '-- Pilih Produk --' },
                              ...catalogProducts.map((p) => ({
                                value: String(p.id),
                                label: p.title,
                              })),
                            ]}
                            triggerClassName="px-3 py-2 text-xs font-semibold text-slate-800 border border-slate-200 rounded-xl bg-white hover:border-amber-300 focus:ring-2 focus:ring-amber-500 disabled:bg-slate-100 disabled:text-slate-500"
                          />

                          <input
                            type="number"
                            min="1"
                            required
                            disabled={isLocked}
                            placeholder="Jumlah"
                            value={item.quantity}
                            onChange={(e) => handleEditOrderItemChange(idx, 'quantity', e.target.value)}
                            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white outline-none disabled:bg-slate-100 disabled:text-slate-500"
                          />

                          <input
                            type="number"
                            min="0"
                            disabled={isLocked}
                            placeholder="Harga Satuan (Rp)"
                            value={item.unit_price}
                            onChange={(e) => handleEditOrderItemChange(idx, 'unit_price', e.target.value)}
                            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white outline-none font-bold disabled:bg-slate-100 disabled:text-slate-500"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            disabled={isLocked}
                            placeholder="Material"
                            value={item.material_spec}
                            onChange={(e) => handleEditOrderItemChange(idx, 'material_spec', e.target.value)}
                            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white outline-none disabled:bg-slate-100 disabled:text-slate-500"
                          />
                          <input
                            type="text"
                            disabled={isLocked}
                            placeholder="Ukuran"
                            value={item.size_spec}
                            onChange={(e) => handleEditOrderItemChange(idx, 'size_spec', e.target.value)}
                            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white outline-none disabled:bg-slate-100 disabled:text-slate-500"
                          />
                          <input
                            type="text"
                            disabled={isLocked}
                            placeholder="Catatan item"
                            value={item.customer_notes}
                            onChange={(e) => handleEditOrderItemChange(idx, 'customer_notes', e.target.value)}
                            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white outline-none disabled:bg-slate-100 disabled:text-slate-500"
                          />
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-[11px] text-slate-400">Tidak ada rincian item.</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nominal Harga Final Disepakati (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    disabled={isLocked}
                    placeholder="Masukkan nominal harga final"
                    value={editOrderForm.final_total}
                    onChange={(e) => setEditOrderForm({ ...editOrderForm, final_total: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs font-bold border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Catatan Admin
                  </label>
                  <textarea
                    rows={3}
                    disabled={isLocked}
                    placeholder="Catatan kesepakatan harga, bahan, atau jadwal produksi..."
                    value={editOrderForm.admin_notes}
                    onChange={(e) => setEditOrderForm({ ...editOrderForm, admin_notes: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none resize-none disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>

                {editingOrder.statusLogs?.length > 0 && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      Riwayat Perubahan Status
                    </p>
                    <div className="space-y-1.5">
                      {editingOrder.statusLogs.map((log, idx) => (
                        <div
                          key={log.id || idx}
                          className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600"
                        >
                          <span>
                            <strong className="text-navy-900">
                              {ORDER_STATUS_LABEL[log.to_status] || log.to_status}
                            </strong>
                            {log.note ? ` — ${log.note}` : ''}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {log.created_at
                              ? new Date(log.created_at).toLocaleString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : '-'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setEditingOrder(null)}
                    className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold"
                  >
                    Tutup
                  </button>
                  {!isLocked && (
                    <button
                      type="submit"
                      disabled={isUpdatingOrder}
                      className="px-5 py-2 rounded-xl bg-navy-900 hover:bg-slate-900 text-white font-bold inline-flex items-center gap-2 disabled:opacity-60"
                    >
                      {isUpdatingOrder && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Simpan Perubahan</span>
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* MODAL 4: CATAT PEMBAYARAN (POST /admin/orders/:id/payments) */}
      {paymentOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="flex flex-col w-full max-w-lg max-h-[90vh] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <div className="shrink-0 flex items-center justify-between bg-[#071527] px-6 py-4 text-white">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Pencatatan Pembayaran
                </p>
                <h3 className="font-mono text-sm font-extrabold">{paymentOrder.orderCode}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPaymentOrder(null)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Tagihan</span>
                  <strong className="text-navy-900">{formatRupiah(paymentOrder.finalPrice)}</strong>
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-slate-500">Sudah Dibayar</span>
                  <strong className="text-emerald-700">{formatRupiah(paymentOrder.paidAmount)}</strong>
                </div>
                <div className="flex justify-between mt-1 border-t border-slate-200 pt-1">
                  <span className="font-bold text-slate-700">Sisa Tagihan</span>
                  <strong className="text-[#996515]">
                    {formatRupiah(Math.max(0, paymentOrder.finalPrice - paymentOrder.paidAmount))}
                  </strong>
                </div>
              </div>

              {isLoadingOrderPayments ? (
                <p className="flex items-center gap-2 text-slate-500">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Memuat riwayat pembayaran...
                </p>
              ) : orderPaymentsList.length > 0 ? (
                <div className="space-y-1.5">
                  <p className="font-bold text-slate-700">Riwayat Pembayaran Pesanan Ini</p>
                  {orderPaymentsList.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
                    >
                      <div>
                        <span className="font-bold text-navy-900">{p.paymentTypeLabel}</span>
                        <span className="text-slate-400"> &middot; {p.method} &middot; {p.date}</span>
                        {p.note && <p className="text-[10px] text-slate-500">{p.note}</p>}
                      </div>
                      <span className="font-black text-emerald-700">{formatRupiah(p.amount)}</span>
                    </div>
                  ))}
                </div>
              ) : null}

              <form onSubmit={handleRecordPayment} className="space-y-3 border-t border-slate-100 pt-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nominal Pembayaran (Rp) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs font-bold border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Jenis Pembayaran *
                    </label>
                    <CustomSelect
                      ariaLabel="Jenis Pembayaran"
                      value={paymentForm.payment_type}
                      onChange={(val) =>
                        setPaymentForm({ ...paymentForm, payment_type: String(val) })
                      }
                      className="w-full"
                      options={PAYMENT_TYPE_OPTIONS}
                      triggerClassName="px-3 py-2 text-xs font-semibold text-slate-800 border border-slate-200 rounded-xl bg-white hover:border-emerald-300 focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Metode Pembayaran *
                    </label>
                    <CustomSelect
                      ariaLabel="Metode Pembayaran"
                      value={paymentForm.method}
                      onChange={(val) =>
                        setPaymentForm({ ...paymentForm, method: String(val) })
                      }
                      align="right"
                      className="w-full"
                      options={PAYMENT_METHOD_OPTIONS}
                      triggerClassName="px-3 py-2 text-xs font-semibold text-slate-800 border border-slate-200 rounded-xl bg-white hover:border-emerald-300 focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Catatan Pembayaran
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: DP 50% diterima via transfer BCA"
                    value={paymentForm.note}
                    onChange={(e) => setPaymentForm({ ...paymentForm, note: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPaymentOrder(null)}
                    className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingPayment}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-2 disabled:opacity-60"
                  >
                    {isSavingPayment && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Simpan Pembayaran</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: DETAIL PEMBAYARAN / TRANSAKSI */}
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
                  Detail Rincian Pembayaran
                </p>
                <h3 className="mt-0.5 font-mono text-sm font-extrabold">
                  {selectedTransaction.code} &middot; {selectedTransaction.orderCode}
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
                    Nama Pelanggan
                  </span>
                  <strong className="mt-0.5 block text-sm font-extrabold text-slate-900">
                    {selectedTransaction.customerName}
                  </strong>
                  {selectedTransaction.institutionName && (
                    <span className="text-[11px] text-slate-500">
                      {selectedTransaction.institutionName}
                    </span>
                  )}
                </div>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-extrabold text-emerald-700">
                  {selectedTransaction.paymentTypeLabel}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <span className="block text-[10px] font-bold uppercase text-slate-400">
                    Tanggal Pembayaran
                  </span>
                  <span className="mt-1 block font-bold text-slate-800">
                    {selectedTransaction.date}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <span className="block text-[10px] font-bold uppercase text-slate-400">
                    Metode Pembayaran
                  </span>
                  <span className="mt-1 block font-bold text-slate-800">
                    {selectedTransaction.method}
                  </span>
                </div>
              </div>

              {selectedTransaction.note && (
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <span className="block text-[10px] font-bold uppercase text-slate-400">
                    Catatan
                  </span>
                  <p className="mt-1 leading-relaxed font-medium text-slate-700">
                    {selectedTransaction.note}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between rounded-2xl border border-amber-200/80 bg-amber-50/60 p-4 text-sm font-black text-navy-900">
                <span>Nominal Dibayarkan</span>
                <span className="text-[#996515]">{formatRupiah(selectedTransaction.amount)}</span>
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

      {/* MODAL 6: DETAIL PELANGGAN (GET /admin/customers/:id) */}
      {detailCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs print:hidden"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDetailCustomer(null);
          }}
        >
          <div className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#071527] px-6 py-4 text-white border-b-2 border-[#996515]">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-gold-300">
                  Detail Profil Pelanggan
                </p>
                <h3 className="mt-0.5 text-sm font-extrabold">
                  {detailCustomer.name} (ID #{detailCustomer.id})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailCustomer(null)}
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-xs">
              {isLoadingCustomerDetail && (
                <p className="flex items-center gap-2 text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Memuat rincian terbaru pelanggan...
                </p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Sekolah / Instansi
                  </span>
                  <strong className="mt-0.5 block text-slate-900">
                    {detailCustomer.institution_name}
                  </strong>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Status Akun
                  </span>
                  <span
                    className={`mt-1 inline-block rounded px-2 py-0.5 text-[10px] font-bold ${
                      detailCustomer.is_active
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {detailCustomer.is_active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Email</span>
                  <span className="mt-0.5 block font-semibold text-slate-800">
                    {detailCustomer.email}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    No. WhatsApp
                  </span>
                  <span className="mt-0.5 block font-mono font-semibold text-slate-800">
                    {detailCustomer.phone_wa}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Alamat Pengiriman
                </span>
                <p className="mt-0.5 text-slate-700">
                  {detailCustomer.address}
                  {detailCustomer.province ? `, ${detailCustomer.province}` : ''}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3">
                  <span className="text-[10px] font-bold uppercase text-blue-800 block">
                    Total Pesanan
                  </span>
                  <strong className="mt-0.5 block text-base font-black text-blue-950">
                    {detailCustomer.orders_count}x Pesanan
                  </strong>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                  <span className="text-[10px] font-bold uppercase text-amber-900 block">
                    Total Belanja
                  </span>
                  <strong className="mt-0.5 block text-base font-black text-amber-950">
                    {formatRupiah(detailCustomer.total_spent)}
                  </strong>
                </div>
              </div>

              {Array.isArray(detailCustomer.orders) && detailCustomer.orders.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    Riwayat Pesanan Pelanggan
                  </p>
                  <div className="space-y-2 max-h-44 overflow-y-auto">
                    {detailCustomer.orders.map((ord) => (
                      <div
                        key={ord.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
                      >
                        <div>
                          <span className="font-mono font-bold text-navy-900">{ord.orderCode}</span>
                          <span className="ml-2 text-[10px] text-slate-500">{ord.eventDate}</span>
                          <p className="text-[10px] text-slate-600">{ord.status}</p>
                        </div>
                        <strong className="text-xs font-extrabold text-amber-900">
                          {formatRupiah(ord.finalPrice)}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    const target = detailCustomer;
                    setDetailCustomer(null);
                    openEditCustomerModal(target);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-navy-900 hover:bg-slate-50"
                >
                  Edit Pelanggan
                </button>
                <button
                  type="button"
                  onClick={() => setDetailCustomer(null)}
                  className="rounded-xl bg-navy-900 px-5 py-2 text-xs font-bold text-white hover:bg-navy-800"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <AdminImportModal
        isOpen={Boolean(importEntity)}
        entity={importEntity || 'customers'}
        onClose={() => setImportEntity(null)}
        onImportSuccess={async (data) => {
          await loadAllAdminData();
          if (
            importEntity === 'orders' ||
            Number(data?.categories_created || 0) > 0 ||
            Number(data?.products_created || 0) > 0
          ) {
            await onCatalogUpdated?.();
          }
        }}
        onToast={showToast}
      />

      {showLockConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-lock-confirm-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowLockConfirm(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs print:hidden"
        >
          <div className="w-full max-w-sm rounded-3xl border border-navy-700/80 bg-navy-900 p-6 text-white shadow-2xl">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-amber-400/30 bg-[#996515]/25 text-amber-300">
              <LogOut className="h-5 w-5" />
            </div>
            <h2 id="admin-lock-confirm-title" className="text-base font-extrabold text-white">
              {ta.lockModal.title}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {ta.lockModal.desc}
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowLockConfirm(false)}
                className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200 transition hover:bg-white/10 hover:text-white"
              >
                {ta.lockModal.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLockConfirm(false);
                  onLockPanel();
                }}
                className="rounded-full bg-[#996515] px-5 py-2 text-xs font-extrabold text-white shadow-md shadow-black/20 transition hover:bg-[#b57a1d]"
              >
                {ta.lockModal.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-6 left-6 z-50 max-w-sm rounded-xl bg-navy-900 px-4 py-3 text-xs font-semibold text-white shadow-xl print:hidden"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
