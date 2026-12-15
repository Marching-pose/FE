import React, { useEffect, useRef, useState } from 'react';
import { WORKSHOP_INFO } from '../data/mockData';
import { useLanguage } from '../context/LanguageContext';
import ScrollReveal from './ScrollReveal';
import {
  MapPin,
  Clock,
  Phone,
  Mail,
  Navigation,
  ExternalLink,
  RotateCcw,
  Instagram,
} from 'lucide-react';

export default function WorkshopLocation({ storeInfo = WORKSHOP_INFO }) {
  const { lang, t } = useLanguage();
  const iframeRef = useRef(null);
  const [mapInteracted, setMapInteracted] = useState(false);
  const [mapResetKey, setMapResetKey] = useState(0);

  useEffect(() => {
    const handleWindowBlur = () => {
      if (document.activeElement === iframeRef.current) {
        setMapInteracted(true);
      }
    };
    window.addEventListener('blur', handleWindowBlur);
    return () => window.removeEventListener('blur', handleWindowBlur);
  }, []);

  const handleRecenterMap = () => {
    setMapInteracted(false);
    setMapResetKey((prev) => prev + 1);
  };
  const address = storeInfo?.address || WORKSHOP_INFO.address;
  const hours = lang === 'en' ? t.contact.hoursValue : storeInfo?.hours || WORKSHOP_INFO.hours;
  const phone = storeInfo?.phone || WORKSHOP_INFO.phone;
  const waNumber = storeInfo?.whatsappNumber || WORKSHOP_INFO.whatsappNumber;
  const rawEmail = storeInfo?.email;
  const email =
    !rawEmail || rawEmail === 'info@marchingpose.com' ? WORKSHOP_INFO.email : rawEmail;
  const instagramHandle = storeInfo?.instagramHandle || WORKSHOP_INFO.instagramHandle;
  const instagramUrl = storeInfo?.instagramUrl || WORKSHOP_INFO.instagramUrl;
  const latitude = storeInfo?.latitude ?? storeInfo?.lat;
  const longitude = storeInfo?.longitude ?? storeInfo?.lng;
  const hasCoords =
    latitude !== null &&
    latitude !== undefined &&
    longitude !== null &&
    longitude !== undefined &&
    Number.isFinite(Number(latitude)) &&
    Number.isFinite(Number(longitude));
  const mapsUrl =
    storeInfo?.mapsUrl ||
    storeInfo?.maps_url ||
    storeInfo?.mapsEmbedUrl ||
    (hasCoords
      ? `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`);
  const iframeSrc = hasCoords
    ? `https://maps.google.com/maps?q=${Number(latitude)},${Number(longitude)}&t=&z=16&ie=UTF8&iwloc=&output=embed`
    : `https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  const openGoogleMaps = () => {
    window.open(mapsUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <section
      id="workshop"
      className="py-16 sm:py-20 w-full scroll-mt-24"
    >
      <div className="site-container">
      <div className="bg-white rounded-3xl p-6 sm:p-8 lg:p-10 xl:p-12 border border-slate-200/90 shadow-xl shadow-slate-200/50">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <ScrollReveal variant="left" className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800 bg-amber-50 border border-amber-200">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
              {t.contact.badge}
            </span>

            <h2 className="text-2xl sm:text-3xl md:text-[36px] font-extrabold text-slate-900 tracking-tight leading-[1.18] [text-wrap:balance]">
              {t.contact.headlinePart1}{' '}
              <span className="text-[#996515]">{t.contact.headlinePart2}</span>
            </h2>

            <p className="text-slate-600 text-xs sm:text-sm md:text-[15px] leading-[1.75]">
              {t.contact.subtitle}
            </p>

            <div className="space-y-3.5 pt-1">
              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-100 hover:border-slate-300 transition-colors">
                <div className="w-9 h-9 rounded-lg bg-[#071527] text-amber-400 flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5">
                  <MapPin className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {t.contact.addressTitle}
                  </h4>
                  <p className="text-xs sm:text-sm font-semibold text-slate-800 mt-0.5 leading-snug">
                    {address}
                  </p>
                  {WORKSHOP_INFO.landmarks && (
                    <p className="text-[11px] text-slate-500 mt-1">{WORKSHOP_INFO.landmarks}</p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-100 hover:border-slate-300 transition-colors">
                <div className="w-9 h-9 rounded-lg bg-[#071527] text-amber-400 flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5">
                  <Clock className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {t.contact.hoursTitle}
                  </h4>
                  <p className="text-xs sm:text-sm font-semibold text-slate-800 mt-0.5">{hours}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-100 hover:border-amber-300 hover:bg-white transition-all">
                  <div className="w-9 h-9 rounded-lg bg-[#071527] text-amber-400 flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5">
                    <Phone className="w-5 h-5 text-amber-400" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {t.contact.waEmailTitle}
                    </h4>
                    <a
                      href={`https://wa.me/${waNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-xs sm:text-sm font-semibold text-slate-800 hover:text-[#0f2744] hover:underline mt-0.5"
                    >
                      {phone}
                    </a>
                    {email && (
                      <a
                        href={`mailto:${email}`}
                        className="text-[11px] text-slate-600 hover:text-[#0f2744] hover:underline mt-1 flex items-center gap-1.5 truncate"
                      >
                        <Mail className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span className="truncate">{email}</span>
                      </a>
                    )}
                  </div>
                </div>

                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-100 hover:border-amber-300 hover:bg-white transition-all group"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#071527] text-amber-400 flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5">
                    <Instagram className="w-5 h-5 text-amber-400" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {t.contact.igTitle}
                    </h4>
                    <p className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-[#0f2744] mt-0.5 flex items-center gap-1">
                      <span>{instagramHandle}</span>
                      <ExternalLink className="w-3 h-3 opacity-60" />
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {t.contact.igSub}
                    </p>
                  </div>
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={openGoogleMaps}
                className="inline-flex items-center gap-2 bg-[#0f2744] hover:bg-slate-900 text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-xl shadow-sm transition-all duration-200"
              >
                <Navigation className="w-4 h-4 text-amber-400" />
                <span>{t.contact.openMapsBtn}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>

              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-white hover:bg-amber-50/70 text-slate-800 hover:text-[#0f2744] font-bold text-xs sm:text-sm px-5 py-3 rounded-xl border border-slate-200 hover:border-amber-300 shadow-2xs transition-all duration-200"
              >
                <Instagram className="w-4 h-4 text-amber-600" />
                <span>{t.contact.igBtnPrefix} {instagramHandle}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-70" />
              </a>
            </div>
          </ScrollReveal>

          <ScrollReveal variant="right" delay={120} className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-md">
              <div className="relative h-80 sm:h-96 w-full">
                <iframe
                  key={mapResetKey}
                  ref={iframeRef}
                  title="Peta Lokasi Toko Marching Pose Yogyakarta"
                  src={iframeSrc}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-full w-full border-0"
                />

                {!mapInteracted ? (
                  <div className="pointer-events-none absolute inset-0 overflow-hidden">
                    <span className="animate-map-pin-ripple absolute left-1/2 top-1/2 h-8 w-8 rounded-full border-2 border-red-500/70 bg-red-500/20" />
                    <span
                      className="animate-map-pin-ripple absolute left-1/2 top-1/2 h-8 w-8 rounded-full border-2 border-amber-400/70 bg-amber-400/15"
                      style={{ animationDelay: '1.6s' }}
                    />
                    <span className="animate-map-pin-shadow absolute left-1/2 top-1/2 h-2.5 w-7 rounded-full bg-slate-900/40 blur-[2px]" />

                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full">
                      <button
                        type="button"
                        onClick={openGoogleMaps}
                        aria-label="Buka lokasi Marching Pose di Google Maps"
                        className="pointer-events-auto group flex flex-col items-center focus:outline-none"
                      >
                        <div className="animate-map-pin-tuing flex flex-col items-center">
                          <span className="mb-1.5 whitespace-nowrap rounded-full bg-[#071527] px-3 py-1 text-[11px] font-bold text-white shadow-lg ring-2 ring-white/90 transition-transform group-hover:scale-105">
                            Marching Pose
                          </span>
                          <svg
                            viewBox="0 0 36 46"
                            className="h-11 w-9 drop-shadow-[0_6px_10px_rgba(15,23,42,0.35)]"
                            aria-hidden="true"
                          >
                            <path
                              d="M18 1.5C8.9 1.5 1.5 8.9 1.5 18c0 12.1 16.5 26.5 16.5 26.5S34.5 30.1 34.5 18C34.5 8.9 27.1 1.5 18 1.5z"
                              fill="#dc2626"
                              stroke="#ffffff"
                              strokeWidth="2.5"
                            />
                            <circle cx="18" cy="17.5" r="6" fill="#ffffff" />
                            <circle cx="18" cy="17.5" r="3" fill="#f59e0b" />
                          </svg>
                        </div>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleRecenterMap}
                    className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 backdrop-blur-sm px-3 py-1.5 text-[11px] font-bold text-slate-800 shadow-md border border-slate-200 hover:bg-slate-50 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                    <span>{t.contact.recenterPin}</span>
                  </button>
                )}
              </div>
              <div className="bg-white/95 backdrop-blur-md px-4 py-3 border-t border-slate-200 flex items-center justify-between gap-3">
                <div className="text-[11px] text-slate-600 truncate">
                  <strong className="text-slate-900">Marching Pose Yogyakarta:</strong> {address}
                </div>
                <button
                  type="button"
                  onClick={openGoogleMaps}
                  className="shrink-0 text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 hover:underline"
                >
                  <span>{t.contact.directions}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
      </div>
    </section>
  );
}
