import React, { useState, useEffect } from 'react';
import { Menu, X, User, LogIn, LogOut, LayoutDashboard, Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function Navbar({ onNavigate, currentUser, onLogout }) {
  const { lang, setLang, t } = useLanguage();
  const navLinks = t.nav.links;
  const [isScrolled, setIsScrolled] = useState(false);
  const [isPastHero, setIsPastHero] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [activeHref, setActiveHref] = useState(() => {
    const hash = window.location.hash;
    return navLinks.some((link) => link.href === hash) ? hash : null;
  });

  useEffect(() => {
    setAvatarFailed(false);
  }, [currentUser?.avatar_url]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 25);
      const heroEl = document.getElementById('profil');
      setIsPastHero(heroEl ? heroEl.getBoundingClientRect().bottom <= 90 : window.scrollY > 560);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  const handleNavClick = (href) => {
    setActiveHref(href);
  };

  const handleOpenLogin = () => {
    if (onNavigate) onNavigate('login');
  };

  const handleOpenRegister = () => {
    if (onNavigate) onNavigate('register');
  };

  const isAdmin = currentUser?.role === 'admin';
  const dashboardTarget = isAdmin ? 'admin-login' : 'customer';
  const dashboardLabel = isAdmin ? t.nav.adminPortal : t.nav.customerPortal;
  const userSubLabel =
    currentUser?.institution_name ||
    (isAdmin ? t.nav.ownerRole : currentUser?.email) ||
    t.nav.customerRole;

  return (
    <header className="fixed top-3 sm:top-4 inset-x-0 z-50 pointer-events-none transition-all duration-300">
      <div className="site-container flex flex-col pointer-events-auto">
        <div
          className={`w-full rounded-full transition-all duration-300 flex items-center justify-between px-3 sm:px-5 py-2 sm:py-2.5 ${
            isPastHero
              ? 'bg-white/85 backdrop-blur-xl shadow-[0_10px_35px_rgba(7,21,39,0.10)] border border-slate-200/80'
              : isScrolled
                ? 'bg-[#071527]/85 backdrop-blur-xl shadow-[0_10px_35px_rgba(4,14,27,0.35)] border border-white/15'
                : 'bg-[#071527]/45 backdrop-blur-md shadow-[0_8px_32px_rgba(4,14,27,0.22)] border border-white/15'
          }`}
        >
          <a
            href="#"
            onClick={() => setActiveHref(null)}
            className="flex items-center gap-2.5 sm:gap-3 group pl-1"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/95 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform flex-shrink-0 ring-2 ring-amber-400/70 overflow-hidden p-0.5">
              <img
                src="/logo.jpg"
                alt="Marching Pose Logo"
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <div className="hidden xs:block sm:block text-left">
              <span
                className={`block text-xs sm:text-sm font-extrabold uppercase leading-tight tracking-wide transition-colors ${
                  isPastHero ? 'text-[#0f2744]' : 'text-white'
                }`}
              >
                Marching Pose
              </span>
              <span
                className={`block text-[9px] sm:text-[10px] font-bold tracking-[0.16em] uppercase transition-colors ${
                  isPastHero ? 'text-amber-600' : 'text-amber-300'
                }`}
              >
                All About Marching
              </span>
            </div>
          </a>

          <nav className="hidden lg:flex items-center gap-6 xl:gap-8">
            {navLinks.map((link) => {
              const isActive = activeHref === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => handleNavClick(link.href)}
                  className={`group relative py-1.5 text-xs xl:text-[13px] transition-colors duration-200 ${
                    isPastHero
                      ? isActive
                        ? 'font-bold text-[#0f2744]'
                        : 'font-semibold text-slate-700 hover:text-[#0f2744]'
                      : isActive
                        ? 'font-bold text-white'
                        : 'font-semibold text-white/85 hover:text-white'
                  }`}
                >
                  <span>{link.name}</span>
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out origin-left ${
                      isPastHero
                        ? 'bg-gradient-to-r from-[#0f2744] to-amber-500'
                        : 'bg-gradient-to-r from-amber-300 to-amber-500'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2 sm:gap-2.5">
            {/* Language Switcher ID / EN */}
            <div
              role="group"
              aria-label="Language switcher"
              className={`inline-flex items-center rounded-full p-0.5 border text-[11px] font-extrabold transition-colors ${
                isPastHero
                  ? 'bg-slate-100/90 border-slate-200 text-slate-600'
                  : 'bg-white/10 border-white/20 text-white/80'
              }`}
            >
              <Globe
                className={`w-3.5 h-3.5 ml-2 mr-1 ${
                  isPastHero ? 'text-amber-600' : 'text-amber-300'
                }`}
              />
              <button
                type="button"
                onClick={() => setLang('id')}
                className={`px-2 py-1 rounded-full transition-all ${
                  lang === 'id'
                    ? isPastHero
                      ? 'bg-[#0f2744] text-white shadow-2xs'
                      : 'bg-amber-400 text-[#071527] shadow-2xs'
                    : isPastHero
                      ? 'hover:text-slate-900'
                      : 'hover:text-white'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 rounded-full transition-all ${
                  lang === 'en'
                    ? isPastHero
                      ? 'bg-[#0f2744] text-white shadow-2xs'
                      : 'bg-amber-400 text-[#071527] shadow-2xs'
                    : isPastHero
                      ? 'hover:text-slate-900'
                      : 'hover:text-white'
                }`}
              >
                EN
              </button>
            </div>

            {currentUser ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate(dashboardTarget)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold shadow-2xs transition-colors ${
                    isPastHero
                      ? 'border-slate-200/80 bg-white/75 text-navy-900 hover:bg-white'
                      : 'border-white/25 bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  <span>{dashboardLabel}</span>
                </button>
                <div
                  className={`flex items-center gap-2 p-1 pr-3 rounded-full border shadow-2xs transition-all ${
                    isPastHero
                      ? 'bg-white/80 hover:bg-white border-slate-200/80'
                      : 'bg-white/15 hover:bg-white/25 border-white/25'
                  }`}
                >
                  <div className="w-7 h-7 rounded-full bg-[#071527] text-amber-400 font-bold text-xs flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {currentUser.avatar_url && !avatarFailed ? (
                      <img
                        src={currentUser.avatar_url}
                        alt={currentUser.name || 'Profil'}
                        onError={() => setAvatarFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : currentUser.name ? (
                      currentUser.name.charAt(0).toUpperCase()
                    ) : (
                      'U'
                    )}
                  </div>
                  <div className="text-left text-xs">
                    <span
                      className={`block font-bold leading-tight max-w-[110px] truncate ${
                        isPastHero ? 'text-slate-800' : 'text-white'
                      }`}
                    >
                      {currentUser.name}
                    </span>
                    <span
                      className={`block text-[9px] leading-none max-w-[110px] truncate ${
                        isPastHero ? 'text-slate-500' : 'text-white/70'
                      }`}
                    >
                      {userSubLabel}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onLogout}
                    title="Keluar (Logout)"
                    className={`ml-1 p-1 rounded-full transition-colors ${
                      isPastHero ? 'text-slate-400 hover:text-red-600' : 'text-white/70 hover:text-red-300'
                    }`}
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleOpenRegister}
                  className={`inline-flex items-center gap-1.5 font-bold text-xs px-4 py-2 rounded-full border transition-all ${
                    isPastHero
                      ? 'bg-white/60 hover:bg-amber-50/90 text-slate-700 hover:text-[#0f2744] border-slate-200/90 hover:border-amber-300'
                      : 'bg-white/10 hover:bg-white/20 text-white border-white/25'
                  }`}
                >
                  <User className={`w-3.5 h-3.5 ${isPastHero ? 'text-amber-600' : 'text-amber-300'}`} />
                  <span>{t.nav.register}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenLogin}
                  className={`inline-flex items-center justify-center font-bold text-xs px-5 py-2 rounded-full shadow-sm hover:shadow-md transition-all ${
                    isPastHero
                      ? 'bg-[#0f2744] hover:bg-[#16365c] text-white'
                      : 'bg-amber-400 hover:bg-amber-300 text-[#071527]'
                  }`}
                >
                  <span>{t.nav.login}</span>
                </button>
              </>
            )}
          </div>

          <div className="flex md:hidden items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLang(lang === 'id' ? 'en' : 'id')}
              aria-label="Switch language"
              className={`px-2.5 py-1.5 rounded-full text-[11px] font-extrabold border inline-flex items-center gap-1 transition-colors ${
                isPastHero
                  ? 'bg-white/90 text-slate-700 border-slate-200'
                  : 'bg-white/15 text-white border-white/25'
              }`}
            >
              <Globe className={`w-3 h-3 ${isPastHero ? 'text-amber-600' : 'text-amber-300'}`} />
              <span>{lang.toUpperCase()}</span>
            </button>
            {!currentUser && (
              <button
                type="button"
                onClick={handleOpenLogin}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 shadow-2xs transition-colors ${
                  isPastHero
                    ? 'bg-[#0f2744] text-white'
                    : 'bg-amber-400 text-[#071527]'
                }`}
              >
                <LogIn className="w-3 h-3" />
                <span>{t.nav.login}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors border shadow-2xs ${
                isPastHero
                  ? 'bg-white/80 text-slate-700 hover:bg-white border-slate-200'
                  : 'bg-white/15 text-white hover:bg-white/25 border-white/25'
              }`}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden mt-2 bg-white/95 backdrop-blur-2xl rounded-3xl p-5 border border-slate-200/80 shadow-2xl space-y-3 animate-fadeIn">
            {currentUser && (
              <>
                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#071527] text-amber-400 font-bold text-xs flex items-center justify-center overflow-hidden">
                      {currentUser.avatar_url && !avatarFailed ? (
                        <img
                          src={currentUser.avatar_url}
                          alt={currentUser.name || 'Profil'}
                          onError={() => setAvatarFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : currentUser.name ? (
                        currentUser.name.charAt(0).toUpperCase()
                      ) : (
                        'U'
                      )}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">{currentUser.name}</h4>
                      <p className="text-[10px] text-slate-500">{userSubLabel}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onLogout();
                      setMobileMenuOpen(false);
                    }}
                    className="text-xs text-red-600 font-bold hover:underline"
                  >
                    Logout
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigate(dashboardTarget);
                  }}
                  className="w-full flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-navy-900 hover:bg-slate-100"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Buka {dashboardLabel}
                </button>
              </>
            )}

            <div className="flex flex-col gap-1">
              {navLinks.map((link) => {
                const isActive = activeHref === link.href;
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => {
                      handleNavClick(link.href);
                      setMobileMenuOpen(false);
                    }}
                    className={`px-4 py-2.5 rounded-2xl text-xs transition-colors flex items-center justify-between ${
                      isActive
                        ? 'font-bold text-[#0f2744] bg-amber-50/70 underline decoration-amber-500 decoration-2 underline-offset-4'
                        : 'font-semibold text-slate-700 hover:bg-slate-100 hover:text-navy-950'
                    }`}
                  >
                    <span>{link.name}</span>
                  </a>
                );
              })}
            </div>

            {!currentUser && (
              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleOpenRegister();
                  }}
                  className="w-full flex items-center justify-center gap-1.5 bg-amber-50/80 hover:bg-amber-50 text-slate-800 text-xs font-bold py-2.5 rounded-full border border-slate-200"
                >
                  <User className="w-3.5 h-3.5 text-amber-600" />
                  <span>{t.nav.register}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleOpenLogin();
                  }}
                  className="w-full flex items-center justify-center gap-1.5 bg-[#0f2744] hover:bg-[#16365c] text-white text-xs font-bold py-2.5 rounded-full"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{t.nav.login}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
