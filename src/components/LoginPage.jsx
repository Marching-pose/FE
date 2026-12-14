import React, { useState, useEffect } from 'react';
import {
  Users,
  ShieldCheck,
  Star,
  Lock,
  Mail,
  ArrowRight,
  Eye,
  EyeOff,
  Shield,
  MessageCircle,
  Award,
  ChevronLeft,
  User,
  Phone,
  Building2,
  MapPin,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Globe,
  ShoppingBag,
} from 'lucide-react';
import { WORKSHOP_INFO } from '../data/mockData';
import { authApi, setStoredUser, setToken } from '../services/api';
import { INDONESIA_PROVINCES } from '../utils/upload';
import { useLanguage } from '../context/LanguageContext';

export default function LoginPage({
  onNavigate,
  onLoginSuccess,
  initialTab = 'masuk',
  initialNotice = '',
  storeInfo = WORKSHOP_INFO,
}) {
  const { lang, setLang, t } = useLanguage();
  const a = t.auth;
  const [activeTab, setActiveTab] = useState(initialTab); // 'masuk' | 'daftar'

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register state (aligned with BE POST /auth/register)
  const [regName, setRegName] = useState('');
  const [regPhoneWa, setRegPhoneWa] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regInstitutionName, setRegInstitutionName] = useState('');
  const [regProvince, setRegProvince] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  const [regAgreeTerms, setRegAgreeTerms] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState(() =>
    initialNotice ? { type: 'info', message: initialNotice } : null
  ); // { type: 'error' | 'info', message: string }

  useEffect(() => {
    if (initialNotice) {
      setFeedback({ type: 'info', message: initialNotice });
    }
  }, [initialNotice]);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 35, active: false });

  const handleShowcaseMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlight({ x, y, active: true });
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    setFeedback(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setIsLoading(true);

    try {
      const res = await authApi.login({
        email: email.trim(),
        password,
      });
      const { user, token } = res.data || {};
      if (token) setToken(token);
      if (user) setStoredUser(user);

      if (onLoginSuccess) onLoginSuccess(user);
      else onNavigate(user?.role === 'admin' ? 'admin-login' : 'customer');
    } catch (err) {
      const detail = err.errors?.[0]?.message || err.message || a.errLoginFailed;
      setFeedback({ type: 'error', message: detail });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!regPhoneWa.trim()) {
      setFeedback({ type: 'error', message: a.errWaRequired });
      return;
    }
    if (regPassword.length < 8 || !/[a-zA-Z]/.test(regPassword) || !/[0-9]/.test(regPassword)) {
      setFeedback({
        type: 'error',
        message: a.errPasswordRules,
      });
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setFeedback({ type: 'error', message: a.errPasswordMismatch });
      return;
    }
    if (!regAgreeTerms) {
      setFeedback({
        type: 'error',
        message: a.errTermsRequired,
      });
      return;
    }

    setIsLoading(true);

    try {
      const payload = {
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        phone_wa: regPhoneWa.trim(),
      };
      if (regInstitutionName.trim()) {
        payload.institution_name = regInstitutionName.trim();
      }
      if (regProvince.trim()) {
        payload.province = regProvince.trim();
      }
      if (regAddress.trim()) {
        payload.address = regAddress.trim();
      }

      const res = await authApi.register(payload);
      const { user, token } = res.data || {};
      if (token) setToken(token);
      if (user) setStoredUser(user);

      if (onLoginSuccess) onLoginSuccess(user);
      else onNavigate('customer');
    } catch (err) {
      const detail = err.errors?.[0]?.message || err.message || a.errRegisterFailed;
      setFeedback({ type: 'error', message: detail });
    } finally {
      setIsLoading(false);
    }
  };

  const passwordMatch =
    regConfirmPassword.length > 0 && regPassword === regConfirmPassword && regPassword.length >= 8;

  const inputBaseClass =
    'w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm border border-slate-200 rounded-xl bg-slate-50/60 hover:border-slate-300 focus:bg-white focus:ring-4 focus:ring-amber-500/15 focus:border-[#0f2744] outline-none transition-all placeholder:text-slate-400 text-slate-800';

  const waDisplay = storeInfo?.phone || WORKSHOP_INFO.phone;

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden w-full grid grid-cols-1 md:grid-cols-12 font-sans text-slate-800 bg-white selection:bg-amber-200 selection:text-amber-900">
      {/* Left Inset Rounded Gradient Card (visible from split-screen/tablet md+ upward) */}
      <div className="hidden md:flex md:col-span-5 lg:col-span-6 md:h-screen p-2.5 lg:p-3.5 xl:p-5 bg-white min-w-0">
        <aside
          onMouseMove={handleShowcaseMouseMove}
          onMouseLeave={() => setSpotlight((prev) => ({ ...prev, active: false }))}
          className="relative flex flex-col justify-between w-full h-full rounded-[24px] lg:rounded-[28px] bg-[#061326] text-white p-5 lg:p-8 xl:p-11 overflow-hidden select-none shadow-[0_24px_60px_rgba(7,21,39,0.18)]"
        >
          <img
            src="/marching-hero-bg.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-50 scale-105 brightness-[0.9] contrast-[1.1] pointer-events-none"
          />

          {/* Rich layered mesh gradient while keeping the marching band photo clearly visible */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 16% 18%, rgba(245, 158, 11, 0.28) 0%, transparent 48%), radial-gradient(circle at 82% 28%, rgba(37, 99, 235, 0.28) 0%, transparent 50%), linear-gradient(150deg, rgba(6, 19, 38, 0.82) 0%, rgba(13, 38, 74, 0.58) 50%, rgba(4, 13, 26, 0.86) 100%)',
            }}
          />

          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-500"
            style={{
              opacity: spotlight.active ? 1 : 0,
              background: `radial-gradient(460px circle at ${spotlight.x}% ${spotlight.y}%, rgba(251, 191, 36, 0.18), transparent 65%)`,
            }}
          />

          <div className="animate-aurora-slow absolute -top-24 -left-20 w-[380px] h-[380px] rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />
          <div className="animate-aurora-reverse absolute bottom-10 -right-24 w-[360px] h-[360px] rounded-full bg-sky-400/20 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div
              onClick={() => onNavigate('landing')}
              className="flex items-center gap-2.5 lg:gap-3 cursor-pointer group min-w-0"
            >
              <div className="w-9 h-9 lg:w-11 lg:h-11 rounded-xl lg:rounded-2xl bg-white/10 backdrop-blur-md border border-amber-400/40 overflow-hidden shadow-lg group-hover:scale-105 transition-transform p-0.5 flex-shrink-0">
                <img
                  src="/logo.jpg"
                  alt="Marching Pose Logo"
                  className="w-full h-full object-cover rounded-[10px] lg:rounded-[13px]"
                />
              </div>
              <div className="min-w-0">
                <span className="block text-sm lg:text-lg font-extrabold text-white tracking-tight leading-tight truncate">
                  Marching Pose
                </span>
                <span className="block text-[8px] lg:text-[10px] font-bold text-amber-300/90 uppercase tracking-[0.16em] lg:tracking-[0.2em] truncate">
                  ALL ABOUT MARCHING
                </span>
              </div>
            </div>

            <span className="hidden lg:inline-block shrink-0 text-[11px] font-bold px-3 py-1.5 rounded-full bg-white/10 text-amber-200 border border-white/15 backdrop-blur-md">
              {a.originBadge}
            </span>
          </div>

          <div className="relative z-10 max-w-lg my-auto py-3 lg:py-4 space-y-3 lg:space-y-4 animate-auth-enter">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] lg:text-[11px] font-bold uppercase tracking-[0.12em] lg:tracking-[0.14em] bg-white/12 text-amber-200 border border-white/20 backdrop-blur-md w-fit">
              <span className="flex items-end gap-[2.5px] h-3" aria-hidden="true">
                <span className="w-[2.5px] h-2 bg-amber-400 rounded-full animate-rhythm-bar" style={{ animationDelay: '0ms' }} />
                <span className="w-[2.5px] h-3 bg-amber-300 rounded-full animate-rhythm-bar" style={{ animationDelay: '180ms' }} />
                <span className="w-[2.5px] h-2.5 bg-amber-400 rounded-full animate-rhythm-bar" style={{ animationDelay: '360ms' }} />
                <span className="w-[2.5px] h-3 bg-amber-200 rounded-full animate-rhythm-bar" style={{ animationDelay: '120ms' }} />
              </span>
              <span>{a.portalBadge}</span>
            </div>

            <h1 className="text-2xl lg:text-3xl xl:text-[42px] font-extrabold leading-[1.15] tracking-tight text-white">
              {a.heroPart1}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-200 to-amber-400">
                {a.heroHighlight}
              </span>
              {a.heroPart2 ? ` ${a.heroPart2}` : ''}
            </h1>

            {a.heroSubheadline && (
              <p className="text-xs lg:text-sm xl:text-base font-bold text-white/95 leading-snug">
                {a.heroSubheadline}
              </p>
            )}

            <p className="text-[11px] lg:text-sm xl:text-[15px] text-slate-200/85 leading-relaxed max-w-md">
              {a.heroDesc}
            </p>

            <div className="flex items-center gap-2.5 pt-0.5">
              <div className="h-[2px] w-10 bg-gradient-to-r from-amber-400 to-transparent rounded-full" />
              <span className="text-[11px] lg:text-xs font-medium text-slate-200/85">
                {a.ownerNote}
              </span>
            </div>
          </div>

          <div className="relative z-10 space-y-3 lg:space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-2 lg:gap-3">
              {[
                { num: 1, title: a.stat1Title, label: a.stat1Label, Icon: ShoppingBag },
                { num: 2, title: a.stat2Title, label: a.stat2Label, Icon: ShieldCheck },
                { num: 3, title: a.stat3Title, label: a.stat3Label, Icon: MessageCircle },
              ].map((card) => {
                const CardIcon = card.Icon;
                return (
                  <div
                    key={card.num}
                    className="group cursor-default text-left rounded-2xl p-3 lg:p-4 lg:min-h-[112px] flex lg:flex-col items-center lg:items-start gap-3 lg:gap-0 justify-start lg:justify-between border border-white/15 bg-white/[0.11] backdrop-blur-md text-white transition-all duration-300 ease-out hover:-translate-y-1.5 hover:scale-[1.03] hover:bg-white/[0.19] hover:border-amber-300/60 hover:shadow-[0_18px_36px_rgba(4,13,26,0.42)]"
                  >
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-white/15 text-amber-300 transition-all duration-300 group-hover:scale-110 group-hover:bg-amber-400/20 group-hover:text-amber-200">
                      <CardIcon className="w-4 h-4" />
                    </div>

                    <div className="lg:mt-3 min-w-0">
                      <span className="block text-xs xl:text-[13px] font-extrabold leading-tight text-white">
                        {card.title}
                      </span>
                      <p className="text-[10px] lg:text-[11px] font-medium leading-snug mt-0.5 lg:mt-1 text-slate-200/80 group-hover:text-slate-100 transition-colors">
                        {card.label}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="text-[10px] lg:text-[11px] text-slate-300/75">
              {a.asideCopyright}
            </p>
          </div>
        </aside>
      </div>

      <section className="relative md:col-span-7 lg:col-span-6 flex flex-col justify-between min-h-screen md:min-h-0 md:h-screen md:overflow-hidden bg-white px-4 sm:px-8 lg:px-10 xl:px-14 py-3.5 sm:py-5 min-w-0">
        <header className="w-full max-w-[520px] md:max-w-none mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div
            onClick={() => onNavigate('landing')}
            className="flex md:hidden items-center gap-2.5 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 overflow-hidden shadow-xs p-0.5 ring-2 ring-amber-400/50">
              <img
                src="/logo.jpg"
                alt="Marching Pose Logo"
                className="w-full h-full object-cover rounded-lg"
              />
            </div>
            <div>
              <span className="block text-sm font-extrabold text-slate-900 leading-tight">
                Marching Pose
              </span>
              <span className="block text-[9px] font-bold text-amber-700 uppercase tracking-widest">
                ALL ABOUT MARCHING
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="hidden md:inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-900 transition-colors py-1.5 px-2.5 -ml-2.5 rounded-xl hover:bg-slate-100/80"
          >
            <ChevronLeft className="w-4 h-4 text-slate-400" />
            <span>{a.backHome}</span>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div
              role="group"
              aria-label="Language switcher"
              className="inline-flex items-center rounded-xl p-0.5 border border-slate-200 bg-slate-100/90 text-[11px] font-extrabold text-slate-600"
            >
              <Globe className="w-3.5 h-3.5 ml-1.5 sm:ml-2 mr-1 text-amber-600" />
              <button
                type="button"
                onClick={() => setLang('id')}
                className={`px-2 py-1 rounded-lg transition-all ${
                  lang === 'id' ? 'bg-[#0f2744] text-white shadow-2xs' : 'hover:text-slate-900'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 rounded-lg transition-all ${
                  lang === 'en' ? 'bg-[#0f2744] text-white shadow-2xs' : 'hover:text-slate-900'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="md:hidden inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 py-1.5 px-2 rounded-xl hover:bg-slate-100"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>{a.homeShort}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('admin-login')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-slate-900 hover:bg-[#0f2744] text-white text-xs font-semibold transition-all shadow-xs hover:shadow-md"
            >
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>{a.adminPortal}</span>
            </button>
          </div>
        </header>

        {/* Compact Mobile Navy Hero Banner (< 768px only) */}
        <div className="md:hidden w-full max-w-[520px] mx-auto mt-4 rounded-2xl bg-gradient-to-br from-[#061326] via-[#0d264a] to-[#071527] text-white p-4 relative overflow-hidden shadow-md">
          <img
            src="/marching-hero-bg.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
          />
          <div className="relative z-10 space-y-1.5">
            <span className="inline-block text-[9px] font-bold uppercase tracking-[0.14em] text-amber-300">
              {a.portalBadge} · {a.originBadge}
            </span>
            <h1 className="text-lg font-extrabold leading-snug">
              {a.heroPart1}{' '}
              <span className="text-amber-300">{a.heroHighlight}</span>
            </h1>
            <p className="text-[11px] text-slate-200/90 leading-relaxed">{a.heroSubheadline}</p>
          </div>
        </div>

        <main className={`w-full mx-auto my-auto py-3 sm:py-4 animate-auth-enter ${activeTab === 'daftar' ? 'max-w-[560px]' : 'max-w-[520px] md:max-w-[460px]'}`}>
          <div className="relative bg-slate-100 p-1.5 rounded-2xl grid grid-cols-2 mb-6 border border-slate-200/70">
            <div
              aria-hidden="true"
              className={`absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] bg-white rounded-xl shadow-sm ring-1 ring-slate-200/80 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                activeTab === 'daftar' ? 'translate-x-full' : 'translate-x-0'
              }`}
            />
            <button
              type="button"
              onClick={() => switchTab('masuk')}
              className={`relative z-10 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-colors duration-200 ${
                activeTab === 'masuk' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {a.tabLogin}
            </button>
            <button
              type="button"
              onClick={() => switchTab('daftar')}
              className={`relative z-10 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-colors duration-200 flex items-center justify-center ${
                activeTab === 'daftar' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>{a.tabRegister}</span>
            </button>
          </div>

          {feedback && (
            <div
              className={`mb-5 flex items-start gap-2.5 px-3.5 py-3 rounded-xl text-xs font-medium border animate-auth-tab ${
                feedback.type === 'error'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{feedback.message}</span>
            </div>
          )}

          {activeTab === 'masuk' && (
            <div key="tab-masuk" className="animate-auth-tab">
              <div className="mb-6">
                <h2 className="text-2xl sm:text-[28px] font-extrabold text-slate-900 tracking-tight">
                  {a.loginTitle}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                  {a.loginSubtitle}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {a.emailLabel}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      placeholder={a.emailPlaceholder}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputBaseClass}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">{a.passwordLabel}</label>
                    <button
                      type="button"
                      onClick={() =>
                        setFeedback({
                          type: 'info',
                          message: a.forgotPasswordInfo(waDisplay),
                        })
                      }
                      className="text-xs font-semibold text-amber-700 hover:text-amber-800 hover:underline transition-colors"
                    >
                      {a.forgotPassword}
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder={a.passwordPlaceholder}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputBaseClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="group w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#071527] to-[#123059] hover:from-[#040d1a] hover:to-[#0f2744] text-white font-bold text-xs sm:text-sm py-3.5 rounded-xl shadow-md shadow-navy-900/15 hover:shadow-lg transition-all duration-200 disabled:opacity-60 active:scale-[0.99]"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{a.loginLoading}</span>
                    </>
                  ) : (
                    <>
                      <span>{a.loginBtn}</span>
                      <ArrowRight className="w-4 h-4 text-amber-300 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>

                <p className="text-center pt-2 text-xs text-slate-500">
                  {a.noAccount}{' '}
                  <button
                    type="button"
                    onClick={() => switchTab('daftar')}
                    className="font-bold text-amber-700 hover:text-amber-800 hover:underline transition-colors"
                  >
                    {a.registerFreeLink}
                  </button>
                </p>
              </form>
            </div>
          )}

          {activeTab === 'daftar' && (
            <div key="tab-daftar" className="animate-auth-tab">
              <div className="mb-5">
                <h2 className="text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight">
                  {a.registerTitle}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
                  {a.registerSubtitle}
                </p>
              </div>

              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {a.fullNameLabel} <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        placeholder={a.fullNamePlaceholder}
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {a.waLabel} <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        placeholder="081234567890"
                        value={regPhoneWa}
                        onChange={(e) => setRegPhoneWa(e.target.value)}
                        className={inputBaseClass}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {a.emailLabel} <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        placeholder={a.emailPlaceholder}
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 truncate">
                      {a.institutionLabel}{' '}
                      <span className="font-normal text-slate-400">{a.optional}</span>
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder={a.institutionPlaceholder}
                        value={regInstitutionName}
                        onChange={(e) => setRegInstitutionName(e.target.value)}
                        className={inputBaseClass}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {a.provinceLabel}{' '}
                      <span className="font-normal text-slate-400">{a.optional}</span>
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        list="reg-province-options"
                        placeholder={a.provincePlaceholder}
                        value={regProvince}
                        onChange={(e) => setRegProvince(e.target.value)}
                        className={inputBaseClass}
                      />
                      <datalist id="reg-province-options">
                        {INDONESIA_PROVINCES.map((prov) => (
                          <option key={prov} value={prov} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {a.addressLabel}{' '}
                      <span className="font-normal text-slate-400">{a.optional}</span>
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder={a.addressPlaceholder}
                        value={regAddress}
                        onChange={(e) => setRegAddress(e.target.value)}
                        className={inputBaseClass}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {a.passwordLabel} <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        placeholder={a.minPasswordPlaceholder}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className={`${inputBaseClass} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword(!showRegPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {a.confirmPasswordLabel} <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showRegConfirmPassword ? 'text' : 'password'}
                        required
                        placeholder={a.confirmPasswordPlaceholder}
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        className={`${inputBaseClass} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        {showRegConfirmPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {regConfirmPassword.length > 0 && (
                  <div
                    className={`flex items-center gap-1.5 text-[11px] font-medium ${
                      passwordMatch ? 'text-emerald-600' : 'text-amber-700'
                    }`}
                  >
                    {passwordMatch ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{a.passwordOk}</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>
                          {regPassword.length < 8
                            ? a.passwordTooShort
                            : a.passwordMismatchInline}
                        </span>
                      </>
                    )}
                  </div>
                )}

                <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={regAgreeTerms}
                    onChange={(e) => setRegAgreeTerms(e.target.checked)}
                    className="w-4 h-4 rounded text-[#0f2744] focus:ring-[#0f2744] border-slate-300 mt-0.5 flex-shrink-0"
                  />
                  <span className="text-xs text-slate-600 leading-relaxed">
                    {a.agreeBefore}{' '}
                    <span className="font-bold text-slate-800">{a.terms}</span> {a.agreeMid}{' '}
                    <span className="font-bold text-slate-800">{a.privacy}</span> Marching Pose.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="group w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#071527] to-[#123059] hover:from-[#040d1a] hover:to-[#0f2744] text-white font-bold text-xs sm:text-sm py-3.5 rounded-xl shadow-md shadow-navy-900/15 hover:shadow-lg transition-all duration-200 disabled:opacity-60 active:scale-[0.99]"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{a.registerLoading}</span>
                    </>
                  ) : (
                    <>
                      <span>{a.registerBtn}</span>
                      <ArrowRight className="w-4 h-4 text-amber-300 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>

                <p className="text-center pt-1 text-xs text-slate-500">
                  {a.hasAccount}{' '}
                  <button
                    type="button"
                    onClick={() => switchTab('masuk')}
                    className="font-bold text-amber-700 hover:text-amber-800 hover:underline transition-colors"
                  >
                    {a.loginHereLink}
                  </button>
                </p>
              </form>
            </div>
          )}
        </main>

        <footer className="w-full max-w-[540px] lg:max-w-none mx-auto pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center lg:justify-between gap-2.5 text-[11px] text-slate-400 font-medium">
          <span className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-amber-600/80" />
            {a.footer1}
          </span>
          <span className="flex items-center gap-1.5">
            <MessageCircle className="w-3.5 h-3.5 text-amber-600/80" />
            {a.footer2}
          </span>
          <span className="flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-amber-600/80" />
            {a.footer3}
          </span>
        </footer>
      </section>
    </div>
  );
}
