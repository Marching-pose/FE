import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import WhyChooseUs from './components/WhyChooseUs';
import Catalog from './components/Catalog';
import Testimonials from './components/Testimonials';
import WorkshopLocation from './components/WorkshopLocation';
import CtaBanner from './components/CtaBanner';
import Footer from './components/Footer';
import ProductDetailModal from './components/ProductDetailModal';
import RentalEstimatorModal from './components/RentalEstimatorModal';
import WhatsAppConsultModal from './components/WhatsAppConsultModal';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import AdminLoginPage from './components/AdminLoginPage';
import AiChatbot from './components/AiChatbot';
import CustomerDashboard from './components/CustomerDashboard';
import { PRODUCTS } from './data/mockData';
import {
  authApi,
  catalogApi,
  clearAuthSession,
  getStoredUser,
  getToken,
  setStoredUser,
} from './services/api';
import { mapBackendProduct } from './utils/mappers';

export default function App() {
  const [currentView, setCurrentView] = useState('landing'); // 'landing' | 'login' | 'register' | 'admin-login' | 'customer'
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(() => getStoredUser());
  const [products, setProducts] = useState(PRODUCTS);

  // Check saved login session, validate token, fetch live catalog, and listen to URL hash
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

    catalogApi
      .getProducts({ limit: 50 })
      .then((res) => {
        if (Array.isArray(res?.data) && res.data.length > 0) {
          setProducts(res.data.map(mapBackendProduct));
        }
      })
      .catch(() => {
        // Keep mock PRODUCTS fallback when backend/DB is not yet connected
      });

    const handleHash = () => {
      const hash = window.location.hash;
      if (hash === '#login') setCurrentView('login');
      else if (hash === '#register') setCurrentView('register');
      else if (hash === '#admin' || hash === '#admin-login') setCurrentView('admin-login');
      else if (hash === '#customer' || hash.startsWith('#customer/')) setCurrentView('customer');
      else if (hash === '#beranda' || hash === '') {
        // stay or go to landing
      }
    };

    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const handleNavigate = (view) => {
    setCurrentView(view);
    if (view === 'login') window.location.hash = '#login';
    else if (view === 'register') window.location.hash = '#register';
    else if (view === 'admin-login') window.location.hash = '#admin';
    else if (view === 'customer') window.location.hash = '#customer/marketplace';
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

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  if (currentView === 'customer') {
    return (
      <CustomerDashboard
        customer={currentUser || undefined}
        products={products}
        onLogout={() => {
          handleLogout();
          handleNavigate('login');
        }}
      />
    );
  }

  // Render Login View if active
  if (currentView === 'login') {
    return (
      <LoginPage
        onNavigate={handleNavigate}
        onLoginSuccess={handleLoginSuccess}
        initialTab="masuk"
      />
    );
  }

  // Render Register View — same LoginPage layout with register tab active
  if (currentView === 'register') {
    return (
      <LoginPage
        onNavigate={handleNavigate}
        onLoginSuccess={handleLoginSuccess}
        initialTab="daftar"
      />
    );
  }

  // Render Admin Login View if active
  if (currentView === 'admin-login') {
    return (
      <AdminLoginPage
        onNavigate={handleNavigate}
        onAdminLoginSuccess={(admin) => {
          // Admin logged in
        }}
      />
    );
  }

  // Render Main Landing Page View
  return (
    <div className="min-h-screen bg-[#f6f8fb] text-slate-800 flex flex-col font-sans selection:bg-amber-200 selection:text-amber-900">
      {/* Top Navigation */}
      <Navbar
        onOpenWhatsAppModal={() => setIsWhatsAppModalOpen(true)}
        onOpenAuthModal={() => handleNavigate('login')}
        onNavigate={handleNavigate}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* Hero Section */}
      <main className="flex-1">
        <Hero
          onOpenWhatsAppModal={() => setIsWhatsAppModalOpen(true)}
          onSelectProduct={(id) => setSelectedProductId(id)}
        />

        {/* Dedikasi Seni Musik Marching Sejak 2012 */}
        <WhyChooseUs />

        {/* Peralatan Musik & Seragam Drumband */}
        <Catalog products={products} onSelectProduct={(id) => setSelectedProductId(id)} />

        {/* Kepercayaan dari Sekolah & Instansi */}
        <Testimonials />

        {/* Kunjungi Workshop Kami di Yogyakarta */}
        <WorkshopLocation onOpenWhatsAppModal={() => setIsWhatsAppModalOpen(true)} />

        {/* Jadwalkan Kebutuhan Parade & Upacara */}
        <CtaBanner
          onOpenWhatsAppModal={() => setIsWhatsAppModalOpen(true)}
          onOpenCalculatorModal={() => setIsCalculatorOpen(true)}
        />
      </main>

      {/* Footer */}
      <Footer onOpenWhatsAppModal={() => setIsWhatsAppModalOpen(true)} />

      {/* Floating AI Chatbot 24/7 */}
      <AiChatbot
        onOpenWhatsAppModal={() => setIsWhatsAppModalOpen(true)}
        onOpenCalculatorModal={() => setIsCalculatorOpen(true)}
      />

      {/* Interactive Modals */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          onClose={() => setSelectedProductId(null)}
        />
      )}

      {isCalculatorOpen && (
        <RentalEstimatorModal
          isOpen={isCalculatorOpen}
          onClose={() => setIsCalculatorOpen(false)}
        />
      )}

      {isWhatsAppModalOpen && (
        <WhatsAppConsultModal
          isOpen={isWhatsAppModalOpen}
          onClose={() => setIsWhatsAppModalOpen(false)}
        />
      )}
    </div>
  );
}
