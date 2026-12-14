import React, { useCallback, useEffect, useState } from 'react';
import {
  ClipboardList,
  Headphones,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PackageCheck,
  Settings,
  ShoppingBag,
  ShoppingCart,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { PRODUCTS, WORKSHOP_INFO } from '../data/mockData';
import CustomerOverview from './CustomerOverview';
import CustomerMarketplace from './CustomerMarketplace';
import OrderHistory from './OrderHistory';
import OrderSummaryDrawer from './OrderSummaryDrawer';
import OrderTrackingPage from './OrderTrackingPage';
import ProfilePage from './ProfilePage';
import { authApi, getToken, ordersApi, setStoredUser } from '../services/api';
import { mapBackendOrderToCustomerOrder } from '../utils/mappers';

const CUSTOMER_NAVIGATION = [
  { id: 'overview', label: 'Ringkasan Akun', icon: LayoutDashboard },
  { id: 'marketplace', label: 'Marketplace Produk', icon: ShoppingBag },
  { id: 'tracking', label: 'Pelacakan Pesanan', icon: MapPin },
  { id: 'history', label: 'Riwayat & Repeat Order', icon: ClipboardList },
  { id: 'profile', label: 'Pengaturan Profil', icon: Settings },
];

const getPageFromHash = () => {
  const pageId = window.location.hash.split('/')[1];
  return CUSTOMER_NAVIGATION.some((page) => page.id === pageId) ? pageId : 'overview';
};

function buildProfileState(src = {}) {
  return {
    id: src?.id,
    name: src?.name || 'Pelanggan',
    email: src?.email || '',
    phone_wa: src?.phone_wa || '',
    institution_name: src?.institution_name || '',
    province: src?.province || '',
    address: src?.address || '',
    avatar_url: src?.avatar_url || null,
    role: src?.role || 'customer',
  };
}

export default function CustomerDashboard({
  customer,
  products = PRODUCTS,
  categories = [],
  storeInfo = WORKSHOP_INFO,
  onProfileUpdated,
  onNavigate,
  onLogout,
}) {
  const [activePage, setActivePage] = useState(getPageFromHash);
  const [notice, setNotice] = useState('');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [profile, setProfile] = useState(() => buildProfileState(customer));
  const [cart, setCart] = useState([]); // [{ id, quantity, customer_notes }]
  const [orders, setOrders] = useState([]);
  const [orderSummary, setOrderSummary] = useState(null);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [selectedTrackingOrderId, setSelectedTrackingOrderId] = useState(null);
  const [isOrderSummaryOpen, setIsOrderSummaryOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const showNotice = useCallback((message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 4000);
  }, []);

  const refreshOrders = useCallback(async () => {
    if (!getToken()) return [];
    setOrdersLoading(true);
    try {
      const [ordersRes, summaryRes] = await Promise.allSettled([
        ordersApi.getOrders({ limit: 50 }),
        ordersApi.getSummary(),
      ]);
      if (summaryRes.status === 'fulfilled' && summaryRes.value?.data) {
        setOrderSummary(summaryRes.value.data);
      }
      if (ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value?.data)) {
        const mapped = ordersRes.value.data.map(mapBackendOrderToCustomerOrder);
        setOrders(mapped);
        return mapped;
      }
      return [];
    } catch {
      return [];
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (customer) {
      setProfile(buildProfileState(customer));
    }
  }, [customer]);

  useEffect(() => {
    if (!getToken()) return;
    authApi
      .me()
      .then((res) => {
        const user = res?.data?.user;
        if (user) {
          setProfile(buildProfileState(user));
          setStoredUser(user);
        }
      })
      .catch(() => {});

    refreshOrders();
  }, [refreshOrders]);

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

  const activeNavIndex = Math.max(
    0,
    CUSTOMER_NAVIGATION.findIndex((item) => item.id === activePage)
  );

  const marketplaceProducts = products.length > 0 ? products : PRODUCTS;

  const cartItems = cart
    .map((item) => ({
      ...item,
      product: marketplaceProducts.find((product) => String(product.id) === String(item.id)),
    }))
    .filter((item) => item.product);
  const cartItemCount = cartItems.reduce((total, item) => total + item.quantity, 0);

  const addToCart = (product) => {
    if (product?.is_available === false) {
      showNotice('Produk sedang tidak tersedia.');
      return;
    }
    setCart((items) => {
      const existingItem = items.find((item) => String(item.id) === String(product.id));
      if (existingItem) {
        return items.map((item) =>
          String(item.id) === String(product.id)
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...items, { id: product.id, quantity: 1, customer_notes: '' }];
    });
    showNotice(`${product.title} ditambahkan ke ringkasan pesanan.`);
  };

  const updateCartQuantity = (productId, quantity) => {
    setCart((items) =>
      items.map((item) =>
        String(item.id) === String(productId)
          ? { ...item, quantity: Math.max(1, quantity) }
          : item
      )
    );
  };

  const updateCartItemNotes = (productId, customer_notes) => {
    setCart((items) =>
      items.map((item) =>
        String(item.id) === String(productId) ? { ...item, customer_notes } : item
      )
    );
  };

  const removeCartItem = (productId) => {
    setCart((items) => items.filter((item) => String(item.id) !== String(productId)));
  };

  const handleCreateOrder = async (payload) => {
    const res = await ordersApi.createOrder(payload);
    const createdOrder = res?.data?.order;
    const waUrl = res?.data?.wa_url;

    if (waUrl) {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      if (createdOrder?.id) {
        ordersApi.waRedirect(createdOrder.id).catch(() => {});
      }
    }

    await refreshOrders();
    setCart([]);
    setIsOrderSummaryOpen(false);
    if (createdOrder) {
      setSelectedTrackingOrderId(createdOrder.order_code || String(createdOrder.id));
    }
    navigateToPage('tracking');
    showNotice(
      `Pesanan ${createdOrder?.order_code || ''} berhasil disimpan dan diarahkan ke WhatsApp.`
    );
  };

  const handleRepeatOrder = async (order) => {
    if (!order?.backendId) return;
    try {
      const res = await ordersApi.repeatOrder(order.backendId);
      const repeatedOrder = res?.data?.order;
      const waUrl = res?.data?.wa_url;

      if (waUrl) {
        window.open(waUrl, '_blank', 'noopener,noreferrer');
        if (repeatedOrder?.id) {
          ordersApi.waRedirect(repeatedOrder.id).catch(() => {});
        }
      }

      await refreshOrders();
      if (repeatedOrder) {
        setSelectedTrackingOrderId(repeatedOrder.order_code || String(repeatedOrder.id));
      }
      showNotice(
        `Repeat order ${repeatedOrder?.order_code || ''} berhasil dibuat & siap dikonfirmasi via WhatsApp.`
      );
    } catch (err) {
      showNotice(err.message || 'Gagal membuat repeat order.');
    }
  };

  const handleSaveProfile = async (updatedForm) => {
    const payload = {
      name: updatedForm.name.trim(),
      phone_wa: updatedForm.phone_wa.trim(),
      institution_name: updatedForm.institution_name.trim(),
      province: (updatedForm.province || '').trim(),
      address: updatedForm.address.trim(),
    };
    const res = await authApi.updateMe(payload);
    const updatedUser = res?.data?.user || {
      ...profile,
      ...payload,
    };
    setProfile(buildProfileState(updatedUser));
    setStoredUser(updatedUser);
    onProfileUpdated?.(updatedUser);
    showNotice('Perubahan profil berhasil disimpan ke server.');
  };

  const handleAvatarUpdated = (updatedUser) => {
    if (!updatedUser) return;
    setProfile(buildProfileState(updatedUser));
    setStoredUser(updatedUser);
    onProfileUpdated?.(updatedUser);
  };

  const handleTrackOrder = (order) => {
    setSelectedTrackingOrderId(order.orderCode || order.id);
    navigateToPage('tracking');
  };

  const renderPage = () => {
    if (activePage === 'overview') {
      return (
        <CustomerOverview
          profile={profile}
          orders={orders}
          orderSummary={orderSummary}
          onNavigatePage={navigateToPage}
          onTrackOrder={handleTrackOrder}
        />
      );
    }

    if (activePage === 'marketplace') {
      return (
        <CustomerMarketplace
          products={marketplaceProducts}
          categories={categories}
          onAddToCart={addToCart}
        />
      );
    }

    if (activePage === 'tracking') {
      return (
        <OrderTrackingPage
          orders={orders}
          selectedOrderId={selectedTrackingOrderId}
          onSelectOrder={setSelectedTrackingOrderId}
          customer={profile}
          storeInfo={storeInfo}
          onBrowseCatalog={() => navigateToPage('marketplace')}
        />
      );
    }

    if (activePage === 'profile') {
      return (
        <ProfilePage
          customer={profile}
          onSave={handleSaveProfile}
          onAvatarUpdated={handleAvatarUpdated}
          onNotice={showNotice}
          onCancel={() => navigateToPage('overview')}
        />
      );
    }

    return (
      <OrderHistory
        orders={orders}
        isLoading={ordersLoading}
        onRepeatOrder={handleRepeatOrder}
        onTrackOrder={handleTrackOrder}
        storeInfo={storeInfo}
      />
    );
  };

  const waNumber = storeInfo?.whatsappNumber || WORKSHOP_INFO.whatsappNumber;

  return (
    <div className="customer-dashboard min-h-screen bg-[#f6f8fb] font-sans text-slate-800">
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
          onClick={() => onNavigate?.('landing')}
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
                Drumband &amp; Kostum
                <span className="block">Yogyakarta</span>
              </small>
            </span>
          )}
        </button>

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
          {CUSTOMER_NAVIGATION.map(({ id, label, icon: Icon }) => (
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
              {isSidebarOpen && <span className="flex-1 truncate">{label}</span>}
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
              title={!isSidebarOpen ? `${profile.name} (Pelanggan)` : undefined}
              className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gold-400 text-sm font-extrabold text-navy-900"
            >
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                (profile.name || 'P').slice(0, 1).toUpperCase()
              )}
            </div>
            {isSidebarOpen && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-extrabold text-white">{profile.name}</p>
                <p className="mt-0.5 truncate text-[10px] font-medium text-slate-300">
                  {profile.institution_name || 'Pelanggan'}
                </p>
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
              <button
                type="button"
                onClick={() => {
                  setIsMobileSidebarOpen(false);
                  onNavigate?.('landing');
                }}
                className="flex items-center gap-2.5 text-left"
              >
                <img
                  src="/logo.jpg"
                  alt="Marching Pose"
                  className="h-9 w-9 rounded-xl border-2 border-gold-400 object-cover"
                />
                <span>
                  <strong className="block text-sm font-extrabold text-white">Marching Pose</strong>
                  <small className="block text-[9px] font-bold uppercase leading-tight tracking-wider text-gold-300">
                    Drumband &amp; Kostum
                    <span className="block">Yogyakarta</span>
                  </small>
                </span>
              </button>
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
              {CUSTOMER_NAVIGATION.map(({ id, label, icon: Icon }) => (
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
                </button>
              ))}
            </nav>

            <div className="mt-auto pt-4">
              <div className="flex items-center gap-3 rounded-2xl border border-navy-700 bg-navy-800 p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gold-400 text-sm font-extrabold text-navy-900">
                  {profile.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={profile.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (profile.name || 'P').slice(0, 1).toUpperCase()
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-white">{profile.name}</p>
                  <p className="mt-0.5 truncate text-[10px] font-medium text-slate-300">
                    {profile.institution_name || 'Pelanggan'}
                  </p>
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
                  Portal Pelanggan / {profile.institution_name || 'Akun Pelanggan'}
                </p>
                <h1 className="truncate text-sm font-extrabold text-navy-900 sm:text-base">
                  Selamat Datang, {profile.name}
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigateToPage('history')}
                className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[10px] font-bold text-navy-800 transition hover:bg-slate-100 sm:flex"
              >
                <PackageCheck className="h-3.5 w-3.5 text-navy-700" />
                {orderSummary?.total_orders ?? orders.length} Pesanan
              </button>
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
                href={`https://wa.me/${waNumber}`}
                target="_blank"
                rel="noreferrer"
                aria-label="Butuh bantuan? Hubungi via WhatsApp"
                title="Butuh bantuan? Hubungi via WhatsApp"
                className="rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-emerald-700 transition hover:bg-emerald-100"
              >
                <Headphones className="h-4 w-4" />
              </a>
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
        profile={profile}
        onUpdateQuantity={updateCartQuantity}
        onUpdateItemNotes={updateCartItemNotes}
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
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl bg-navy-900 px-4 py-3 text-xs font-semibold text-white shadow-xl"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
