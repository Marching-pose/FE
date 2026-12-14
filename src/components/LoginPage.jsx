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
} from 'lucide-react';
import { WORKSHOP_INFO } from '../data/mockData';
import { authApi, setStoredUser, setToken } from '../services/api';
import { INDONESIA_PROVINCES } from '../utils/upload';

export default function LoginPage({
  onNavigate,
  onLoginSuccess,
  initialTab = 'masuk',
  storeInfo = WORKSHOP_INFO,
}) {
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
        email: email.trim(),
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

    if (!regPhoneWa.trim()) {
      setFeedback({ type: 'error', message: 'Nomor WhatsApp aktif wajib diisi.' });
      return;
    }
    if (regPassword.length < 8 || !/[a-zA-Z]/.test(regPassword) || !/[0-9]/.test(regPassword)) {
      setFeedback({
        type: 'error',
        message: 'Kata sandi minimal 8 karakter dan harus mengandung huruf serta angka.',
      });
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
      const detail = err.errors?.[0]?.message || err.message || 'Pendaftaran gagal. Periksa kembali data Anda.';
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
    <div className="min-h-screen lg:h-screen lg:overflow-hidden w-full grid grid-cols-1 lg:grid-cols-2 font-sans text-slate-800 bg-white selection:bg-amber-200 selection:text-amber-900">
      <aside
        onMouseMove={handleShowcaseMouseMove}
        onMouseLeave={() => setSpotlight((prev) => ({ ...prev, active: false }))}
        className="relative hidden lg:flex flex-col justify-between lg:h-screen lg:overflow-hidden bg-[#040d1a] text-white p-8 xl:p-12 overflow-hidden select-none"
      >
        <img
          src="/marching-hero-bg.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-35 scale-105 pointer-events-none"
        />

        <div className="absolute inset-0 bg-gradient-to-br from-[#040d1a]/95 via-[#071527]/80 to-[#0f2744]/85 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#040d1a] via-transparent to-[#040d1a]/70 pointer-events-none" />

        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-500"
          style={{
            opacity: spotlight.active ? 1 : 0,
            background: `radial-gradient(460px circle at ${spotlight.x}% ${spotlight.y}%, rgba(251, 191, 36, 0.17), transparent 65%)`,
          }}
        />

        <div className="animate-aurora-slow absolute -top-24 -left-20 w-[420px] h-[420px] rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />
        <div className="animate-aurora-reverse absolute bottom-10 -right-24 w-[380px] h-[380px] rounded-full bg-sky-400/15 blur-3xl pointer-events-none" />
        <div className="absolute top-0 right-0 bottom-0 w-px bg-gradient-to-b from-transparent via-amber-400/35 to-transparent pointer-events-none" />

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

        <div className="relative z-10 max-w-lg my-auto py-4 space-y-5 animate-auth-enter">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold bg-white/10 text-amber-300 border border-amber-400/30 backdrop-blur-md w-fit">
            <span className="flex items-end gap-[2.5px] h-3" aria-hidden="true">
              <span className="w-[2.5px] h-2 bg-amber-400 rounded-full animate-rhythm-bar" style={{ animationDelay: '0ms' }} />
              <span className="w-[2.5px] h-3 bg-amber-300 rounded-full animate-rhythm-bar" style={{ animationDelay: '180ms' }} />
              <span className="w-[2.5px] h-2.5 bg-amber-400 rounded-full animate-rhythm-bar" style={{ animationDelay: '360ms' }} />
              <span className="w-[2.5px] h-3 bg-amber-200 rounded-full animate-rhythm-bar" style={{ animationDelay: '120ms' }} />
            </span>
            <span>Portal Pelanggan Marching Pose</span>
          </div>

          <h1 className="text-4xl xl:text-[46px] font-extrabold leading-[1.15] tracking-tight text-white">
            Pesan &amp; Pantau{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400">
              Alat &amp; Seragam
            </span>{' '}
            Lebih Mudah.
          </h1>

          <p className="text-sm xl:text-[15px] text-slate-300 leading-relaxed max-w-md">
            Satu portal pelanggan untuk memilih katalog drumband dan seragam, mengirim rincian pesanan otomatis ke WhatsApp owner, memantau progres produksi, dan melakukan repeat order 1-klik.
          </p>

          <div className="flex items-center gap-3 pt-1">
            <div className="h-[2px] w-12 bg-gradient-to-r from-amber-400 to-transparent rounded-full" />
            <span className="text-xs font-medium text-slate-300/90">
              Pendampingan langsung Workshop Ibu Nur Herwiyanti
            </span>
          </div>
        </div>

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
                <span className="text-lg font-extrabold text-white">Real-Time</span>
              </div>
              <p className="text-[11px] font-medium text-slate-300 leading-snug">
                Pelacakan Status Produksi
              </p>
            </div>
          </div>

          <p className="text-[11px] text-slate-400/90">
            &copy; 2026 Marching Pose Yogyakarta. Sistem Manajemen Pesanan Pelanggan.
          </p>
        </div>
      </aside>

      <section className="relative flex flex-col justify-between min-h-screen lg:h-screen lg:overflow-y-auto bg-white px-5 sm:px-10 md:px-14 py-6 sm:py-8">
        <header className="w-full max-w-[500px] lg:max-w-none mx-auto flex items-center justify-between gap-3">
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

          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="hidden lg:inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-900 transition-colors py-2 px-3 -ml-3 rounded-xl hover:bg-slate-100/80"
          >
            <ChevronLeft className="w-4 h-4 text-slate-400" />
            <span>Kembali ke Beranda</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="lg:hidden inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 py-2 px-2.5 rounded-xl hover:bg-slate-100"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('admin-login')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-[#0f2744] text-white text-xs font-semibold transition-all shadow-xs hover:shadow-md"
            >
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Portal Admin</span>
            </button>
          </div>
        </header>

        <main className="w-full max-w-[440px] mx-auto my-auto py-6 sm:py-8 animate-auth-enter">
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
                  Masuk ke Akun Anda
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                  Pantau status pesanan, lakukan repeat order, dan kelola pengiriman pesanan Anda.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Alamat Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      placeholder="nama@sekolah.sch.id"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputBaseClass}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Kata Sandi</label>
                    <button
                      type="button"
                      onClick={() =>
                        setFeedback({
                          type: 'info',
                          message: `Hubungi WhatsApp resmi kami di ${waDisplay} untuk bantuan reset kata sandi.`,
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

          {activeTab === 'daftar' && (
            <div key="tab-daftar" className="animate-auth-tab">
              <div className="mb-4">
                <h2 className="text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight">
                  Buat Akun Pelanggan
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
                  Lengkapi data Anda untuk memesan alat drumband &amp; seragam serta memantau progres pesanan.
                </p>
              </div>

              <form onSubmit={handleRegisterSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Lengkap <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        placeholder="Budi Santoso"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      No. WhatsApp Aktif <span className="text-red-500">*</span>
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

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Alamat Email <span className="text-red-500">*</span>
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

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Sekolah / Instansi / Komunitas{' '}
                    <span className="font-normal text-slate-400">(Opsional)</span>
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Contoh: SMAN 1 Sleman"
                      value={regInstitutionName}
                      onChange={(e) => setRegInstitutionName(e.target.value)}
                      className={inputBaseClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Provinsi{' '}
                    <span className="font-normal text-slate-400">(Opsional)</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      list="reg-province-options"
                      placeholder="Contoh: D.I. Yogyakarta / Jawa Tengah"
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Alamat Pengiriman{' '}
                    <span className="font-normal text-slate-400">(Opsional)</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <textarea
                      rows={2}
                      placeholder="Jl. Pandanaran No. 1, Semarang"
                      value={regAddress}
                      onChange={(e) => setRegAddress(e.target.value)}
                      className={`${inputBaseClass} resize-none`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Kata Sandi <span className="text-red-500">*</span>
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
                        {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Konfirmasi Sandi <span className="text-red-500">*</span>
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
                    <span className="font-bold text-slate-800">Kebijakan Privasi</span> Marching Pose.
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
                      <span>Mendaftarkan...</span>
                    </>
                  ) : (
                    <>
                      <span>Daftar Akun Gratis</span>
                      <ArrowRight className="w-4 h-4 text-amber-300 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>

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

        <footer className="w-full max-w-[500px] lg:max-w-none mx-auto pt-4 border-t border-slate-100 flex flex-wrap items-center justify-center lg:justify-between gap-3 text-[11px] text-slate-400 font-medium">
          <span className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-amber-600/80" />
            Email Permanen &amp; Akun Aman
          </span>
          <span className="flex items-center gap-1.5">
            <MessageCircle className="w-3.5 h-3.5 text-amber-600/80" />
            Integrasi Pesan WhatsApp Otomatis
          </span>
          <span className="flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-amber-600/80" />
            Kualitas Workshop Terjamin
          </span>
        </footer>
      </section>
    </div>
  );
}
