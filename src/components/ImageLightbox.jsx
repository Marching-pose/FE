import React, { useEffect, useState } from 'react';
import { RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function ImageLightbox({ isOpen, src, alt = '', fallbackSrc, onClose }) {
  const { lang } = useLanguage();
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (!isOpen) return;
    setScale(1);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
      if (event.key === '+' || event.key === '=') {
        setScale((prev) => Math.min(3, Number((prev + 0.25).toFixed(2))));
      }
      if (event.key === '-') {
        setScale((prev) => Math.max(1, Number((prev - 0.25).toFixed(2))));
      }
      if (event.key === '0') setScale(1);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !src) return null;

  const zoomIn = () => setScale((prev) => Math.min(3, Number((prev + 0.5).toFixed(2))));
  const zoomOut = () => setScale((prev) => Math.max(1, Number((prev - 0.5).toFixed(2))));
  const resetZoom = () => setScale(1);
  const toggleZoom = () => setScale((prev) => (prev > 1 ? 1 : 2));

  const handleWheel = (event) => {
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.25 : -0.25;
    setScale((prev) => Math.min(3, Math.max(1, Number((prev + delta).toFixed(2)))));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt || (lang === 'en' ? 'Product photo preview' : 'Pratinjau foto produk')}
      className="fixed inset-0 z-[70] flex flex-col bg-slate-950/92 backdrop-blur-md"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      {/* Top Bar */}
      <div className="flex shrink-0 items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <p className="truncate text-xs font-bold text-white/90 sm:text-sm">{alt}</p>
        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2 py-1 text-white backdrop-blur-sm">
            <button
              type="button"
              onClick={zoomOut}
              disabled={scale <= 1}
              aria-label={lang === 'en' ? 'Zoom out' : 'Perkecil'}
              className="rounded-full p-1 transition hover:bg-white/15 disabled:opacity-35"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="min-w-[44px] text-center text-[11px] font-bold tabular-nums">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              onClick={zoomIn}
              disabled={scale >= 3}
              aria-label={lang === 'en' ? 'Zoom in' : 'Perbesar'}
              className="rounded-full p-1 transition hover:bg-white/15 disabled:opacity-35"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            {scale > 1 && (
              <button
                type="button"
                onClick={resetZoom}
                aria-label="Reset zoom"
                title="Reset"
                className="rounded-full p-1 transition hover:bg-white/15"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'en' ? 'Close preview' : 'Tutup pratinjau'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Image Viewport */}
      <div
        className="flex flex-1 items-center justify-center overflow-auto p-4 sm:p-8"
        onWheel={handleWheel}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose?.();
        }}
      >
        <img
          src={src}
          alt={alt}
          onClick={toggleZoom}
          onError={(e) => {
            if (!fallbackSrc) return;
            e.currentTarget.onerror = null;
            e.currentTarget.src = fallbackSrc;
          }}
          style={{
            transform: `scale(${scale})`,
            transformOrigin: 'center center',
          }}
          className={`max-h-[80vh] max-w-[92vw] select-none rounded-2xl object-contain shadow-2xl transition-transform duration-200 ${
            scale > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'
          }`}
          draggable={false}
        />
      </div>

      {/* Bottom Hint */}
      <div className="shrink-0 pb-4 text-center text-[11px] font-medium text-white/60">
        {lang === 'en'
          ? 'Click photo or scroll to zoom · Press Esc to close'
          : 'Klik foto atau scroll untuk zoom · Tekan Esc untuk menutup'}
      </div>
    </div>
  );
}
