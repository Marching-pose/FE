import React, { useEffect, useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Headphones,
  LogOut,
  MapPin,
  Menu,
  PackageCheck,
  ShoppingBag,
  ShoppingCart,
  Settings,
  X,
} from 'lucide-react';
import { CUSTOMER_PROFILE } from '../data/customerData';
import {
  ORDERS_UPDATED_EVENT,
  completeSimulatedPayment,
  createSharedOrder,
  getCustomerOrders,
} from '../data/orderStore';
import { PRODUCTS } from '../data/mockData';
import { CUSTOMER_MARKETPLACE_PRODUCTS } from '../data/customerMarketplaceProducts';
import CustomerMarketplace from './CustomerMarketplace';
import OrderHistory from './OrderHistory';
import OrderSummaryDrawer from './OrderSummaryDrawer';
import OrderTrackingPage from './OrderTrackingPage';
import ProfilePage from './ProfilePage';
import { authApi, getToken, ordersApi, setStoredUser } from '../services/api';

const MARKETPLACE_PRODUCTS = [...PRODUCTS, ...CUSTOMER_MARKETPLACE_PRODUCTS];

const CUSTOMER_NAVIGATION = [
  { id: 'marketplace', label: 'Marketplace Produk', icon: ShoppingBag },
  { id: 'history', label: 'Riwayat & Repeat Order', icon: ClipboardList },
  { id: 'tracking', label: 'Pelacakan Pesanan', icon: MapPin },
  { id: 'profile', label: 'Pengaturan Profil', icon: Settings },
];

const getPageFromHash = () => {
  const pageId = window.location.hash.split('/')[1];
  return CUSTOMER_NAVIGATION.some((page) => page.id === pageId) ? pageId : 'marketplace';
};

