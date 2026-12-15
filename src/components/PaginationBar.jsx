import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

function buildPageList(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) pages.push('ellipsis-left');
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < totalPages - 1) pages.push('ellipsis-right');
  pages.push(totalPages);
  return pages;
}

export default function PaginationBar({
  currentPage,
  totalItems,
  itemsPerPage,
  onPageChange,
  itemLabelId = 'data',
  itemLabelEn = 'items',
}) {
  const { lang } = useLanguage();
  if (!totalItems || totalItems <= 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = (safePage - 1) * itemsPerPage + 1;
  const endIdx = Math.min(safePage * itemsPerPage, totalItems);
  const pageItems = buildPageList(safePage, totalPages);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs print:hidden">
      <p className="text-slate-500">
        {lang === 'en' ? (
          <>
            Showing{' '}
            <strong className="text-slate-800">
              {startIdx}&ndash;{endIdx}
            </strong>{' '}
            of <strong className="text-slate-800">{totalItems}</strong> {itemLabelEn}
          </>
        ) : (
          <>
            Menampilkan{' '}
            <strong className="text-slate-800">
              {startIdx}&ndash;{endIdx}
            </strong>{' '}
            dari <strong className="text-slate-800">{totalItems}</strong> {itemLabelId}
          </>
        )}
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden xs:inline sm:inline">
            {lang === 'en' ? 'Prev' : 'Sebelumnya'}
          </span>
        </button>

        {pageItems.map((item) =>
          typeof item === 'string' ? (
            <span
              key={item}
              className="inline-flex h-8 w-7 items-center justify-center font-bold text-slate-400"
            >
              &hellip;
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 font-bold tabular-nums transition ${
                safePage === item
                  ? 'bg-navy-900 text-white shadow-2xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="hidden xs:inline sm:inline">
            {lang === 'en' ? 'Next' : 'Berikutnya'}
          </span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
