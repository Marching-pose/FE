import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import WhyChooseUs from './components/WhyChooseUs';
import Catalog from './components/Catalog';
import HowToOrder from './components/HowToOrder';
import Testimonials from './components/Testimonials';
import WorkshopLocation from './components/WorkshopLocation';
import CtaBanner from './components/CtaBanner';
import Footer from './components/Footer';
import ProductDetailModal from './components/ProductDetailModal';
import LoginPage from './components/LoginPage';
import AdminLoginPage from './components/AdminLoginPage';
import AiChatbot from './components/AiChatbot';
import CustomerDashboard from './components/CustomerDashboard';
import { CATALOG_CATEGORIES, PRODUCTS, WORKSHOP_INFO } from './data/mockData';
import {
  authApi,
  catalogApi,
  clearAuthSession,
  getStoredUser,
  getToken,
  setStoredUser,
  storeApi,
} from './services/api';
import { groupBackendProducts, mapBackendProduct, mapBackendStoreInfo } from './utils/mappers';
import { useLanguage } from './context/LanguageContext';

export default function App() {
  const { t } = useLanguage();
  const [currentView, setCurrentView] = useState('landing'); // 'landing' | 'login' | 'register' | 'admin-login' | 'customer'
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [currentUser, setCurrentUser] = useState(() => getStoredUser());
  const [products, setProducts] = useState(PRODUCTS);
  const [hasLoadedLiveCatalog, setHasLoadedLiveCatalog] = useState(false);
  const [categories, setCategories] = useState(CATALOG_CATEGORIES);
  const [storeInfo, setStoreInfo] = useState(WORKSHOP_INFO);
  const [loginNotice, setLoginNotice] = useState('');
  const [redirectToMarketplaceAfterLogin, setRedirectToMarketplaceAfterLogin] = useState(false);

  const refreshPublicCatalog = useCallback(async () => {
    const [catRes, prodRes] = await Promise.allSettled([
      catalogApi.getCategories(),
      catalogApi.getProducts({ limit: 100, page: 1 }),
    ]);
    if (catRes.status === 'fulfilled' && Array.isArray(catRes.value?.data) && catRes.value.data.length > 0) {
      setCategories(catRes.value.data);
    }
    if (prodRes.status === 'fulfilled' && Array.isArray(prodRes.value?.data)) {
      let allItems = [...prodRes.value.data];
      const totalPages = Number(prodRes.value?.meta?.total_pages || 1);
      if (totalPages > 1) {
        const pagePromises = [];
        for (let page = 2; page <= totalPages; page += 1) {
          pagePromises.push(catalogApi.getProducts({ limit: 100, page }));
        }
        const extraRes = await Promise.allSettled(pagePromises);
        extraRes.forEach((res) => {
          if (res.status === 'fulfilled' && Array.isArray(res.value?.data)) {
            allItems = allItems.concat(res.value.data);
          }
        });
      }
      setProducts(groupBackendProducts(allItems.map(mapBackendProduct)));
      setHasLoadedLiveCatalog(true);
    }
  }, []);

  // Check saved login session, validate token, fetch live store/catalog data, and listen to URL hash
  useEffect(() => {
    const token = getToken();
    if (token) {
      authApi
        .me()
        .then((res) => {
          const user = res?.data?.user;
          if (user) {
            setCurrentUser(user);
            setStoredUser(user);
          }
        })
        .catch(() => {
          clearAuthSession();
          setCurrentUser(null);
        });
    }

    storeApi
      .getStoreInfo()
      .then((res) => {
        if (res?.data) {
          setStoreInfo(mapBackendStoreInfo(res.data));
        }
      })
      .catch(() => {});

    refreshPublicCatalog();

    const handleHash = () => {
      const hash = window.location.hash;
      if (hash === '#login') setCurrentView('login');
      else if (hash === '#register') setCurrentView('register');
      else if (hash === '#admin' || hash === '#admin-login') setCurrentView('admin-login');
      else if (hash === '#customer' || hash.startsWith('#customer/')) {
        if (!getToken()) {
          setCurrentView('login');
          window.location.hash = '#login';
        } else {
          setCurrentView('customer');
        }
      }
    };

    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [refreshPublicCatalog]);

  const handleNavigate = (view) => {
    if (view !== 'login' && view !== 'register') {
      setLoginNotice('');
    }
    if (view === 'customer' && !getToken()) {
      setCurrentView('login');
      window.location.hash = '#login';
      return;
    }

    setCurrentView(view);
    if (view === 'login') window.location.hash = '#login';
    else if (view === 'register') window.location.hash = '#register';
    else if (view === 'admin-login') window.location.hash = '#admin';
    else if (view === 'customer') {
      window.location.hash = redirectToMarketplaceAfterLogin
        ? '#customer/marketplace'
        : '#customer/overview';
      setRedirectToMarketplaceAfterLogin(false);
    } else {
      window.location.hash = '#';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleRequireLoginForCatalog = () => {
    setRedirectToMarketplaceAfterLogin(true);
    setLoginNotice(t.catalog.loginNotice(products.length));
    setCurrentView('login');
    window.location.hash = '#login';
  };

  const handleOpenMarketplace = () => {
    if (!currentUser || !getToken()) {
      handleRequireLoginForCatalog();
      return;
    }
    setCurrentView('customer');
    window.location.hash = '#customer/marketplace';
  };

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    setStoredUser(user);
    if (user?.role === 'admin') {
      handleNavigate('admin-login');
    } else {
      handleNavigate('customer');
    }
  };

  const handleLogout = () => {
    if (getToken()) {
      authApi.logout().catch(() => {});
    }
    clearAuthSession();
    setCurrentUser(null);
  };

  const activeProducts = hasLoadedLiveCatalog
    ? products
    : products.length > 0
      ? products
      : PRODUCTS;
  const activeCategories = categories.length > 0 ? categories : CATALOG_CATEGORIES;

  const selectedProduct = activeProducts.find((p) => String(p.id) === String(selectedProductId));

  if (currentView === 'customer') {
    if (!getToken()) {
      return (
        <LoginPage
          onNavigate={handleNavigate}
          onLoginSuccess={handleLoginSuccess}
          initialTab="masuk"
        />
      );
    }

    return (
      <CustomerDashboard
        customer={currentUser || undefined}
        products={activeProducts}
        categories={activeCategories}
        storeInfo={storeInfo}
        onProfileUpdated={(updatedUser) => {
          setCurrentUser(updatedUser);
          setStoredUser(updatedUser);
        }}
        onNavigate={handleNavigate}
        onLogout={() => {
          handleLogout();
          handleNavigate('login');
        }}
      />
    );
  }

  if (currentView === 'login') {
    return (
      <LoginPage
        onNavigate={handleNavigate}
        onLoginSuccess={handleLoginSuccess}
        initialTab="masuk"
        initialNotice={loginNotice}
        storeInfo={storeInfo}
      />
    );
  }

  if (currentView === 'register') {
    return (
      <LoginPage
        onNavigate={handleNavigate}
        onLoginSuccess={handleLoginSuccess}
        initialTab="daftar"
        initialNotice={loginNotice}
        storeInfo={storeInfo}
      />
    );
  }

  if (currentView === 'admin-login') {
    return (
      <AdminLoginPage
        onNavigate={handleNavigate}
        storeInfo={storeInfo}
        onCatalogUpdated={refreshPublicCatalog}
        onAdminLoginSuccess={(admin) => {
          if (admin) {
            setCurrentUser(admin);
            setStoredUser(admin);
          }
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-800 flex flex-col font-sans selection:bg-amber-200 selection:text-amber-900">
      <Navbar
        onNavigate={handleNavigate}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        <Hero
          products={activeProducts}
          storeInfo={storeInfo}
          onSelectProduct={(id) => setSelectedProductId(id)}
          onNavigate={handleNavigate}
          currentUser={currentUser}
        />

        <WhyChooseUs storeInfo={storeInfo} />

        <Catalog
          products={activeProducts}
          categories={activeCategories}
          currentUser={currentUser}
          onSelectProduct={(id) => setSelectedProductId(id)}
          onRequireLogin={handleRequireLoginForCatalog}
          onOpenMarketplace={handleOpenMarketplace}
        />

        <HowToOrder />

        <Testimonials storeInfo={storeInfo} />

        <WorkshopLocation storeInfo={storeInfo} />

        <CtaBanner
          storeInfo={storeInfo}
          currentUser={currentUser}
          onNavigate={handleNavigate}
        />
      </main>

      <Footer storeInfo={storeInfo} />

      <AiChatbot storeInfo={storeInfo} />

      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          storeInfo={storeInfo}
          onClose={() => setSelectedProductId(null)}
          onStartOrder={() => {
            setSelectedProductId(null);
            handleNavigate(
              currentUser?.role === 'admin'
                ? 'admin-login'
                : currentUser
                  ? 'customer'
                  : 'login'
            );
          }}
        />
      )}
    </div>
  );
}
