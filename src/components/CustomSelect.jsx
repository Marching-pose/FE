import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export default function CustomSelect({
  value,
  onChange,
  options = [],
  ariaLabel,
  placeholder = '',
  className = '',
  triggerClassName = '',
  menuClassName = '',
  align = 'left', // 'left' | 'right'
  disabled = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const selectedOption = options.find((opt) => String(opt.value) === String(value));

  const updatePosition = () => {
    const triggerEl = triggerRef.current;
    if (!triggerEl) return;

    const rect = triggerEl.getBoundingClientRect();
    const estimatedMenuHeight = Math.min(options.length * 36 + 16, 260);
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < estimatedMenuHeight + 12 && spaceAbove > spaceBelow;

    const minWidth = Math.max(rect.width, 176);
    const maxWidth = Math.min(window.innerWidth - 24, Math.max(340, rect.width));
    const finalWidth = Math.min(Math.max(minWidth, rect.width), maxWidth);

    let left = align === 'right' ? rect.right - finalWidth : rect.left;
    if (left + finalWidth > window.innerWidth - 12) {
      left = window.innerWidth - finalWidth - 12;
    }
    if (left < 12) {
      left = 12;
    }

    setMenuStyle({
      position: 'fixed',
      left,
      width: finalWidth,
      top: openUpward ? undefined : rect.bottom + 6,
      bottom: openUpward ? window.innerHeight - rect.top + 6 : undefined,
      zIndex: 9999,
    });
  };

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen, options.length, align]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        menuRef.current?.contains(event.target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleScrollOrResize = (event) => {
      if (menuRef.current && event?.target && menuRef.current.contains(event.target)) {
        return;
      }
      setIsOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen]);

  return (
    <div className={`relative inline-block ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) setIsOpen((prev) => !prev);
        }}
        className={`inline-flex w-full items-center justify-between gap-2 transition-all outline-none disabled:cursor-not-allowed disabled:opacity-50 ${triggerClassName}`}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {selectedOption?.dotClass && (
            <span className={`h-2 w-2 shrink-0 rounded-full ${selectedOption.dotClass}`} />
          )}
          <span className="truncate">{selectedOption?.label ?? placeholder}</span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 opacity-75 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={ariaLabel}
            style={menuStyle}
            onClick={(e) => e.stopPropagation()}
            className={`max-h-64 overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_14px_34px_rgba(15,23,42,0.14)] animate-fadeIn ${menuClassName}`}
          >
            {options.map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                    isSelected
                      ? 'bg-amber-50 font-bold text-amber-900'
                      : 'font-semibold text-slate-700 hover:bg-slate-100/90 hover:text-slate-900'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2 truncate">
                    {opt.dotClass && (
                      <span className={`h-2 w-2 shrink-0 rounded-full ${opt.dotClass}`} />
                    )}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[#996515]" />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}
