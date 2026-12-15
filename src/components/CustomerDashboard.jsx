import React, { useCallback, useEffect, useState } from 'react';
import {
  ClipboardList,
  Globe,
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
import { useLanguage } from '../context/LanguageContext';
import CustomerOverview from './CustomerOverview';
import CustomerMarketplace from './CustomerMarketplace';
import OrderHistory from './OrderHistory';
import OrderSummaryDrawer from './OrderSummaryDrawer';
import OrderTrackingPage from './OrderTrackingPage';
import ProfilePage from './ProfilePage';
import { authApi, getToken, ordersApi, setStoredUser } from '../services/api';
import { mapBackendOrderToCustomerOrder, normalizeStoreWaUrl } from '../utils/mappers';

const CUSTOMER_NAVIGATION_META = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'marketplace', icon: ShoppingBag },
  { id: 'tracking', icon: MapPin },
  { id: 'history', icon: ClipboardList },
  { id: 'profile', icon: Settings },
];

const getPageFromHash = () => {
  const pageId = window.location.hash.split('/')[1];
  return CUSTOMER_NAVIGATION_META.some((page) => page.id === pageId) ? pageId : 'overview';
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
  const { lang, setLang, t } = useLanguage();
  const tc = t.customer;
  const navigationItems = CUSTOMER_NAVIGATION_META.map((item) => ({
    ...item,
    label: tc.nav[item.id] || item.id,
  }));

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
    navigationItems.findIndex((item) => item.id === activePage)
  );

  const marketplaceProducts = Array.isArray(products) ? products : [];

  const cartItems = cart
    .map((item) => {
      const baseProduct = marketplaceProducts.find(
        (product) =>
          String(product.id) === String(item.id) ||
          (Array.isArray(product.variants) &&
            product.variants.some(
              (v) => String(v.productId) === String(item.backendProductId ?? item.id)
            ))
      );
      if (!baseProduct) return null;
      const effectivePrice =
        item.hasVariantPrice !== undefined
          ? item.variantPrice
          : baseProduct.price;
      return {
        ...item,
        cartKey: item.cartKey || String(item.id),
        product: {
          ...baseProduct,
          id: item.backendProductId ?? baseProduct.id,
          title: item.variantRawTitle || baseProduct.title,
          price: effectivePrice,
          image: item.variantImage || baseProduct.image,
        },
      };
    })
    .filter(Boolean);
  const cartItemCount = cartItems.reduce((total, item) => total + item.quantity, 0);

  const addToCart = (product, options = {}) => {
    const chosenVariant = options?.variant || null;
    if (chosenVariant ? chosenVariant.is_available === false : product?.is_available === false) {
      showNotice(tc.notices.unavailable);
      return;
    }
    const variantLabel = chosenVariant?.label || null;
    const hasVariantPrice = chosenVariant !== null;
    const variantPrice = hasVariantPrice ? chosenVariant.price : product.price;
    const backendProductId = chosenVariant?.productId ?? product.id;
    const variantRawTitle = chosenVariant?.rawTitle || null;
    const variantImage = chosenVariant?.image || null;
    const selectedColor = options?.color || null;
    const addQty = Math.max(1, Number(options?.quantity) || 1);
    const cartKey = `${backendProductId}__${variantLabel || ''}__${selectedColor || ''}`;

    setCart((items) => {
      const existingItem = items.find((item) => (item.cartKey || String(item.id)) === cartKey);
      if (existingItem) {
        return items.map((item) =>
          (item.cartKey || String(item.id)) === cartKey
            ? { ...item, quantity: item.quantity + addQty }
            : item
        );
      }
      return [
        ...items,
        {
          cartKey,
          id: product.id,
          backendProductId,
          variantRawTitle,
          variantImage,
          quantity: addQty,
          variantLabel,
          hasVariantPrice,
          variantPrice,
          selectedColor,
          customer_notes: '',
        },
      ];
    });

    const detailParts = [variantLabel, selectedColor].filter(Boolean);
    const displayName =
      detailParts.length > 0 ? `${product.title} (${detailParts.join(' · ')})` : product.title;
    showNotice(tc.notices.addedToCart(displayName));
  };

  const updateCartQuantity = (cartKey, quantity) => {
    setCart((items) =>
      items.map((item) =>
        (item.cartKey || String(item.id)) === String(cartKey)
          ? { ...item, quantity: Math.max(1, quantity) }
          : item
      )
    );
  };

  const updateCartItemNotes = (cartKey, customer_notes) => {
    setCart((items) =>
      items.map((item) =>
        (item.cartKey || String(item.id)) === String(cartKey) ? { ...item, customer_notes } : item
      )
    );
  };

  const removeCartItem = (cartKey) => {
    setCart((items) =>
      items.filter((item) => (item.cartKey || String(item.id)) !== String(cartKey))
    );
  };

  const handleCreateOrder = async (payload, directWaInfo = null) => {
    if (directWaInfo?.waUrl) {
      window.open(directWaInfo.waUrl, '_blank', 'noopener,noreferrer');
      setCart([]);
      setIsOrderSummaryOpen(false);
      showNotice(tc.notices.orderCreated(''));
      return;
    }

    const res = await ordersApi.createOrder(payload);
    const createdOrder = res?.data?.order;
    const waUrl = normalizeStoreWaUrl(res?.data?.wa_url);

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
    showNotice(tc.notices.orderCreated(createdOrder?.order_code));
  };

  const handleRepeatOrder = async (order) => {
    if (!order?.backendId) return;
    try {
      const res = await ordersApi.repeatOrder(order.backendId);
      const repeatedOrder = res?.data?.order;
      const waUrl = normalizeStoreWaUrl(res?.data?.wa_url);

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
      showNotice(tc.notices.repeatCreated(repeatedOrder?.order_code));
    } catch (err) {
      showNotice(err.message || tc.notices.repeatFailed);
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
    showNotice(tc.notices.profileSaved);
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
    <div className="customer-dashboard min-h-screen lg:h-screen lg:overflow-hidden bg-[#f2f5fa] font-sans text-slate-800">
      <aside
        className={`fixed bottom-3 left-3 top-3 z-30 hidden flex-col rounded-[26px] border border-navy-700/80 bg-navy-900 py-5 text-white shadow-[0_14px_38px_rgba(7,21,39,0.2)] transition-all duration-300 min-[660px]:flex ${
          isSidebarOpen
            ? 'w-52 px-3 xl:w-64 xl:px-4'
            : 'w-[72px] px-2.5 xl:w-20 xl:px-3'
        }`}
      >
        <button
          type="button"
          onClick={() => setIsSidebarOpen((open) => !open)}
          aria-label={isSidebarOpen ? tc.closeSidebar : tc.openSidebar}
          title={isSidebarOpen ? tc.closeSidebar : tc.openSidebar}
          className="absolute -right-3 top-7 z-40 flex h-6 w-6 items-center justify-center rounded-full border border-gold-400 bg-gold-400 text-navy-900 shadow-md transition hover:scale-105 hover:bg-gold-300"
        >
          {isSidebarOpen ? <ChevronLeft className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => onNavigate?.('landing')}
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
            {tc.menuHeading}
          </p>
        )}
        <nav className="relative flex flex-col gap-1.5">
          <span
            aria-hidden="true"
            style={{ transform: `translateY(calc(${activeNavIndex} * (2.5rem + 0.375rem)))` }}
            className="pointer-events-none absolute inset-x-0 top-0 h-10 rounded-full bg-[#996515] shadow-md shadow-black/15 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
          {navigationItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              title={!isSidebarOpen ? label : undefined}
              onClick={() => navigateToPage(id)}
              className={`relative z-10 flex h-10 w-full items-center rounded-full text-left text-xs font-bold transition-colors duration-200 ${
                isSidebarOpen ? 'gap-2.5 px-3.5' : 'justify-center px-0'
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
              title={!isSidebarOpen ? `${profile.name} (${tc.customerFallback})` : undefined}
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
                  {profile.institution_name || tc.customerFallback}
                </p>
              </div>
            )}
            {onLogout && (
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                aria-label={tc.logoutAria}
                title={tc.logoutAria}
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
                  onNavigate?.('landing');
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
                aria-label={tc.closeMenu}
                onClick={() => setIsMobileSidebarOpen(false)}
                className="rounded-full p-1.5 text-slate-300 hover:bg-navy-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mb-2.5 px-3.5 text-[9px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
              {tc.menuHeading}
            </p>
            <nav className="relative flex flex-col gap-1.5">
              <span
                aria-hidden="true"
                style={{ transform: `translateY(calc(${activeNavIndex} * (2.5rem + 0.375rem)))` }}
                className="pointer-events-none absolute inset-x-0 top-0 h-10 rounded-full bg-[#996515] shadow-md shadow-black/15 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              />
              {navigationItems.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    navigateToPage(id);
                    setIsMobileSidebarOpen(false);
                  }}
                  className={`relative z-10 flex h-10 w-full items-center gap-2.5 rounded-full px-3.5 text-left text-xs font-bold transition-colors duration-200 ${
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
                    {profile.institution_name || tc.customerFallback}
                  </p>
                </div>
                {onLogout && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileSidebarOpen(false);
                      setShowLogoutConfirm(true);
                    }}
                    aria-label={tc.logoutAria}
                    title={tc.logoutAria}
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

      <div
        className={`pt-3 transition-all duration-300 lg:flex lg:h-full lg:flex-col lg:overflow-hidden ${
          isSidebarOpen
            ? 'min-[660px]:pl-[14rem] xl:pl-[17.5rem]'
            : 'min-[660px]:pl-[5.5rem] xl:pl-[6.5rem]'
        }`}
      >
        <div className="w-full px-3 sm:px-5 xl:px-6 lg:flex lg:flex-1 lg:min-h-0 lg:flex-col lg:overflow-hidden">
          <header className="shrink-0 sticky top-3 lg:static z-20 rounded-2xl border border-slate-200/80 bg-white/95 px-3.5 py-2.5 shadow-sm shadow-slate-200/60 backdrop-blur-md sm:px-5 sm:py-3">
            <div className="flex items-center justify-between gap-2.5 sm:gap-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsMobileSidebarOpen(true)}
                  aria-label={tc.openSidebarMenu}
                  className="inline-flex rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 hover:text-navy-900 min-[660px]:hidden"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/95 p-0.5 shadow-xs ring-2 ring-amber-400/70 min-[660px]:hidden">
                  <img src="/logo.jpg" alt="Marching Pose Logo" className="h-full w-full rounded-full object-cover" />
                </span>
                <div className="min-w-0">
                  <h1 className="truncate text-sm font-extrabold text-navy-900 sm:text-base">
                    {activePage === 'overview'
                      ? tc.welcomeGreeting(profile.name)
                      : navigationItems.find((item) => item.id === activePage)?.label ||
                        tc.portalFallback}
                  </h1>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <div
                  className="inline-flex h-9 items-center rounded-full border border-slate-200 bg-slate-50 px-1 shadow-2xs"
                  role="group"
                  aria-label="Language switcher"
                >
                  <Globe className="ml-1 mr-1 hidden h-3.5 w-3.5 text-amber-600 lg:block" />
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
                <button
                  type="button"
                  onClick={() => navigateToPage('history')}
                  className="hidden h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-[11px] font-bold text-navy-800 transition hover:bg-slate-100 min-[900px]:inline-flex"
                >
                  <PackageCheck className="h-4 w-4 text-navy-700" />
                  {tc.ordersCountLabel(orderSummary?.total_orders ?? orders.length)}
                </button>
              <button
                type="button"
                onClick={() => setIsOrderSummaryOpen(true)}
                aria-label={tc.orderSummaryTitle}
                title={tc.orderSummaryTitle}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-gold-200 bg-gold-50 text-[#996515] transition hover:bg-gold-100"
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
                rel="noopener noreferrer"
                aria-label={tc.waAria}
                title={tc.waTooltip(WORKSHOP_INFO.phone)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600 transition hover:bg-emerald-100 hover:text-emerald-700"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                  className="h-4 w-4"
                >
                  <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.29-1.65a11.88 11.88 0 0 0 5.77 1.47h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.47-8.42ZM12.07 21.8h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.86 9.86 0 0 1-1.52-5.26c0-5.46 4.44-9.9 9.9-9.9 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.9 7c0 5.46-4.44 9.88-9.9 9.88Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.48-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35Z" />
                </svg>
              </a>
            </div>
            </div>
          </header>

          <nav className="shrink-0 mt-3 flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-2xs min-[660px]:hidden">
            {navigationItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => navigateToPage(id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[10px] font-bold transition ${
                  activePage === id ? 'bg-navy-900 text-white shadow-xs' : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </nav>

          <main
            className={
              activePage === 'overview'
                ? 'flex flex-1 min-h-0 flex-col py-3.5 sm:py-4 lg:overflow-hidden'
                : 'flex-1 min-h-0 py-4 sm:py-5 lg:overflow-y-auto lg:pr-1'
            }
          >
            {renderPage()}
          </main>
        </div>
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
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowLogoutConfirm(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-3xl border border-navy-700/80 bg-navy-900 p-6 text-white shadow-2xl">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-amber-400/30 bg-[#996515]/25 text-amber-300">
              <LogOut className="h-5 w-5" />
            </div>
            <h2 id="logout-confirm-title" className="text-base font-extrabold text-white">
              {tc.logoutModal.title}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {tc.logoutModal.desc}
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200 transition hover:bg-white/10 hover:text-white"
              >
                {tc.logoutModal.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  onLogout();
                }}
                className="rounded-full bg-[#996515] px-5 py-2 text-xs font-extrabold text-white shadow-md shadow-black/20 transition hover:bg-[#b57a1d]"
              >
                {tc.logoutModal.confirm}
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
