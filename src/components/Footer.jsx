import React from 'react';
import { WORKSHOP_INFO } from '../data/mockData';
import { Phone, MapPin, Clock, Instagram, Mail } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import ScrollReveal from './ScrollReveal';

export default function Footer({ storeInfo = WORKSHOP_INFO }) {
  const { lang, t } = useLanguage();
  const address = storeInfo?.address || WORKSHOP_INFO.address;
  const hours = lang === 'en' ? t.contact.hoursValue : storeInfo?.hours || WORKSHOP_INFO.hours;
  const phone = storeInfo?.phone || WORKSHOP_INFO.phone;
  const waNumber = storeInfo?.whatsappNumber || WORKSHOP_INFO.whatsappNumber;
  const rawEmail = storeInfo?.email;
  const email =
    !rawEmail || rawEmail === 'info@marchingpose.com' ? WORKSHOP_INFO.email : rawEmail;
  const instagramHandle = storeInfo?.instagramHandle || WORKSHOP_INFO.instagramHandle;
  const instagramUrl = storeInfo?.instagramUrl || WORKSHOP_INFO.instagramUrl;

  return (
    <footer className="bg-white border-t border-slate-200 pt-16 pb-10 text-slate-600 text-xs sm:text-sm">
      <div className="site-container">
        <ScrollReveal variant="up">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-slate-200">
          {/* Brand Column */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-4">
            <a href="#profil" className="inline-flex items-center gap-3 group">
              <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm flex items-center justify-center p-1 flex-shrink-0 group-hover:border-amber-400 transition-colors">
                <img
                  src="/logo.jpg"
                  alt="Marching Pose Logo"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <div>
                <span className="block text-base font-extrabold uppercase tracking-wide text-slate-900 leading-tight">
                  MARCHING POSE
                </span>
                <span className="block text-[11px] font-bold text-amber-600 tracking-[0.16em] uppercase">
                  ALL ABOUT MARCHING
                </span>
              </div>
            </a>

            <p className="text-slate-500 text-xs sm:text-[13px] leading-[1.75] max-w-sm">
              {t.footer.description}
            </p>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-2 space-y-3.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              {t.footer.navTitle}
            </h4>
            <ul className="space-y-2.5">
              {t.footer.navLinks.map((link) => (
                <li key={link.name}>
                  <a
                    href={link.href}
                    className="text-slate-500 hover:text-[#0f2744] hover:translate-x-0.5 inline-block transition-all text-xs font-medium"
                  >
                    {link.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Product Categories */}
          <div className="lg:col-span-2 space-y-3.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              {t.footer.catTitle}
            </h4>
            <ul className="space-y-2.5">
              {t.footer.catLinks.map((cat) => (
                <li key={cat.name}>
                  <a
                    href={cat.href}
                    className="text-slate-500 hover:text-[#0f2744] hover:translate-x-0.5 inline-block transition-all text-xs font-medium"
                  >
                    {cat.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Workshop & Contact */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-3.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              {t.footer.contactTitle}
            </h4>
            <div className="space-y-2.5 text-xs text-slate-500 leading-relaxed">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <span>{address}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>{hours}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <a
                  href={`https://wa.me/${waNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#0f2744] font-semibold transition-colors"
                >
                  WhatsApp: {phone}
                </a>
              </p>
              {email && (
                <p className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  <a
                    href={`mailto:${email}`}
                    className="hover:text-[#0f2744] font-semibold transition-colors break-all"
                  >
                    {email}
                  </a>
                </p>
              )}
              <p className="flex items-center gap-2.5">
                <Instagram className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#0f2744] font-semibold transition-colors"
                >
                  Instagram: {instagramHandle}
                </a>
              </p>
            </div>
          </div>
        </div>

        <div className="pt-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>{t.footer.copyright}</p>
          <span className="text-[11px] font-medium text-slate-400">{t.footer.origin}</span>
        </div>
        </ScrollReveal>
      </div>
    </footer>
  );
}
