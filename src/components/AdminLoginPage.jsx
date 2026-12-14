import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  MessageCircle,
  Globe,
} from 'lucide-react';
import { WORKSHOP_INFO } from '../data/mockData';
import AdminDashboard from './AdminDashboard';
import { useLanguage } from '../context/LanguageContext';
import {
  authApi,
  clearAuthSession,
  getStoredUser,
  getToken,
  setStoredUser,
  setToken,
} from '../services/api';

const ADMIN_SESSION_STORAGE_KEY = 'marchingpose_admin_session';

export default function AdminLoginPage({
  onNavigate,
  onAdminLoginSuccess,
  storeInfo = WORKSHOP_INFO,
  onCatalogUpdated,
}) {
  const { lang, setLang, t } = useLanguage();
  const al = t.adminLogin;
  const [email, setEmail] = useState('');
  const [accessKey, setAccessKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      const token = getToken();
      const user = getStoredUser();
      return Boolean(token && user?.role === 'admin');
    } catch {
      return false;
    }
  });

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedEmail = email.trim();
    const trimmedKey = accessKey.trim();
    if (!trimmedEmail || !trimmedKey) {
      setErrorMsg(al.errEmpty);
      return;
    }

    setIsLoading(true);

    try {
      const res = await authApi.login({
        email: trimmedEmail,
        password: trimmedKey,
      });
      const { user, token } = res.data || {};
      if (user?.role !== 'admin') {
        setErrorMsg(al.errNotAdmin);
        return;
      }

      setToken(token);
      setStoredUser(user);
      try {
        if (rememberSession) {
          localStorage.setItem(ADMIN_SESSION_STORAGE_KEY, 'true');
        } else {
          localStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
        }
      } catch {
        // ignore storage errors
      }

      setIsAuthenticated(true);
      if (onAdminLoginSuccess) {
        onAdminLoginSuccess(user);
      }
    } catch (err) {
      setErrorMsg(err.message || al.errInvalid);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLockPanel = () => {
    setIsAuthenticated(false);
    setAccessKey('');
    setErrorMsg('');
    if (getToken()) {
      authApi.logout().catch(() => {});
    }
    clearAuthSession();
  };

  if (isAuthenticated) {
    return (
      <AdminDashboard
        onNavigate={onNavigate}
        onLockPanel={handleLockPanel}
        storeInfo={storeInfo}
        onCatalogUpdated={onCatalogUpdated}
      />
    );
  }

  const waNumber = storeInfo?.whatsappNumber || WORKSHOP_INFO.whatsappNumber;

  return (
    <div className="min-h-screen bg-[#051122] flex flex-col justify-between font-sans text-slate-800 selection:bg-amber-100 selection:text-amber-900 relative overflow-hidden">
      {/* Hero-style Marching Pose Navy + Gold Gradient Backdrop */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <img
          src="/marching-hero-bg.jpg"
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-center scale-105 opacity-45 filter brightness-[0.65] contrast-[1.15]"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#040e1b]/95 via-[#07172c]/88 to-[#0a213f]/82"></div>
        <div className="absolute -top-24 -left-24 w-[28rem] h-[28rem] bg-amber-400/12 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-28 -right-20 w-[30rem] h-[30rem] bg-amber-500/12 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[36rem] h-[36rem] bg-sky-400/10 rounded-full blur-3xl"></div>
      </div>

      <header className="pt-6 sm:pt-8 px-6 sm:px-10 z-10 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="inline-flex h-9 items-center gap-2 px-4 rounded-full bg-white/10 border border-white/15 backdrop-blur-md shadow-sm text-xs font-bold text-white hover:bg-white/15 hover:border-amber-300/40 transition-all group"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-amber-300 group-hover:-translate-x-0.5 transition-transform" />
          <span>{al.backHome}</span>
        </button>

        <div
          role="group"
          aria-label="Language switcher"
          className="inline-flex h-9 items-center rounded-full p-1 border border-white/15 bg-white/10 backdrop-blur-md text-[11px] font-extrabold text-slate-200 shadow-sm"
        >
          <Globe className="w-3.5 h-3.5 ml-1.5 mr-1 text-amber-300" />
          <button
            type="button"
            onClick={() => setLang('id')}
            className={`inline-flex h-7 items-center px-2.5 rounded-full transition-all ${
              lang === 'id' ? 'bg-amber-400 text-[#071527] shadow-2xs' : 'hover:text-white'
            }`}
          >
            ID
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`inline-flex h-7 items-center px-2.5 rounded-full transition-all ${
              lang === 'en' ? 'bg-amber-400 text-[#071527] shadow-2xs' : 'hover:text-white'
            }`}
          >
            EN
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 z-10">
        <div className="w-full max-w-[440px] bg-white/95 backdrop-blur-md rounded-3xl border border-white/25 shadow-[0_24px_70px_rgba(0,0,0,0.45)] p-8 sm:p-10 flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-full bg-white border border-amber-300/60 overflow-hidden shadow-md flex items-center justify-center p-1 mb-4 ring-4 ring-amber-400/25">
            <img
              src="/logo.jpg"
              alt="Marching Pose Logo"
              className="w-full h-full object-cover rounded-full"
            />
          </div>

          <div className="inline-block text-[10px] font-bold uppercase tracking-widest text-slate-600 bg-slate-100 px-3 py-1 rounded-full border border-slate-200/60 mb-2.5">
            {al.badge}
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-2">
            {al.title}
          </h1>

          <p className="text-xs text-slate-500 leading-relaxed max-w-xs mb-6">
            {al.subtitle}
          </p>

          {errorMsg && (
            <div className="w-full mb-4 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-semibold text-left">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="w-full text-left space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-mono font-bold text-slate-700 uppercase">
                  {al.emailLabel}
                </label>
                <span className="text-[11px] font-mono text-amber-700 font-semibold">
                  Marching Pose
                </span>
              </div>
              <input
                type="email"
                required
                placeholder="owner@example.test"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                className="w-full px-3.5 py-3 bg-[#f0f4f9] border border-slate-200/90 rounded-xl font-medium text-slate-900 text-xs sm:text-sm focus:ring-2 focus:ring-[#0f2744] focus:bg-white outline-none transition-all"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-mono font-bold text-slate-700 uppercase">
                  {al.passwordLabel}
                </label>
              </div>

              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  required
                  autoFocus
                  placeholder={al.passwordPlaceholder}
                  value={accessKey}
                  onChange={(e) => {
                    setAccessKey(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  className="w-full px-3.5 py-3 bg-[#f0f4f9] border border-slate-200/90 rounded-xl font-mono font-bold tracking-widest text-slate-900 text-xs sm:text-sm focus:ring-2 focus:ring-[#0f2744] focus:bg-white outline-none transition-all pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600 pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberSession}
                  onChange={(e) => setRememberSession(e.target.checked)}
                  className="w-4 h-4 rounded text-[#0f2744] focus:ring-amber-500"
                />
                <span className="text-xs">{al.rememberSession}</span>
              </label>

              <button
                type="button"
                onClick={() => setErrorMsg(al.forgotMsg)}
                className="text-xs text-slate-500 hover:text-amber-800 hover:underline"
              >
                {al.forgotPassword}
              </button>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 bg-[#0f2744] hover:bg-slate-900 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              <span>{isLoading ? al.submitLoading : al.submitBtn}</span>
            </button>
          </form>

          <div className="pt-6 mt-6 border-t border-slate-100 w-full flex flex-col items-center gap-2.5 text-[10px] text-slate-400">
            <span className="flex items-center gap-1.5 font-mono">
              <Lock className="w-3 h-3 text-slate-400" />
              {al.encryptedNote}
            </span>

            <button
              type="button"
              onClick={() => {
                const msg = encodeURIComponent(al.supportWaMsg);
                window.open(`https://wa.me/${waNumber}?text=${msg}`, '_blank', 'noopener,noreferrer');
              }}
              className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800 font-medium transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span>{al.supportWaBtn}</span>
            </button>
          </div>
        </div>
      </main>

      <footer className="py-6 text-center z-10">
        <span className="text-[10px] font-mono tracking-widest text-slate-300/75 uppercase">
          {al.footerText}
        </span>
      </footer>
    </div>
  );
}
