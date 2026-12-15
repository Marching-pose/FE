import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Eye,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  User,
  X,
} from 'lucide-react';
import { chatbotApi } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import PaginationBar from './PaginationBar';
import CustomSelect from './CustomSelect';

function normalizeChatLog(log, idx) {
  const modeRaw = String(
    log.mode || log.channel || log.role || (log.is_owner ? 'owner' : 'customer')
  ).toLowerCase();
  const mode = modeRaw.includes('owner') || modeRaw.includes('admin') ? 'owner' : 'customer';

  const createdRaw = log.created_at || log.createdAt || '';
  const createdFormatted = createdRaw
    ? new Date(createdRaw).toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '-';

  return {
    id: log.id ?? `log-${idx}`,
    sessionId: log.session_id || log.sessionId || '-',
    mode,
    userMessage: log.user_message ?? log.message ?? log.prompt ?? log.question ?? '-',
    botReply: log.bot_reply ?? log.reply ?? log.response ?? log.answer ?? '-',
    handoff: Boolean(log.handoff ?? log.is_handoff ?? log.wa_handoff),
    createdAt: createdFormatted,
    raw: log,
  };
}

const LOGS_PER_PAGE = 10;

export default function AdminChatbotLogsTab() {
  const { t } = useLanguage();
  const tl = t.admin.chatbotLogsTab;
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [modeFilter, setModeFilter] = useState('all'); // 'all' | 'customer' | 'owner'
  const [selectedLog, setSelectedLog] = useState(null);

  const loadLogs = useCallback(async (targetPage = page) => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await chatbotApi.getLogs({ page: targetPage, limit: LOGS_PER_PAGE });
      const items = Array.isArray(res?.data) ? res.data : [];
      setLogs(items.map(normalizeChatLog));
      const meta = res?.meta || {};
      setTotalPages(Math.max(1, Number(meta.total_pages || 1)));
      setTotalCount(Number(meta.total ?? items.length));
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memuat log percakapan chatbot.');
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadLogs(page);
  }, [page, loadLogs]);

  const visibleLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((item) => {
      const matchesMode = modeFilter === 'all' || item.mode === modeFilter;
      const searchable = [item.sessionId, item.userMessage, item.botReply]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return matchesMode && searchable.includes(q);
    });
  }, [logs, searchQuery, modeFilter]);

  return (
    <div className="flex flex-1 min-h-0 flex-col bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm gap-4 overflow-hidden animate-fadeIn">
      <div className="shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-200">
            {tl.badge}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
            {tl.title}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {tl.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadLogs(page)}
          disabled={isLoading}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-200 inline-flex items-center gap-1.5 disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{tl.reloadBtn}</span>
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}

      <div className="shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="relative w-full sm:max-w-sm">
            <Search className="w-4 h-4 text-[#996515]/75 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tl.searchPh}
              className="w-full pl-9 pr-3.5 py-2.5 border border-[#996515]/35 hover:border-[#996515]/60 rounded-xl bg-white shadow-[0_6px_16px_-6px_rgba(153,101,21,0.22),0_2px_6px_-2px_rgba(7,21,39,0.06)] hover:shadow-[0_10px_22px_-6px_rgba(153,101,21,0.28)] outline-none transition-all duration-200 focus:border-[#996515] focus:shadow-[0_10px_24px_-6px_rgba(153,101,21,0.32)] focus:ring-2 focus:ring-[#996515]/20"
            />
          </div>

          <CustomSelect
            ariaLabel={tl.allModes}
            value={modeFilter}
            onChange={(val) => setModeFilter(val)}
            className="w-full sm:w-48"
            options={[
              { value: 'all', label: tl.allModes },
              { value: 'customer', label: tl.customerMode },
              { value: 'owner', label: tl.ownerMode },
            ]}
            triggerClassName="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:border-slate-300 focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <span className="text-xs font-semibold text-slate-500">
          {tl.totalLogs(totalCount)}
        </span>
      </div>

      <div className="flex-1 min-h-0 overflow-auto border border-slate-200 rounded-2xl">
        <table className="admin-hover-table w-full min-w-[720px] text-left text-xs">
          <thead className="sticky top-0 z-10 bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
            <tr>
              <th className="py-3.5 px-4">{tl.colTime}</th>
              <th className="py-3.5 px-4">{tl.colMode}</th>
              <th className="py-3.5 px-4">{tl.colQuestion}</th>
              <th className="py-3.5 px-4">{tl.colReply}</th>
              <th className="py-3.5 px-4 text-center">{tl.colDetail}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {isLoading && logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-xs text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-amber-600" />
                  {tl.loading}
                </td>
              </tr>
            ) : visibleLogs.length > 0 ? (
              visibleLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="block font-semibold text-slate-800">{log.createdAt}</span>
                    <span className="font-mono text-[10px] text-slate-400 block max-w-[140px] truncate">
                      {log.sessionId}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                        log.mode === 'owner'
                          ? 'bg-navy-900 text-amber-300 border-navy-700'
                          : 'bg-blue-50 text-blue-700 border-blue-200'
                      }`}
                    >
                      {log.mode === 'owner' ? 'Owner AI' : 'Customer'}
                    </span>
                    {log.handoff && (
                      <span className="block mt-1 text-[10px] font-bold text-emerald-700">
                        Handoff WA
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 max-w-xs">
                    <p className="line-clamp-2 text-slate-800 font-medium">{log.userMessage}</p>
                  </td>
                  <td className="py-3.5 px-4 max-w-sm">
                    <p className="line-clamp-2 text-slate-600">{log.botReply}</p>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <button
                      type="button"
                      onClick={() => setSelectedLog(log)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-navy-900 hover:bg-slate-100"
                    >
                      <Eye className="w-3.5 h-3.5 text-amber-600" />
                      <span>Detail</span>
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="py-12 text-center text-xs text-slate-400">
                  <MessageSquare className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                  Belum ada log percakapan chatbot ditemukan.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Server-side Pagination */}
      <div className="shrink-0">
        <PaginationBar
          currentPage={page}
          totalItems={
            searchQuery.trim() || modeFilter !== 'all'
              ? visibleLogs.length
              : Math.max(
                  totalCount,
                  totalPages > 1 ? (totalPages - 1) * LOGS_PER_PAGE + logs.length : logs.length
                )
          }
          itemsPerPage={LOGS_PER_PAGE}
          onPageChange={(nextPage) => {
            if (!isLoading) setPage(nextPage);
          }}
          itemLabelId="log"
          itemLabelEn="logs"
        />
      </div>

      {/* Modal Detail Log */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedLog(null);
          }}
        >
          <div className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#071527] px-6 py-4 text-white">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Detail Percakapan AI ({selectedLog.mode === 'owner' ? 'Owner AI' : 'Customer'})
                </p>
                <h3 className="mt-0.5 font-mono text-xs font-bold text-white/80">
                  Session: {selectedLog.sessionId}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Waktu: {selectedLog.createdAt}</span>
                {selectedLog.handoff && (
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-bold text-emerald-700">
                    Disarankan Handoff WhatsApp
                  </span>
                )}
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-1.5">
                <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-900">
                  <User className="w-3.5 h-3.5" /> Pesan Pengguna
                </p>
                <p className="text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {selectedLog.userMessage}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-navy-900">
                  <Bot className="w-3.5 h-3.5 text-amber-600" /> Balasan AI
                </p>
                <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {selectedLog.botReply}
                </p>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedLog(null)}
                  className="rounded-xl bg-navy-900 px-5 py-2 text-xs font-bold text-white hover:bg-navy-800"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
