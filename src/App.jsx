import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import WhyChooseUs from './components/WhyChooseUs';
import Catalog from './components/Catalog';
import Testimonials from './components/Testimonials';
import WorkshopLocation from './components/WorkshopLocation';
import CtaBanner from './components/CtaBanner';
import Footer from './components/Footer';
import ProductDetailModal from './components/ProductDetailModal';
import LoginPage from './components/LoginPage';
import AdminLoginPage from './components/AdminLoginPage';
import AiChatbot from './components/AiChatbot';
import CustomerDashboard from './components/CustomerDashboard';
import { PRODUCTS, WORKSHOP_INFO } from './data/mockData';
import {
  authApi,
  catalogApi,
  clearAuthSession,
  getStoredUser,
  getToken,
  setStoredUser,
  storeApi,
} from './services/api';
import { mapBackendProduct, mapBackendStoreInfo } from './utils/mappers';

export default function App() {
  const [currentView, setCurrentView] = useState('landing'); // 'landing' | 'login' | 'register' | 'admin-login' | 'customer'
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [currentUser, setCurrentUser] = useState(() => getStoredUser());
  const [products, setProducts] = useState(PRODUCTS);
  const [categories, setCategories] = useState([]);
  const [storeInfo, setStoreInfo] = useState(WORKSHOP_INFO);

  const refreshPublicCatalog = useCallback(async () => {
    const [catRes, prodRes] = await Promise.allSettled([
      catalogApi.getCategories(),
      catalogApi.getProducts({ limit: 50 }),
    ]);
    if (catRes.status === 'fulfilled' && Array.isArray(catRes.value?.data)) {
      setCategories(catRes.value.data);
    }
    if (
      prodRes.status === 'fulfilled' &&
      Array.isArray(prodRes.value?.data) &&
      prodRes.value.data.length > 0
    ) {
      setProducts(prodRes.value.data.map(mapBackendProduct));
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
    if (view === 'customer' && !getToken()) {
      setCurrentView('login');
      window.location.hash = '#login';
      return;
    }

    setCurrentView(view);
    if (view === 'login') window.location.hash = '#login';
    else if (view === 'register') window.location.hash = '#register';
    else if (view === 'admin-login') window.location.hash = '#admin';
    else if (view === 'customer') window.location.hash = '#customer/overview';
    else {
      window.location.hash = '#';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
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

  const selectedProduct = products.find((p) => String(p.id) === String(selectedProductId));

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
        products={products}
        categories={categories}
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
    <div className="min-h-screen bg-[#f6f8fb] text-slate-800 flex flex-col font-sans selection:bg-amber-200 selection:text-amber-900">
      <Navbar
        onNavigate={handleNavigate}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        <Hero
          products={products}
          storeInfo={storeInfo}
          onSelectProduct={(id) => setSelectedProductId(id)}
          onNavigate={handleNavigate}
          currentUser={currentUser}
        />

        <WhyChooseUs storeInfo={storeInfo} />

        <Catalog
          products={products}
          categories={categories}
          onSelectProduct={(id) => setSelectedProductId(id)}
        />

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