export default function CustomerDashboard({ customer = CUSTOMER_PROFILE, products = [], onLogout }) {
  const [activePage, setActivePage] = useState(getPageFromHash);
  const [notice, setNotice] = useState('');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const buildProfileState = (src) => {
    const isLoggedIn = Boolean(getToken());
    const fallback = isLoggedIn ? {} : CUSTOMER_PROFILE;
    return {
      ...fallback,
      ...src,
      contactName: src?.contactName || src?.name || fallback.contactName || 'Pelanggan',
      origin: src?.origin || fallback.origin || 'Yogyakarta',
      whatsapp: src?.whatsapp || src?.phone_wa || src?.phone || fallback.whatsapp || '',
      address: src?.address || fallback.address || '',
    };
  };

  const [profile, setProfile] = useState(() => buildProfileState(customer));
  const [deliveryAddress, setDeliveryAddress] = useState(() => buildProfileState(customer).address);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState(() => (getToken() ? [] : getCustomerOrders()));

  useEffect(() => {
    const nextProfile = buildProfileState(customer);
    setProfile(nextProfile);
    setDeliveryAddress(nextProfile.address);
  }, [customer]);

  useEffect(() => {
    if (!getToken()) return;
    ordersApi
      .getOrders({ limit: 50 })
      .then((res) => {
        if (Array.isArray(res?.data)) {
          const statusTypeMap = {
            menunggu_dp: 'pending',
            dalam_produksi: 'progress',
            siap_kirim: 'progress',
            selesai: 'complete',
            dibatalkan: 'cancelled',
          };
          const statusLabelMap = {
            menunggu_dp: 'Menunggu DP',
            dalam_produksi: 'Sedang Produksi',
            siap_kirim: 'Siap Kirim',
            selesai: 'Selesai',
            dibatalkan: 'Dibatalkan',
          };
          const mapped = res.data.map((o) => ({
            id: o.order_code || String(o.id),
            backendId: o.id,
            orderStatus: o.order_status,
            date: o.created_at
              ? new Date(o.created_at).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })
              : '-',
            school: customer?.institution_name || customer?.school || '-',
            status: statusLabelMap[o.order_status] || o.order_status,
            statusType: statusTypeMap[o.order_status] || 'pending',
            category: 'Pesanan',
            title: `Pesanan ${o.order_code}`,
            description: `${o.items_count || 1} item pesanan · Skema: ${
              o.payment_scheme === 'dp_50' ? 'DP 50%' : 'Pelunasan'
            }`,
            image: '/costumes/seragam-pasukan-drumband.jpg',
            total: Number(o.final_total ?? o.estimated_total ?? 0),
            dpAmount: Number(o.estimated_dp_amount ?? 0),
            itemsCount: Number(o.items_count || 1),
            items: `${o.items_count || 1} unit`,
            canRepeat: o.order_status === 'selesai',
          }));
          setOrders(mapped);
        }
      })
      .catch(() => {
        // Keep empty orders if request fails while logged in
      });
  }, [customer]);
  const [isOrderSummaryOpen, setIsOrderSummaryOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const activeNavIndex = Math.max(
    0,
    CUSTOMER_NAVIGATION.findIndex((item) => item.id === activePage)
  );

  const marketplaceProducts = products.length > 0 ? products : MARKETPLACE_PRODUCTS;

  const cartItems = cart
    .map((item) => ({
      ...item,
      product: marketplaceProducts.find((product) => product.id === item.id),
    }))
    .filter((item) => item.product);
  const cartItemCount = cartItems.reduce((total, item) => total + item.quantity, 0);

  const addToCart = (product) => {
    setCart((items) => {
      const existingItem = items.find((item) => item.id === product.id);
      if (existingItem) {
        return items.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...items, { id: product.id, quantity: 1 }];
    });
    showNotice(`${product.title} ditambahkan ke ringkasan pesanan.`);
  };

  const updateCartQuantity = (productId, quantity) => {
    setCart((items) =>
      items.map((item) =>
        item.id === productId ? { ...item, quantity: Math.max(1, quantity) } : item
      )
    );
  };

  const removeCartItem = (productId) => {
    setCart((items) => items.filter((item) => item.id !== productId));
  };

  useEffect(() => {
    if (getToken()) return;
    const refreshOrders = () => setOrders(getCustomerOrders());
    window.addEventListener(ORDERS_UPDATED_EVENT, refreshOrders);
    window.addEventListener('storage', refreshOrders);
    return () => {
      window.removeEventListener(ORDERS_UPDATED_EVENT, refreshOrders);
      window.removeEventListener('storage', refreshOrders);
    };
  }, []);

  const handleCreateOrder = async ({
    cartItems: orderedItems,
    itemCount: totalUnits,
    orderType,
    paymentPlan,
    paymentMethod,
    duration,
    eventDate,
    notes,
    rentalTotal,
    dpAmount,
  }) => {
    const firstItem = orderedItems[0]?.product;
    const extraCount = orderedItems.length - 1;
    const orderTitle = extraCount > 0
      ? `${firstItem?.title || 'Pesanan'} (+${extraCount} produk lainnya)`
      : firstItem?.title || 'Pesanan Baru';
    const itemSummary = orderedItems
      .map(({ product, quantity }) => `${product.title} (${quantity} ${product.priceUnit})`)
      .join(', ');
    const paymentSchemeLabel = paymentPlan === 'dp' ? 'DP 50%' : 'Pelunasan (Full)';
    const formattedDate = eventDate
      ? new Date(`${eventDate}T00:00:00`).toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : new Date().toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });

    let backendOrder = null;
    const hasNumericProductIds = orderedItems.every(({ product }) => Number.isInteger(Number(product.id)) && Number(product.id) > 0);
    if (getToken() && hasNumericProductIds) {
      try {
        const res = await ordersApi.createOrder({
          recipient_name: profile.contactName || profile.name || 'Pemesan',
          recipient_phone: profile.whatsapp || '081234567890',
          shipping_address: deliveryAddress || profile.address || 'Alamat Pengiriman',
          payment_scheme: paymentPlan === 'dp' ? 'dp_50' : 'full_payment',
          items: orderedItems.map(({ product, quantity }) => ({
            product_id: Number(product.id),
            quantity,
            customer_notes: notes || undefined,
          })),
        });
        backendOrder = res?.data?.order || null;
        if (res?.data?.wa_url) {
          window.open(res.data.wa_url, '_blank');
          if (backendOrder?.id) {
            ordersApi.waRedirect(backendOrder.id).catch(() => {});
          }
        }
      } catch (err) {
        showNotice(err.message || 'Gagal menyimpan pesanan ke server, disimpan sementara di sesi.');
      }

      const newOrder = {
        id: backendOrder?.order_code || `HRM-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 900))}`,
        backendId: backendOrder?.id,
        orderStatus: backendOrder?.order_status || 'menunggu_dp',
        date: formattedDate,
        school: profile.school,
        status: 'Menunggu DP',
        statusType: 'pending',
        category: orderType === 'sewa' ? 'Sewa' : 'Pembelian',
        title: orderTitle,
        description: `${itemSummary}. Skema: ${paymentSchemeLabel} via ${paymentMethod}${
          orderType === 'sewa' ? ` (${duration} hari)` : ''
        }.${notes ? ` Catatan: ${notes}` : ''}`,
        image: firstItem?.image || '/costumes/seragam-pasukan-drumband.jpg',
        total: backendOrder ? Number(backendOrder.estimated_total || 0) : orderType === 'sewa' ? rentalTotal : 0,
        dpAmount: backendOrder ? Number(backendOrder.estimated_dp_amount || 0) : orderType === 'sewa' ? dpAmount : 0,
        paymentPlan,
        paymentMethod,
        itemsCount: totalUnits,
        items: `${totalUnits} unit`,
        canRepeat: false,
      };
      setOrders((prev) => [newOrder, ...prev]);
    } else {
      createSharedOrder({
        cartItems: orderedItems,
        itemCount: totalUnits,
        orderType,
        paymentPlan,
        paymentMethod,
        duration,
        eventDate,
        notes,
        rentalTotal,
        dpAmount,
        profile,
        deliveryAddress,
      });
      setOrders(getCustomerOrders());
    }

    setCart([]);
    setIsOrderSummaryOpen(false);
    navigateToPage('history');
    showNotice('Pesanan dikonfirmasi via WhatsApp, masuk riwayat & diteruskan ke Admin.');
  };

  const handlePayOrder = (orderId, paymentData) => {
    if (getToken()) {
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? {
                ...order,
                orderStatus: 'dalam_produksi',
                status: 'Sedang Produksi',
                statusType: 'progress',
              }
            : order
        )
      );
    } else {
      completeSimulatedPayment(orderId, paymentData);
      setOrders(getCustomerOrders());
    }
    showNotice(`Pembayaran simulasi via ${paymentData.paymentMethod} berhasil! Pesanan masuk tahap produksi.`);
  };

  useEffect(() => {
    const syncPageFromHash = () => {
      const hash = window.location.hash;
      if (hash !== '#customer' && !hash.startsWith('#customer/')) return;

      const pageId = getPageFromHash();
      if (hash !== `#customer/${pageId}`) {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}#customer/${pageId}`
        );
      }
      setActivePage(pageId);
    };

    syncPageFromHash();
    window.addEventListener('hashchange', syncPageFromHash);
    return () => window.removeEventListener('hashchange', syncPageFromHash);
  }, []);

  const navigateToPage = (pageId) => {
    setActivePage(pageId);
    const nextHash = `#customer/${pageId}`;
    if (window.location.hash !== nextHash) window.location.hash = nextHash;
  };

  const showNotice = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3500);
  };

  const renderPage = () => {
    if (activePage === 'marketplace') {
      return (
        <CustomerMarketplace
          products={marketplaceProducts}
          cartItemCount={cartItemCount}
          onAddToCart={addToCart}
          onOpenOrderSummary={() => setIsOrderSummaryOpen(true)}
        />
      );
    }

    if (activePage === 'tracking') {
      return (
        <OrderTrackingPage
          orders={orders}
          customer={profile}
          onBrowseCatalog={() => navigateToPage('marketplace')}
        />
      );
    }

    if (activePage === 'profile') {
      return (
        <ProfilePage
          customer={profile}
          onSave={async (updatedProfile) => {
            setProfile(updatedProfile);
            setDeliveryAddress(updatedProfile.address);
            if (getToken()) {
              try {
                const res = await authApi.updateMe({
                  name: updatedProfile.contactName || updatedProfile.name,
                  institution_name: updatedProfile.school,
                  phone_wa: updatedProfile.whatsapp,
                  address: updatedProfile.address,
                });
                if (res?.data?.user) setStoredUser(res.data.user);
                showNotice('Perubahan profil berhasil disimpan ke server.');
                return;
              } catch (err) {
                showNotice(err.message || 'Profil disimpan lokal (gagal sinkron ke server).');
                return;
              }
            }
            showNotice('Perubahan profil tersimpan di sesi ini.');
          }}
          onCancel={() => navigateToPage('history')}
        />
      );
    }

    return (
      <OrderHistory
        orders={orders}
        onRepeatOrder={async (order) => {
          if (getToken() && order?.backendId) {
            try {
              const res = await ordersApi.repeatOrder(order.backendId);
              if (res?.data?.wa_url) window.open(res.data.wa_url, '_blank');
              showNotice('Repeat order berhasil dibuat & siap dikonfirmasi via WhatsApp.');
              return;
            } catch (err) {
              showNotice(err.message || 'Gagal membuat repeat order.');
              return;
            }
          }
          showNotice('Pesanan ulang siap dikonsultasikan dengan tim kami.');
        }}
        onPayOrder={handlePayOrder}
      />
    );
  };

  return (
    <div className="customer-dashboard min-h-screen bg-[#f6f8fb] font-sans text-slate-800">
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

        <a
          href="#"
          className={`mb-8 flex items-center gap-3 ${isSidebarOpen ? 'px-2' : 'justify-center px-0'}`}
        >
          <img src="/logo.jpg" alt="Marching Pose" className="h-10 w-10 shrink-0 rounded-xl border-2 border-gold-400 object-cover" />
          {isSidebarOpen && (
            <span className="min-w-0">
              <strong className="block truncate text-sm font-extrabold text-white">Marching Pose</strong>
              <small className="block text-[10px] font-bold uppercase leading-tight tracking-wider text-gold-300">
                Drumband &amp; Kostum
                <span className="block">Yogyakarta</span>
              </small>
            </span>
          )}
        </a>

        {isSidebarOpen && (
          <p className="mb-2 px-3 text-[9px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
            Menu pelanggan
          </p>
        )}
        <nav className="relative flex flex-col gap-1.5">
          <span
            aria-hidden="true"
            style={{ transform: `translateY(calc(${activeNavIndex} * (2.5rem + 0.375rem)))` }}
            className="pointer-events-none absolute inset-x-0 top-0 h-10 rounded-xl bg-[#996515] shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
          {CUSTOMER_NAVIGATION.map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              type="button"
              title={!isSidebarOpen ? label : undefined}
              onClick={() => navigateToPage(id)}
              className={`relative z-10 flex h-10 w-full items-center rounded-xl text-left text-xs font-bold transition-colors duration-200 ${
                isSidebarOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
              } ${
                activePage === id
                  ? 'text-white'
                  : 'text-slate-200 hover:bg-navy-800/70 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {isSidebarOpen && (
                <>
                  <span className="flex-1 truncate">{label}</span>
                  {badge && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[8px] font-extrabold ${
                        activePage === id ? 'bg-navy-900 text-gold-300' : 'bg-gold-500/20 text-gold-300'
                      }`}
                    >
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
              title={!isSidebarOpen ? `${profile.contactName} (${profile.origin || 'Pelanggan'})` : undefined}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-400 text-sm font-extrabold text-navy-900"
            >
              {(profile.contactName || 'P').slice(0, 1).toUpperCase()}
            </div>
            {isSidebarOpen && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-extrabold text-white">{profile.contactName}</p>
                <p className="mt-0.5 truncate text-[10px] font-medium text-slate-300">{profile.origin || 'Pelanggan'}</p>
              </div>
            )}
            {onLogout && (
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                aria-label="Keluar Akun"
                title="Keluar Akun"
                className="shrink-0 rounded-lg p-1.5 text-slate-300 transition hover:bg-rose-500/20 hover:text-rose-300"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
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
              <a href="#" className="flex items-center gap-2.5">
                <img src="/logo.jpg" alt="Marching Pose" className="h-9 w-9 rounded-xl border-2 border-gold-400 object-cover" />
                <span>
                  <strong className="block text-sm font-extrabold text-white">Marching Pose</strong>
                  <small className="block text-[9px] font-bold uppercase leading-tight tracking-wider text-gold-300">
                    Drumband &amp; Kostum
                    <span className="block">Yogyakarta</span>
                  </small>
                </span>
              </a>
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
              Menu pelanggan
            </p>
            <nav className="relative flex flex-col gap-1.5">
              <span
                aria-hidden="true"
                style={{ transform: `translateY(calc(${activeNavIndex} * (2.5rem + 0.375rem)))` }}
                className="pointer-events-none absolute inset-x-0 top-0 h-10 rounded-xl bg-[#996515] shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              />
              {CUSTOMER_NAVIGATION.map(({ id, label, icon: Icon, badge }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    navigateToPage(id);
                    setIsMobileSidebarOpen(false);
                  }}
                  className={`relative z-10 flex h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-bold transition-colors duration-200 ${
                    activePage === id
                      ? 'text-white'
                      : 'text-slate-200 hover:bg-navy-800/70 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1">{label}</span>
                  {badge && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[8px] font-extrabold ${
                        activePage === id ? 'bg-navy-900 text-gold-300' : 'bg-gold-500/20 text-gold-300'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            <div className="mt-auto pt-4">
              <div className="flex items-center gap-3 rounded-2xl border border-navy-700 bg-navy-800 p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-400 text-sm font-extrabold text-navy-900">
                  {(profile.contactName || 'P').slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-white">{profile.contactName}</p>
                  <p className="mt-0.5 truncate text-[10px] font-medium text-slate-300">{profile.origin || 'Pelanggan'}</p>
                </div>
                {onLogout && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileSidebarOpen(false);
                      setShowLogoutConfirm(true);
                    }}
                    aria-label="Keluar Akun"
                    title="Keluar Akun"
                    className="shrink-0 rounded-lg p-1.5 text-slate-300 transition hover:bg-rose-500/20 hover:text-rose-300"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      <div className={`transition-all duration-300 ${isSidebarOpen ? 'lg:pl-64' : 'lg:pl-20'}`}>
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-7">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(true)}
                aria-label="Buka menu sidebar"
                className="inline-flex rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 hover:text-navy-900 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <img src="/logo.jpg" alt="" className="h-8 w-8 rounded-lg object-cover lg:hidden" />
              <div>
                <p className="text-[10px] font-semibold text-slate-400">
                  Portal Pelanggan / {profile.origin || 'Pelanggan'}
                </p>
                <h1 className="truncate text-sm font-extrabold text-navy-900 sm:text-base">
                  Selamat Datang, {profile.contactName.split(' ').slice(-2).join(' ')}
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[10px] font-bold text-navy-800 sm:flex">
                <PackageCheck className="h-3.5 w-3.5 text-navy-700" />
                Semua pesanan Anda
              </div>
              <button
                type="button"
                onClick={() => setIsOrderSummaryOpen(true)}
                aria-label="Ringkasan Pesanan"
                title="Ringkasan Pesanan"
                className="relative rounded-lg border border-gold-200 bg-gold-50 p-2 text-[#996515] transition hover:bg-gold-100"
              >
                <ShoppingCart className="h-4 w-4" />
                {cartItemCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-navy-900 px-1 text-[9px] font-extrabold text-white">
                    {cartItemCount}
                  </span>
                )}
              </button>
              <a
                href="https://wa.me/6281251316106"
                target="_blank"
                rel="noreferrer"
                aria-label="Butuh bantuan? Hubungi via WhatsApp"
                title="Butuh bantuan? Hubungi via WhatsApp"
                className="rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-emerald-700 transition hover:bg-emerald-100"
              >
                <Headphones className="h-4 w-4" />
              </a>
              <button
                type="button"
                aria-label="Notifikasi"
                className="relative rounded-lg border border-slate-200 bg-slate-50 p-2 text-navy-900 transition hover:bg-slate-100"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-rose-500" />
              </button>
            </div>
          </div>
        </header>

        <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
          {CUSTOMER_NAVIGATION.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => navigateToPage(id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-[10px] font-bold ${
                activePage === id ? 'bg-navy-900 text-white' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </nav>

        <main className="mx-auto max-w-[1440px] p-4 sm:p-7">{renderPage()}</main>
      </div>

      <OrderSummaryDrawer
        isOpen={isOrderSummaryOpen}
        onClose={() => setIsOrderSummaryOpen(false)}
        cartItems={cartItems}
        itemCount={cartItemCount}
        deliveryAddress={deliveryAddress}
        onDeliveryAddressChange={setDeliveryAddress}
        onUpdateQuantity={updateCartQuantity}
        onRemoveItem={removeCartItem}
        onSubmitOrder={handleCreateOrder}
        onNotice={showNotice}
      />

      {showLogoutConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <LogOut className="h-5 w-5" />
            </div>
            <h2 id="logout-confirm-title" className="text-base font-extrabold text-slate-900">
              Yakin ingin keluar?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Anda akan keluar dari Portal Pelanggan dan diarahkan ke halaman Login / Register.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  onLogout();
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
              >
                Ya, Keluar
              </button>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div role="status" className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl bg-navy-900 px-4 py-3 text-xs font-semibold text-white shadow-xl">
          {notice}
        </div>
      )}
    </div>
  );
}
