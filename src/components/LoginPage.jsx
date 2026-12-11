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
  FileCheck,
  Award,
  ChevronLeft,
  User,
  Phone,
  Music2,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { authApi, setStoredUser, setToken } from '../services/api';

export default function LoginPage({ onNavigate, onLoginSuccess, initialTab = 'masuk' }) {
  const [activeTab, setActiveTab] = useState(initialTab); // 'masuk' | 'daftar'

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Login state
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Register state
  const [registerRole, setRegisterRole] = useState('sekolah'); // 'sekolah' | 'komunitas'
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  const [regAgreeTerms, setRegAgreeTerms] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'error' | 'info', message: string }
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
        email: emailOrPhone.trim(),
        password,
      });
      const { user, token } = res.data || {};
      if (token) setToken(token);
      if (user) setStoredUser(user);

      if (onLoginSuccess) onLoginSuccess(user);
      else onNavigate(user?.role === 'admin' ? 'admin-login' : 'customer');
    } catch (err) {
      const detail = err.errors?.[0]?.message || err.message || 'Gagal masuk. Periksa email dan kata sandi.';
      setFeedback({ type: 'error', message: detail });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (regPassword.length < 8 || !/[a-zA-Z]/.test(regPassword) || !/[0-9]/.test(regPassword)) {
      setFeedback({ type: 'error', message: 'Kata sandi minimal 8 karakter dan harus mengandung huruf serta angka.' });
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setFeedback({ type: 'error', message: 'Kata sandi dan konfirmasi kata sandi tidak cocok.' });
      return;
    }
    if (!regAgreeTerms) {
      setFeedback({
        type: 'error',
        message: 'Silakan setujui Syarat & Ketentuan serta Kebijakan Privasi terlebih dahulu.',
      });
      return;
    }

    setIsLoading(true);

    try {
      const res = await authApi.register({
        name: regFullName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        phone_wa: regPhone.trim(),
        institution_name:
          registerRole === 'sekolah' ? 'Sekolah / Madrasah Terdaftar' : 'Sanggar / Komunitas',
      });
      const { user, token } = res.data || {};
      if (token) setToken(token);
      if (user) setStoredUser(user);

      if (onLoginSuccess) onLoginSuccess(user);
      else onNavigate('customer');
    } catch (err) {
      const detail = err.errors?.[0]?.message || err.message || 'Pendaftaran gagal. Periksa kembali data Anda.';
      setFeedback({ type: 'error', message: detail });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    setFeedback(null);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      const user = {
        name: 'Drs. Prasetyo Wibowo',
        email: 'kepsek@sman1sleman.sch.id',
        school: 'SMAN 1 Sleman',
        role: 'Kepala Sekolah / Penanggung Jawab',
      };
      if (onLoginSuccess) onLoginSuccess(user);
      else onNavigate('customer');
    }, 500);
  };

  const passwordMatch =
    regConfirmPassword.length > 0 && regPassword === regConfirmPassword && regPassword.length >= 8;

  const inputBaseClass =
    'w-full pl-10 pr-4 py-3 text-xs sm:text-sm border border-slate-200 rounded-xl bg-slate-50/60 hover:border-slate-300 focus:bg-white focus:ring-4 focus:ring-amber-500/15 focus:border-[#0f2744] outline-none transition-all placeholder:text-slate-400 text-slate-800';

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden w-full grid grid-cols-1 lg:grid-cols-2 font-sans text-slate-800 bg-white selection:bg-amber-200 selection:text-amber-900">
      {/* ================= LEFT 50%: FULL-BLEED EDITORIAL STAGE SHOWCASE (FIXED / NO SCROLL) ================= */}
      <aside
        onMouseMove={handleShowcaseMouseMove}
        onMouseLeave={() => setSpotlight((prev) => ({ ...prev, active: false }))}
        className="relative hidden lg:flex flex-col justify-between lg:h-screen lg:overflow-hidden bg-[#040d1a] text-white p-8 xl:p-12 overflow-hidden select-none"
      >
        {/* Full-Bleed Atmospheric Stage Photo */}
        <img
          src="/marching-hero-bg.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-35 scale-105 pointer-events-none"
        />

        {/* Cinematic Navy Vignette & Stage Spotlights */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#040d1a]/95 via-[#071527]/80 to-[#0f2744]/85 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#040d1a] via-transparent to-[#040d1a]/70 pointer-events-none" />

        {/* Interactive Cursor Spotlight */}
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-500"
          style={{
            opacity: spotlight.active ? 1 : 0,
            background: `radial-gradient(460px circle at ${spotlight.x}% ${spotlight.y}%, rgba(251, 191, 36, 0.17), transparent 65%)`,
          }}
        />

        {/* Breathing Ambient Stage Beams */}
        <div className="animate-aurora-slow absolute -top-24 -left-20 w-[420px] h-[420px] rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />
        <div className="animate-aurora-reverse absolute bottom-10 -right-24 w-[380px] h-[380px] rounded-full bg-sky-400/15 blur-3xl pointer-events-none" />

        {/* Subtle Gold Vertical Edge Accent */}
        <div className="absolute top-0 right-0 bottom-0 w-px bg-gradient-to-b from-transparent via-amber-400/35 to-transparent pointer-events-none" />

        {/* Top: Brand Identity */}
        <div className="relative z-10 flex items-center justify-between">
          <div
            onClick={() => onNavigate('landing')}
            className="flex items-center gap-3.5 cursor-pointer group"
          >
            <div className="w-11 h-11 rounded-2xl bg-white/10 backdrop-blur-md border border-amber-400/40 overflow-hidden shadow-lg group-hover:scale-105 transition-transform p-0.5 flex-shrink-0">
              <img
                src="/logo.jpg"
                alt="Marching Pose Logo"
                className="w-full h-full object-cover rounded-[13px]"
              />
            </div>
            <div>
              <span className="block text-lg font-extrabold text-white tracking-tight leading-tight">
                Marching Pose
              </span>
              <span className="block text-[10px] font-bold text-amber-300/90 uppercase tracking-[0.2em]">
                Drumband &amp; Kostum Yogyakarta
              </span>
            </div>
          </div>

          <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white/10 text-amber-200 border border-white/15 backdrop-blur-md">
            Yogyakarta &bull; Sejak 2005
          </span>
        </div>

        {/* Center: Editorial Stage Headline */}
        <div className="relative z-10 max-w-lg my-auto py-4 space-y-5 animate-auth-enter">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold bg-white/10 text-amber-300 border border-amber-400/30 backdrop-blur-md w-fit">
            <span className="flex items-end gap-[2.5px] h-3" aria-hidden="true">
              <span className="w-[2.5px] h-2 bg-amber-400 rounded-full animate-rhythm-bar" style={{ animationDelay: '0ms' }} />
              <span className="w-[2.5px] h-3 bg-amber-300 rounded-full animate-rhythm-bar" style={{ animationDelay: '180ms' }} />
              <span className="w-[2.5px] h-2.5 bg-amber-400 rounded-full animate-rhythm-bar" style={{ animationDelay: '360ms' }} />
              <span className="w-[2.5px] h-3 bg-amber-200 rounded-full animate-rhythm-bar" style={{ animationDelay: '120ms' }} />
            </span>
            <span>Platform Drumband &amp; Kostum #1</span>
          </div>

          <h1 className="text-4xl xl:text-[46px] font-extrabold leading-[1.15] tracking-tight text-white">
            Wujudkan{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400">
              Formasi &amp; Kostum
            </span>{' '}
            Juara.
          </h1>

          <p className="text-sm xl:text-[15px] text-slate-300 leading-relaxed max-w-md">
            Satu ruang terintegrasi untuk pengadaan alat drumband berkualitas, reservasi kostum karnaval eksklusif, dan kelengkapan dokumen SPK &amp; e-Bilyet BOS.
          </p>

          {/* Editorial Accent Divider */}
          <div className="flex items-center gap-3 pt-1">
            <div className="h-[2px] w-12 bg-gradient-to-r from-amber-400 to-transparent rounded-full" />
            <span className="text-xs font-medium text-slate-300/90">
              Pendampingan langsung Workshop Ibu Nur Herwiyanti
            </span>
          </div>
        </div>

        {/* Bottom: Dark-Glass Trust Metric Pills */}
        <div className="relative z-10 space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white/[0.07] hover:bg-white/[0.12] backdrop-blur-md rounded-2xl p-4 border border-white/10 hover:border-amber-300/35 transition-all duration-300 hover:-translate-y-0.5">
              <div className="flex items-center gap-2 text-amber-300 mb-1.5">
                <Users className="w-4 h-4" />
                <span className="text-lg font-extrabold text-white">500+</span>
              </div>
              <p className="text-[11px] font-medium text-slate-300 leading-snug">
                Sekolah &amp; Kontingen Aktif
              </p>
            </div>

            <div className="bg-white/[0.07] hover:bg-white/[0.12] backdrop-blur-md rounded-2xl p-4 border border-white/10 hover:border-amber-300/35 transition-all duration-300 hover:-translate-y-0.5">
              <div className="flex items-center gap-2 text-amber-300 mb-1.5">
                <Star className="w-4 h-4 fill-amber-300" />
                <span className="text-lg font-extrabold text-white">4.9/5</span>
              </div>
              <p className="text-[11px] font-medium text-slate-300 leading-snug">
                Rating Kepuasan Pelanggan
              </p>
            </div>

            <div className="bg-white/[0.07] hover:bg-white/[0.12] backdrop-blur-md rounded-2xl p-4 border border-white/10 hover:border-emerald-300/35 transition-all duration-300 hover:-translate-y-0.5">
              <div className="flex items-center gap-2 text-emerald-300 mb-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span className="text-lg font-extrabold text-white">100%</span>
              </div>
              <p className="text-[11px] font-medium text-slate-300 leading-snug">
                Legal SPK, BAST &amp; BOS
              </p>
            </div>
          </div>

          <p className="text-[11px] text-slate-400/90">
            &copy; 2024 Marching Pose Yogyakarta. Pengadaan Resmi Satuan Pendidikan &amp; Komunitas.
          </p>
        </div>
      </aside>

      {/* ================= RIGHT 50%: PURE WHITE SPACIOUS AUTH CANVAS (SCROLLABLE) ================= */}
      <section className="relative flex flex-col justify-between min-h-screen lg:h-screen lg:overflow-y-auto bg-white px-5 sm:px-10 md:px-14 py-6 sm:py-8">
        {/* Top Utility Navigation */}
        <header className="w-full max-w-[500px] lg:max-w-none mx-auto flex items-center justify-between gap-3">
          {/* Mobile Brand Logo (visible on < lg) */}
          <div
            onClick={() => onNavigate('landing')}
            className="flex lg:hidden items-center gap-2.5 cursor-pointer"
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
                Drumband &amp; Kostum Yogyakarta
              </span>
            </div>
          </div>

          {/* Desktop Back to Home Link */}
          <button
            onClick={() => onNavigate('landing')}
            className="hidden lg:inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-900 transition-colors py-2 px-3 -ml-3 rounded-xl hover:bg-slate-100/80"
          >
            <ChevronLeft className="w-4 h-4 text-slate-400" />
            <span>Kembali ke Beranda</span>
          </button>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate('landing')}
              className="lg:hidden inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 py-2 px-2.5 rounded-xl hover:bg-slate-100"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </button>

            <button
              onClick={() => onNavigate('admin-login')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-[#0f2744] text-white text-xs font-semibold transition-all shadow-xs hover:shadow-md"
            >
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Portal Admin</span>
            </button>
          </div>
        </header>

        {/* Center: Spacious Form Container */}
        <main className="w-full max-w-[430px] mx-auto my-auto py-8 sm:py-10 animate-auth-enter">
          {/* Sliding Segmented Control Tab Switcher */}
          <div className="relative bg-slate-100 p-1.5 rounded-2xl grid grid-cols-2 mb-7 border border-slate-200/70">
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
              Masuk
            </button>
            <button
              type="button"
              onClick={() => switchTab('daftar')}
              className={`relative z-10 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-colors duration-200 flex items-center justify-center gap-1.5 ${
                activeTab === 'daftar' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>Daftar Akun</span>
              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 tracking-wider">
                GRATIS
              </span>
            </button>
          </div>

          {/* Inline Feedback Banner */}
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

          {/* ============ MASUK (LOGIN) TAB ============ */}
          {activeTab === 'masuk' && (
            <div key="tab-masuk" className="animate-auth-tab">
              <div className="mb-7">
                <h2 className="text-2xl sm:text-[28px] font-extrabold text-slate-900 tracking-tight">
                  Masuk ke Akun Anda
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                  Kelola pengadaan alat drumband &amp; reservasi kostum sekolah dengan mudah.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Field 1: Email / No. WhatsApp */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Alamat Email atau No. WhatsApp
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="nama@sekolah.sch.id / 081234567890"
                      value={emailOrPhone}
                      onChange={(e) => setEmailOrPhone(e.target.value)}
                      className={inputBaseClass}
                    />
                  </div>
                </div>

                {/* Field 2: Password */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Kata Sandi</label>
                    <button
                      type="button"
                      onClick={() =>
                        setFeedback({
                          type: 'info',
                          message:
                            'Hubungi WhatsApp resmi kami di +62 812-5131-6106 untuk bantuan reset kata sandi.',
                        })
                      }
                      className="text-xs font-semibold text-amber-700 hover:text-amber-800 hover:underline transition-colors"
                    >
                      Lupa Kata Sandi?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Masukkan kata sandi Anda"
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

                {/* Remember Me */}
                <div className="flex items-center justify-between pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-600 select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded text-[#0f2744] focus:ring-[#0f2744] border-slate-300"
                    />
                    <span>Ingat saya di perangkat ini</span>
                  </label>
                </div>

                {/* Primary CTA */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="group w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#071527] to-[#123059] hover:from-[#040d1a] hover:to-[#0f2744] text-white font-bold text-xs sm:text-sm py-3.5 rounded-xl shadow-md shadow-navy-900/15 hover:shadow-lg transition-all duration-200 disabled:opacity-60 active:scale-[0.99]"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Memvalidasi...</span>
                    </>
                  ) : (
                    <>
                      <span>Masuk Sekarang</span>
                      <ArrowRight className="w-4 h-4 text-amber-300 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>

                {/* Divider */}
                <div className="relative py-2 flex items-center justify-center">
                  <div className="w-full border-t border-slate-200" />
                  <span className="absolute bg-white px-3 text-xs font-medium text-slate-400">
                    atau masuk dengan
                  </span>
                </div>

                {/* Google Login */}
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs sm:text-sm py-3 rounded-xl border border-slate-200 shadow-2xs transition-all hover:border-slate-300 disabled:opacity-60"
                >
                  <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Lanjutkan dengan Google</span>
                </button>

                {/* Switch to Register */}
                <p className="text-center pt-2 text-xs text-slate-500">
                  Belum memiliki akun Marching Pose?{' '}
                  <button
                    type="button"
                    onClick={() => switchTab('daftar')}
                    className="font-bold text-amber-700 hover:text-amber-800 hover:underline transition-colors"
                  >
                    Daftar Gratis
                  </button>
                </p>
              </form>
            </div>
          )}

          {/* ============ DAFTAR AKUN (REGISTER) TAB ============ */}
          {activeTab === 'daftar' && (
            <div key="tab-daftar" className="animate-auth-tab">
              <div className="mb-5">
                <h2 className="text-2xl sm:text-[28px] font-extrabold text-slate-900 tracking-tight">
                  Buat Akun Baru
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
                  Akses katalog pengadaan alat, booking kostum, &amp; administrasi resmi.
                </p>
              </div>

              {/* Role Switcher */}
              <div className="grid grid-cols-2 gap-2.5 mb-5">
                <button
                  type="button"
                  onClick={() => setRegisterRole('sekolah')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                    registerRole === 'sekolah'
                      ? 'bg-[#0f2744] text-white border-[#0f2744] shadow-sm ring-2 ring-amber-400/40'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 text-amber-400" />
                  <span>Panitia / Sekolah</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRegisterRole('komunitas')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                    registerRole === 'komunitas'
                      ? 'bg-[#0f2744] text-white border-[#0f2744] shadow-sm ring-2 ring-amber-400/40'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Music2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Sanggar / Komunitas</span>
                </button>
              </div>

              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                {/* 2-Column Row: Nama Lengkap & No WA */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Lengkap
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        placeholder="Anisa Rahmawati"
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      No. WhatsApp <span className="font-normal text-slate-400">(Opsional)</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        placeholder="081234567890"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        className={inputBaseClass}
                      />
                    </div>
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Alamat Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      placeholder="nama@sekolah.sch.id"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className={inputBaseClass}
                    />
                  </div>
                </div>

                {/* 2-Column Row: Kata Sandi & Konfirmasi */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Kata Sandi
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        placeholder="Min. 8 karakter"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className={`${inputBaseClass} pr-9`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword(!showRegPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        {showRegPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Konfirmasi Sandi
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showRegConfirmPassword ? 'text' : 'password'}
                        required
                        placeholder="Ulangi sandi"
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        className={`${inputBaseClass} pr-9`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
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

                {/* Password match indicator */}
                {regConfirmPassword.length > 0 && (
                  <div
                    className={`flex items-center gap-1.5 text-[11px] font-medium ${
                      passwordMatch ? 'text-emerald-600' : 'text-amber-700'
                    }`}
                  >
                    {passwordMatch ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Kata sandi cocok &amp; memenuhi syarat minimal.</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>
                          {regPassword.length < 8
                            ? 'Minimal 8 karakter diperlukan.'
                            : 'Konfirmasi kata sandi belum cocok.'}
                        </span>
                      </>
                    )}
                  </div>
                )}

                {/* Terms */}
                <label className="flex items-start gap-2.5 pt-0.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={regAgreeTerms}
                    onChange={(e) => setRegAgreeTerms(e.target.checked)}
                    className="w-4 h-4 rounded text-[#0f2744] focus:ring-[#0f2744] border-slate-300 mt-0.5 flex-shrink-0"
                  />
                  <span className="text-xs text-slate-600 leading-relaxed">
                    Saya menyetujui{' '}
                    <span className="font-bold text-slate-800">Syarat &amp; Ketentuan</span> serta{' '}
                    <span className="font-bold text-slate-800">Kebijakan Privasi</span> Marching
                    Pose.
                  </span>
                </label>

                {/* Primary Register CTA */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="group w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#071527] to-[#123059] hover:from-[#040d1a] hover:to-[#0f2744] text-white font-bold text-xs sm:text-sm py-3.5 rounded-xl shadow-md shadow-navy-900/15 hover:shadow-lg transition-all duration-200 disabled:opacity-60 active:scale-[0.99]"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Mendaftarkan...</span>
                    </>
                  ) : (
                    <>
                      <span>Daftar Akun Gratis</span>
                      <ArrowRight className="w-4 h-4 text-amber-300 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>

                {/* Divider */}
                <div className="relative py-1.5 flex items-center justify-center">
                  <div className="w-full border-t border-slate-200" />
                  <span className="absolute bg-white px-3 text-xs font-medium text-slate-400">
                    atau daftar dengan
                  </span>
                </div>

                {/* Google Sign Up */}
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs sm:text-sm py-3 rounded-xl border border-slate-200 shadow-2xs transition-all hover:border-slate-300 disabled:opacity-60"
                >
                  <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Daftar dengan Google</span>
                </button>

                {/* Switch to Login */}
                <p className="text-center pt-1 text-xs text-slate-500">
                  Sudah memiliki akun Marching Pose?{' '}
                  <button
                    type="button"
                    onClick={() => switchTab('masuk')}
                    className="font-bold text-amber-700 hover:text-amber-800 hover:underline transition-colors"
                  >
                    Masuk di sini
                  </button>
                </p>
              </form>
            </div>
          )}
        </main>

        {/* Bottom Subtle Trust Strip */}
        <footer className="w-full max-w-[500px] lg:max-w-none mx-auto pt-4 border-t border-slate-100 flex flex-wrap items-center justify-center lg:justify-between gap-3 text-[11px] text-slate-400 font-medium">
          <span className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-amber-600/80" />
            BOS &amp; LPJ Compliance
          </span>
          <span className="flex items-center gap-1.5">
            <FileCheck className="w-3.5 h-3.5 text-amber-600/80" />
            SPK Resmi &amp; Faktur Pajak
          </span>
          <span className="flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-amber-600/80" />
            Garansi QC Instrumen &amp; Kostum
          </span>
        </footer>
      </section>
    </div>
  );
}
