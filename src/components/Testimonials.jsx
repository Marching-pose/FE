import React, { useState, useEffect } from 'react';
import { TESTIMONIALS, WORKSHOP_INFO } from '../data/mockData';
import { storeApi } from '../services/api';
import { mapBackendTestimonial } from '../utils/mappers';
import { useLanguage } from '../context/LanguageContext';
import ScrollReveal from './ScrollReveal';
import {
  Star,
  Quote,
  CheckCircle2,
  Camera,
  Maximize2,
  X,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

export default function Testimonials({ storeInfo = WORKSHOP_INFO }) {
  const { t } = useLanguage();
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [testimonials, setTestimonials] = useState(TESTIMONIALS);

  useEffect(() => {
    storeApi
      .getTestimonials(6)
      .then((res) => {
        if (Array.isArray(res?.data) && res.data.length > 0) {
          setTestimonials(res.data.map(mapBackendTestimonial));
        }
      })
      .catch(() => {
        // Keep mock TESTIMONIALS fallback
      });
  }, []);

  return (
    <div className="w-full bg-white px-2 sm:px-4">
    <section id="testimoni" className="py-16 sm:py-20 rounded-[32px] sm:rounded-[44px] bg-gradient-to-b from-[#f6f8fb] via-[#f8fafc] to-[#f6f8fb] border border-slate-200/45 relative scroll-mt-24 overflow-hidden">
      <div className="site-container">
        
        {/* Section Header */}
        <ScrollReveal variant="up" className="text-center max-w-3xl mx-auto mb-12 sm:mb-14 space-y-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-3.5 py-1.5 rounded-full border border-amber-200/80 shadow-2xs">
            <Camera className="w-3.5 h-3.5 text-amber-600" />
            <span>{t.testimonials.badge}</span>
          </div>
          
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight [text-wrap:balance]">
            {t.testimonials.headline}
          </h2>
          
          <p className="text-slate-600 text-xs sm:text-sm md:text-[15px] leading-relaxed max-w-2xl mx-auto">
            {t.testimonials.subtitle}
          </p>
        </ScrollReveal>
      </div>

      {/* Testimonials Marquee Track (Scrolling to Right) */}
      <ScrollReveal variant="up" delay={120} className="relative w-full overflow-hidden py-3">
          {/* Left & Right Blur/Fade Edge Overlays */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 sm:w-24 lg:w-32 bg-gradient-to-r from-[#f6f8fb] via-[#f6f8fb]/75 to-transparent backdrop-blur-[2px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 sm:w-24 lg:w-32 bg-gradient-to-l from-[#f6f8fb] via-[#f6f8fb]/75 to-transparent backdrop-blur-[2px]"
          />
          <div className="animate-marquee-right flex w-max">
            {[...testimonials, ...testimonials].map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className="w-[310px] sm:w-[350px] lg:w-[380px] shrink-0 pr-6 lg:pr-8 flex"
              >
                <div className="w-full group bg-white rounded-3xl overflow-hidden border border-slate-200/90 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between">
              <div>
                {/* Photo Container */}
                <div className="relative aspect-[16/11] overflow-hidden bg-slate-100 cursor-pointer"
                  onClick={() => setSelectedPhoto(item)}
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/testimonials/testi-aba-karanganyar.jpg';
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  
                  {/* Subtle Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-black/20 opacity-80 group-hover:opacity-90 transition-opacity"></div>

                  {/* Top Badge: Category / Tag */}
                  <div className="absolute top-3 left-3">
                    <span className="inline-flex items-center gap-1 bg-[#0a192f]/85 backdrop-blur-md text-white text-[10px] sm:text-[11px] font-bold px-2.5 py-1 rounded-lg border border-white/20 shadow-xs">
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      {item.tag}
                    </span>
                  </div>

                  {/* Top Right: Zoom Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPhoto(item);
                    }}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-800 flex items-center justify-center shadow-md backdrop-blur-sm opacity-90 group-hover:opacity-100 transition-all hover:scale-110"
                    title="Perbesar Foto Dokumentasi"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>

                  {/* Bottom Image Caption Overlay */}
                  <div className="absolute bottom-2.5 left-3 right-3">
                    <p className="text-[11px] text-white/95 font-medium line-clamp-1 drop-shadow-sm flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                      <span className="truncate">{item.imageCaption}</span>
                    </p>
                  </div>
                </div>

                {/* Card Content Area */}
                <div className="p-6">
                  
                  {/* Rating & Event Date */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1 text-amber-400">
                      {[...Array(item.rating)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    {item.eventDate && (
                      <span className="text-[10px] font-semibold text-slate-400">
                        {item.eventDate}
                      </span>
                    )}
                  </div>

                  {/* Quote Paragraph */}
                  <div className="relative">
                    <Quote className="w-5 h-5 text-amber-500/20 absolute -top-1 -left-1" />
                    <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed italic relative z-10 pl-3">
                      "{item.quote}"
                    </p>
                  </div>

                </div>
              </div>

              {/* Author Footer */}
              <div className="px-6 pb-6 pt-3 border-t border-slate-100/90 flex items-center gap-3.5 mt-auto">
                {item.avatarImage ? (
                  <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-amber-300/80 shadow-sm flex-shrink-0 bg-slate-100">
                    <img
                      src={item.avatarImage}
                      alt={item.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                ) : (
                  <div
                    className={`w-11 h-11 rounded-full ${item.avatarBg} text-amber-300 font-bold text-sm flex items-center justify-center shadow-sm flex-shrink-0`}
                  >
                    {item.avatarText}
                  </div>
                )}
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-tight truncate">
                    {item.name}
                  </h4>
                  <p className="text-[11px] text-slate-500 leading-tight truncate mt-0.5 font-medium">
                    {item.role}
                  </p>
                  <p className="text-[10px] text-amber-800 font-semibold truncate mt-0.5">
                    {item.school}
                  </p>
                </div>
              </div>
              </div>
            </div>
          ))}
          </div>
        </ScrollReveal>

      {/* ================= LIGHTBOX PHOTO MODAL ================= */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 transition-all"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            className="relative w-full max-w-4xl bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setSelectedPhoto(null)}
              className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Photo Preview */}
            <div className="relative max-h-[65vh] bg-slate-950 flex items-center justify-center overflow-hidden">
              <img
                src={selectedPhoto.image}
                alt={selectedPhoto.name}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/testimonials/testi-aba-karanganyar.jpg';
                }}
                className="w-full h-full max-h-[65vh] object-contain"
              />
            </div>

            {/* Modal Caption & Details */}
            <div className="p-6 sm:p-8 bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-slate-100">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200/60">
                    <span>{selectedPhoto.tag}</span>
                  </div>
                  {selectedPhoto.eventDate && (
                    <span className="text-xs font-semibold text-slate-400">
                      &bull; {selectedPhoto.eventDate}
                    </span>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  {selectedPhoto.imageCaption}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 italic">
                  "{selectedPhoto.quote}"
                </p>
                <div className="flex items-center gap-2.5 pt-1">
                  {selectedPhoto.avatarImage && (
                    <img
                      src={selectedPhoto.avatarImage}
                      alt={selectedPhoto.name}
                      className="w-7 h-7 rounded-full object-cover object-top border border-amber-300/80 shrink-0"
                    />
                  )}
                  <p className="text-xs font-semibold text-slate-800">
                    — {selectedPhoto.name} ({selectedPhoto.role})
                  </p>
                </div>
              </div>

              <a
                href={`https://wa.me/${storeInfo?.whatsappNumber || WORKSHOP_INFO.whatsappNumber}?text=${encodeURIComponent(
                  'Halo Ibu Nur Herwiyanti, saya tertarik dengan kostum dan alat seperti pada dokumentasi ini.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xs transition-colors flex-shrink-0"
              >
                <span>{t.testimonials.askSimilarWa}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>

          </div>
        </div>
      )}

    </section>
    </div>
  );
}
