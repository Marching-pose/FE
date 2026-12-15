import React, { useRef, useState } from 'react';
import {
  Award,
  MapPin,
  Music2,
  Sparkles,
  Globe,
  Handshake,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import ScrollReveal from './ScrollReveal';

const iconMap = {
  Award,
  MapPin,
  Music2,
  Sparkles,
  Globe,
  Handshake,
};

export default function WhyChooseUs() {
  const { t } = useLanguage();
  const cards = t.about.cards;
  const total = cards.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [exitDirection, setExitDirection] = useState(null); // 'up' | 'down' | null

  const pointerStartY = useRef(0);
  const pointerIdRef = useRef(null);
  const isAnimatingRef = useRef(false);

  const goToIndex = (nextIdx, direction = 'up') => {
    if (isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    setExitDirection(direction);
    setDragY(0);

    window.setTimeout(() => {
      setActiveIndex(((nextIdx % total) + total) % total);
      setExitDirection(null);
      isAnimatingRef.current = false;
    }, 240);
  };

  const handleNext = () => goToIndex(activeIndex + 1, 'up');
  const handlePrev = () => goToIndex(activeIndex - 1, 'down');

  const handlePointerDown = (e) => {
    if (isAnimatingRef.current) return;
    pointerStartY.current = e.clientY;
    pointerIdRef.current = e.pointerId;
    setIsDragging(true);
    setDragY(0);
    if (e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore pointer capture error
      }
    }
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const delta = e.clientY - pointerStartY.current;
    // Clamp drag distance so it feels springy and controlled
    const clamped = Math.max(-140, Math.min(140, delta));
    setDragY(clamped);
  };

  const handlePointerEnd = (e) => {
    if (!isDragging) return;
    const delta = e.clientY - pointerStartY.current;
    setIsDragging(false);
    if (e.currentTarget.releasePointerCapture && pointerIdRef.current !== null) {
      try {
        e.currentTarget.releasePointerCapture(pointerIdRef.current);
      } catch {
        // ignore
      }
    }
    pointerIdRef.current = null;

    if (delta <= -40) {
      handleNext();
    } else if (delta >= 40) {
      handlePrev();
    } else if (Math.abs(delta) < 8) {
      // Quick tap / click advances to the next card
      handleNext();
    } else {
      setDragY(0);
    }
  };

  // Show top 3 cards in stack: front (0), behind (1), deeper behind (2)
  const visibleStack = [0, 1, 2].map((offset) => {
    const idx = (activeIndex + offset) % total;
    return { item: cards[idx], idx, offset };
  });

  return (
    <section
      id="keunggulan"
      className="relative z-10 w-full bg-white pt-10 pb-16 sm:pt-12 sm:pb-20 scroll-mt-24 overflow-x-clip"
    >
      <div className="site-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Left column: Refined Editorial Heading & Intro */}
        <ScrollReveal variant="left" className="lg:col-span-6 space-y-5 min-w-0">
          <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800 bg-amber-50 px-3.5 py-1.5 rounded-full border border-amber-200/70">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            {t.about.badge}
          </span>

          <h2 className="text-2xl sm:text-3xl xl:text-[40px] font-extrabold text-slate-900 tracking-tight leading-[1.18] [text-wrap:balance]">
            {t.about.headlinePart1}{' '}
            <span className="text-[#996515]">{t.about.headlinePart2}</span>
          </h2>

          <p className="text-slate-600 text-sm sm:text-[15px] xl:text-base leading-[1.8] max-w-2xl">
            {t.about.descriptionBefore}{' '}
            <strong className="font-semibold text-slate-800">Marching Pose</strong>{' '}
            {t.about.descriptionAfter}
          </p>

          {/* Core Value Pills */}
          <div className="pt-4 flex flex-wrap items-center gap-2.5 border-t border-slate-100 max-w-2xl">
            {(t.about.coreValues || []).map((val) => (
              <span
                key={val}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition-colors hover:border-amber-300 hover:bg-amber-50/40"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#996515]" />
                {val}
              </span>
            ))}
          </div>
        </ScrollReveal>

        {/* Right column: Single Stacked Swipeable Card Deck */}
        <ScrollReveal
          variant="right"
          delay={120}
          className="lg:col-span-6 flex flex-col sm:flex-row items-center justify-center lg:justify-end gap-5 sm:gap-6 min-w-0"
        >
          <div className="relative w-full max-w-md sm:max-w-xl xl:max-w-2xl h-[335px] sm:h-[340px]">
            {visibleStack
              .slice()
              .reverse()
              .map(({ item, idx, offset }) => {
                const IconComponent = iconMap[item.icon] || Music2;
                const isFront = offset === 0;
                const isDarkCard = idx % 2 === 1;

                let transformStyle = '';
                let opacityValue = 1;

                if (isFront) {
                  if (exitDirection === 'up') {
                    transformStyle = 'translate3d(0, -110px, 0) scale(0.95) rotate(-2deg)';
                    opacityValue = 0;
                  } else if (exitDirection === 'down') {
                    transformStyle = 'translate3d(0, 90px, 0) scale(0.95) rotate(2deg)';
                    opacityValue = 0;
                  } else {
                    const rotateDeg = dragY * 0.03;
                    transformStyle = `translate3d(0, ${dragY}px, 0) rotate(${rotateDeg}deg)`;
                    opacityValue = Math.max(0.45, 1 - Math.abs(dragY) / 260);
                  }
                } else if (offset === 1) {
                  const lift = exitDirection ? 0 : Math.min(18, Math.abs(dragY) * 0.14);
                  const scale = exitDirection ? 1 : 0.95 + Math.min(0.05, Math.abs(dragY) * 0.0004);
                  transformStyle = `translate3d(0, ${18 - lift}px, 0) scale(${scale})`;
                  opacityValue = exitDirection ? 1 : 0.92;
                } else {
                  transformStyle = 'translate3d(0, 34px, 0) scale(0.9)';
                  opacityValue = 0.65;
                }

                const surfaceClasses = isDarkCard
                  ? isFront
                    ? 'bg-gradient-to-br from-[#071527] via-[#0f2744] to-[#133257] border border-slate-700/80 shadow-[0_22px_50px_rgba(7,21,39,0.28)] cursor-pointer hover:border-amber-400/70'
                    : 'bg-gradient-to-br from-[#071527] via-[#0f2744] to-[#133257] border border-slate-700/70 shadow-md pointer-events-none'
                  : isFront
                    ? 'bg-white border border-slate-200/95 shadow-[0_20px_50px_rgba(7,21,39,0.10)] cursor-pointer hover:border-amber-400/80'
                    : offset === 1
                      ? 'bg-slate-50 border border-slate-200/90 shadow-md pointer-events-none'
                      : 'bg-slate-100/90 border border-slate-200/70 shadow-sm pointer-events-none';

                return (
                  <article
                    key={item.id}
                    onPointerDown={isFront ? handlePointerDown : undefined}
                    onPointerMove={isFront ? handlePointerMove : undefined}
                    onPointerUp={isFront ? handlePointerEnd : undefined}
                    onPointerCancel={isFront ? handlePointerEnd : undefined}
                    style={{
                      transform: transformStyle,
                      opacity: opacityValue,
                      zIndex: 30 - offset * 10,
                    }}
                    className={`absolute inset-x-0 top-0 min-h-[290px] sm:min-h-[296px] rounded-3xl p-5 sm:p-7 flex flex-col justify-between select-none touch-none ${
                      isDragging && isFront
                        ? 'transition-none cursor-grabbing'
                        : 'transition-all duration-300 ease-out'
                    } ${surfaceClasses}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-5">
                        <div
                          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center shadow-md shrink-0 ${
                            isDarkCard
                              ? 'bg-white/10 text-amber-300 border border-white/15'
                              : 'bg-[#071527] text-amber-400'
                          }`}
                        >
                          <IconComponent className="w-6 h-6" />
                        </div>

                        <span
                          className={`text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                            isDarkCard
                              ? 'bg-amber-400/15 text-amber-300 border-amber-300/30'
                              : 'bg-amber-50 text-amber-800 border-amber-200/70'
                          }`}
                        >
                          {item.tag}
                        </span>
                      </div>

                      <h3
                        className={`text-lg sm:text-xl font-extrabold mb-2.5 leading-snug ${
                          isDarkCard ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {item.title}
                      </h3>

                      <p
                        className={`text-xs sm:text-sm leading-[1.75] ${
                          isDarkCard ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        {item.desc}
                      </p>
                    </div>

                    <div
                      className={`pt-4 border-t flex items-center justify-between text-[11px] ${
                        isDarkCard ? 'border-white/15 text-slate-300' : 'border-slate-100 text-slate-400'
                      }`}
                    >
                      <span
                        className={`inline-flex items-center gap-1.5 font-semibold ${
                          isDarkCard ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                        {t.about.brandFooter}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          isDarkCard ? 'text-amber-300' : 'text-amber-700'
                        }`}
                      >
                        <span>{t.about.swipeHintCard}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </article>
                );
              })}
          </div>

          {/* Mobile Horizontal Pill Indicator Dots */}
          <div className="flex sm:hidden items-center justify-center gap-2 pt-2">
            {cards.map((item, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goToIndex(idx, idx > activeIndex ? 'up' : 'down')}
                  aria-label={`Tampilkan kartu ${idx + 1}: ${item.title}`}
                  className={`rounded-full transition-all duration-300 ${
                    isCurrent
                      ? 'h-2.5 w-8 bg-[#071527]'
                      : 'h-2 w-2 bg-slate-300 hover:bg-amber-400'
                  }`}
                />
              );
            })}
          </div>

          {/* Desktop Vertical Pill Indicator Dots */}
          <div className="hidden sm:flex flex-col items-center gap-2 shrink-0">
            {cards.map((item, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goToIndex(idx, idx > activeIndex ? 'up' : 'down')}
                  aria-label={`Tampilkan kartu ${idx + 1}: ${item.title}`}
                  className={`rounded-full transition-all duration-300 ${
                    isCurrent
                      ? 'w-2.5 h-8 bg-[#071527]'
                      : 'w-2 h-2 bg-slate-300 hover:bg-amber-400'
                  }`}
                />
              );
            })}
          </div>
        </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
