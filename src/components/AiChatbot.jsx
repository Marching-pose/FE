import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Send,
  MessageCircle,
  RefreshCw,
  MapPin,
  User,
} from 'lucide-react';
import { WORKSHOP_INFO } from '../data/mockData';
import { normalizeStoreWaUrl } from '../utils/mappers';
import { useLanguage } from '../context/LanguageContext';
import { chatbotApi } from '../services/api';

function MajoretteRobotIcon({ className = 'w-6 h-6' }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M24 2C21.2 2 19.5 4.2 20 6.8C20.3 8.2 21.5 9.2 24 9.2C26.5 9.2 27.7 8.2 28 6.8C28.5 4.2 26.8 2 24 2Z"
        fill="#FEF3C7"
        stroke="#F59E0B"
        strokeWidth="1.2"
      />
      <path
        d="M15 10.5C15 9.4 15.9 8.5 17 8.5H31C32.1 8.5 33 9.4 33 10.5L34.5 19H13.5L15 10.5Z"
        fill="#0F2744"
        stroke="#FBBF24"
        strokeWidth="1.5"
      />
      <path d="M14.2 15.5H33.8" stroke="#FBBF24" strokeWidth="1.5" />
      <circle cx="24" cy="12.2" r="1.8" fill="#FBBF24" />
      <path
        d="M12.5 19H35.5C36.3 19 36.8 20 36 20.6C33 21.8 28.8 22.3 24 22.3C19.2 22.3 15 21.8 12 20.6C11.2 20 11.7 19 12.5 19Z"
        fill="#D97706"
      />
      <rect x="9.5" y="25.5" width="3" height="7" rx="1.5" fill="#F59E0B" />
      <rect x="35.5" y="25.5" width="3" height="7" rx="1.5" fill="#F59E0B" />
      <rect
        x="12.5"
        y="21.5"
        width="23"
        height="15.5"
        rx="5"
        fill="#F8FAFC"
        stroke="#CBD5E1"
        strokeWidth="1.4"
      />
      <rect x="15.5" y="24.5" width="17" height="9" rx="3" fill="#071527" />
      <circle cx="20" cy="29" r="1.8" fill="#38BDF8" />
      <circle cx="28" cy="29" r="1.8" fill="#38BDF8" />
      <path
        d="M21.8 31.6C22.6 32.3 25.4 32.3 26.2 31.6"
        stroke="#FBBF24"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M14 42.5C14 39.2 17.5 37.5 24 37.5C30.5 37.5 34 39.2 34 42.5V45H14V42.5Z"
        fill="#0F2744"
        stroke="#FBBF24"
        strokeWidth="1.4"
      />
      <path d="M12.5 39H17" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M31 39H35.5" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="24" cy="41.5" r="1.3" fill="#FBBF24" />
    </svg>
  );
}

const INITIAL_CUSTOMER_MESSAGES = [
  {
    id: 'welcome-1',
    sender: 'bot',
    text: 'Halo! 👋 Saya **Marching Pose AI Assistant**, asisten virtual untuk informasi katalog peralatan drumband, seragam marching band, jam operasional, dan alur pemesanan di Yogyakarta.',
    time: 'Baru saja',
  },
  {
    id: 'welcome-2',
    sender: 'bot',
    text: 'Ada yang bisa saya bantu hari ini? Anda bisa menanyakan katalog produk, estimasi harga, lokasi & jam operasional toko, atau alur pemesanan DP 50% / Pelunasan.',
    time: 'Baru saja',
    quickReplies: [
      '🥁 Produk apa saja yang tersedia di katalog?',
      '👑 Info kostum mayoret & seragam pasukan?',
      '📍 Alamat & jam operasional toko?',
      '📋 Bagaimana alur pemesanan & pembayaran DP?',
    ],
  },
];

const INITIAL_OWNER_MESSAGES = [
  {
    id: 'owner-welcome-1',
    sender: 'bot',
    text: 'Halo! 👋 Saya **Marching Pose Owner AI**, asisten internal untuk menganalisis performa penjualan, pesanan, dan produk toko.',
    time: 'Baru saja',
  },
  {
    id: 'owner-welcome-2',
    sender: 'bot',
    text: 'Silakan tanyakan ringkasan omzet, jumlah pesanan, produk terlaris, atau perbandingan performa penjualan.',
    time: 'Baru saja',
    quickReplies: [
      '📊 Bagaimana ringkasan penjualan bulan ini?',
      '🏆 Apa produk paling laris saat ini?',
      '💰 Berapa total pemasukan dan pesanan yang belum lunas?',
      '📈 Bandingkan penjualan bulan ini dengan bulan lalu',
    ],
  },
];

export default function AiChatbot({
  mode = 'customer',
  storeInfo = WORKSHOP_INFO,
}) {
  const { t } = useLanguage();
  const isOwnerMode = mode === 'owner';
  const initialMessages = isOwnerMode ? INITIAL_OWNER_MESSAGES : INITIAL_CUSTOMER_MESSAGES;
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(initialMessages);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [unreadCount, setUnreadCount] = useState(1);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setUnreadCount(0);
    }
  }, [isOpen, messages, isTyping]);

  const handleToggle = () => {
    setIsOpen((prev) => !prev);
    if (!isOpen) {
      setUnreadCount(0);
    }
  };

  const handleResetChat = () => {
    setMessages(initialMessages);
  };

  const generateFallbackReply = (query) => {
    const q = query.toLowerCase();
    const address = storeInfo?.address || WORKSHOP_INFO.address;
    const hours = storeInfo?.hours || WORKSHOP_INFO.hours;

    if (
      q.includes('alamat') ||
      q.includes('lokasi') ||
      q.includes('jam') ||
      q.includes('operasional') ||
      q.includes('toko') ||
      q.includes('workshop')
    ) {
      return {
        text:
          `📍 **Lokasi & Jam Operasional Marching Pose:**\n` +
          `Alamat: ${address}\n` +
          `Jam Operasional: ${hours}\n\n` +
          `Anda juga dapat menekan tombol Google Maps di bawah untuk melihat petunjuk rute.`,
        actionType: 'maps',
      };
    }

    if (
      q.includes('alur') ||
      q.includes('pesan') ||
      q.includes('bayar') ||
      q.includes('dp') ||
      q.includes('pelunasan') ||
      q.includes('cara')
    ) {
      return {
        text:
          `📋 **Alur Pemesanan di Marching Pose:**\n\n` +
          `1. **Pilih Produk**: Jelajahi katalog dan pilih ukuran/varian, warna, serta jumlah sesuai kebutuhan.\n` +
          `2. **Pembayaran (DP 50% / Lunas)**: Pilih skema DP 50% atau pelunasan penuh dan kirim rincian pesanan via WhatsApp.\n` +
          `3. **Terkonfirmasi**: Admin memverifikasi detail pesanan dan pembayaran hingga pesanan resmi terkonfirmasi.\n` +
          `4. **Barang Diproduksi**: Pesanan disiapkan dan diproduksi sesuai spesifikasi yang disepakati.\n` +
          `5. **Pelunasan & Pengiriman**: Untuk skema DP 50%, pengiriman dilakukan setelah sisa tagihan dilunasi; jika sudah pelunasan penuh, barang langsung dikirim setelah selesai diproduksi.`,
        actionType: 'whatsapp',
      };
    }

    if (q.includes('mayoret') || q.includes('kostum') || q.includes('seragam')) {
      return {
        text:
          `👑 **Kategori Kostum, Atribut Tim & Mayoret:**\n\n` +
          `• **Seragam Drumband** (Celana + Baju, TK/SD/SMP/SMA/Dewasa mulai Rp 168.000)\n` +
          `• **Paket Seragam Drumband** (Celana, Baju, Topi, Sepatu mulai Rp 250.000)\n` +
          `• **Maskot Drumband** (Macan, Elang, Walrus/Singa Laut mulai Rp 1.750.000)\n` +
          `• **Topi Drumband** (Rp 48.000 all ukuran) & **Sepatu Drumband** (mulai Rp 75.000)\n` +
          `• **Stick Mayoret** (mulai Rp 180.000) & **Bendera Color Guard** (mulai Rp 50.000)\n\n` +
          `Silakan masuk ke Portal Pelanggan untuk melihat seluruh 25 produk katalog atau konsultasi langsung via WhatsApp.`,
        actionType: 'whatsapp',
      };
    }

    return {
      text:
        `Terima kasih telah menghubungi **Marching Pose Yogyakarta**! Kami menyediakan 8 kategori lengkap kebutuhan drumband & marching band: Alat Musik Melodis (Pianika), Perkusi (Bass Drum, Cymbals, Marching Bell, Tenor Drum), Tiup (Trumpet), Atribut Mayoret, Kostum & Atribut Tim, Paket Produk, Sparepart, dan Stik & Pemukul.\n\n` +
        `Untuk informasi stok terbaru atau pemesanan bersama Ibu Nur Herwiyanti, Anda dapat langsung terhubung melalui WhatsApp di bawah ini.`,
      actionType: 'whatsapp',
    };
  };

  const handleSendMessage = async (textToSend) => {
    const query = (textToSend || inputText).trim();
    if (!query) return;

    const userMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);

    try {
      const res = isOwnerMode
        ? await chatbotApi.askOwner(query)
        : await chatbotApi.askCustomer(query);
      const data = res?.data;
      if (data?.reply) {
        const botMessage = {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: data.reply,
          time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          actionType: !isOwnerMode && (data.handoff || data.wa_url) ? 'whatsapp' : undefined,
          waUrl: normalizeStoreWaUrl(data.wa_url) || undefined,
        };
        setMessages((prev) => [...prev, botMessage]);
        return;
      }
      throw new Error('Empty reply');
    } catch (err) {
      if (isOwnerMode) {
        const authError = err?.status === 401 || err?.status === 403;
        const botMessage = {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: authError
            ? 'Sesi admin tidak valid atau sudah berakhir. Silakan login ulang sebagai admin untuk menggunakan Asisten Owner AI.'
            : 'Maaf, Asisten Owner AI sedang tidak dapat terhubung ke server. Silakan coba lagi atau periksa data pada tab Ringkasan & Laporan.',
          time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, botMessage]);
      } else {
        const reply = generateFallbackReply(query);
        const botMessage = {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: reply.text,
          time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          actionType: reply.actionType,
        };
        setMessages((prev) => [...prev, botMessage]);
      }
    } finally {
      setIsTyping(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    handleSendMessage();
  };

  const openWhatsApp = (customUrl) => {
    if (customUrl) {
      window.open(normalizeStoreWaUrl(customUrl), '_blank', 'noopener,noreferrer');
      return;
    }
    const waNumber = storeInfo?.whatsappNumber || WORKSHOP_INFO.whatsappNumber;
    const msg = encodeURIComponent(
      'Halo Admin Marching Pose, saya baru saja menggunakan Chatbot AI di website dan ingin berkonsultasi mengenai pemesanan peralatan drumband/seragam.'
    );
    window.open(`https://wa.me/${waNumber}?text=${msg}`, '_blank', 'noopener,noreferrer');
  };

  const openMaps = () => {
    const url =
      storeInfo?.mapsEmbedUrl ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(storeInfo?.address || WORKSHOP_INFO.address)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <div className="fixed bottom-6 right-6 z-50">
        <button
          type="button"
          onClick={handleToggle}
          className="relative flex items-center gap-2.5 bg-[#071527] hover:bg-slate-900 text-white pl-4 pr-5 py-3 rounded-full shadow-2xl border border-slate-700/80 hover:scale-105 active:scale-95 transition-all duration-200 group"
          aria-label="Buka Chatbot AI"
        >
          <div className="relative w-8 h-8 rounded-full bg-amber-400 flex items-center justify-center shadow-sm p-0.5">
            <MajoretteRobotIcon className="w-7 h-7" />
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#071527] animate-pulse"></span>
          </div>

          <div className="text-left">
            <span className="block text-[10px] text-amber-400 font-bold tracking-wider uppercase leading-none">
              {t.chatbot.badge}
            </span>
            <span className="block text-xs font-bold text-white group-hover:text-amber-300 transition-colors leading-tight">
              {isOwnerMode ? 'Asisten Owner AI' : t.chatbot.trigger}
            </span>
          </div>

          {unreadCount > 0 && !isOpen && (
            <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full shadow-md animate-bounce">
              1
            </span>
          )}
        </button>
      </div>

      {isOpen && (
        <div className="fixed bottom-24 right-4 sm:right-6 z-50 w-[92vw] sm:w-[410px] max-w-[420px] h-[580px] max-h-[82vh] bg-white rounded-3xl shadow-2xl border border-slate-200/90 flex flex-col overflow-hidden animate-fadeIn backdrop-blur-md">
          <div className="bg-gradient-to-r from-[#071527] to-[#122b4d] text-white p-4 flex items-center justify-between border-b border-slate-700/80 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="relative w-9 h-9 rounded-xl bg-white overflow-hidden p-0.5 border border-amber-400/60 flex items-center justify-center flex-shrink-0">
                <img src="/logo.jpg" alt="Marching Pose Bot" className="w-full h-full object-cover rounded-lg" />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#071527]"></span>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-extrabold text-white leading-tight">
                    {isOwnerMode ? 'Marching Pose Owner AI' : 'Marching Pose AI Assistant'}
                  </h3>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-semibold border border-amber-400/30">
                    {isOwnerMode ? 'OWNER AI' : 'AI 24/7'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-tight">
                  {isOwnerMode
                    ? 'Tanya ringkasan penjualan & performa toko'
                    : 'Tanya katalog, jam operasional & alur pemesanan'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleResetChat}
                title="Mulai Ulang Chat"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Tutup Chat"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50/70 text-xs">
            {messages.map((msg) => {
              const isBot = msg.sender === 'bot';

              return (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 ${isBot ? 'justify-start' : 'justify-end'}`}
                >
                  {isBot && (
                    <div className="w-8 h-8 rounded-xl bg-[#071527] border border-amber-400/50 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm p-0.5">
                      <MajoretteRobotIcon className="w-7 h-7" />
                    </div>
                  )}

                  <div className="max-w-[85%] space-y-2">
                    <div
                      className={`p-3.5 rounded-2xl shadow-sm leading-relaxed whitespace-pre-wrap ${
                        isBot
                          ? 'bg-white text-slate-800 border border-slate-200/80 rounded-tl-sm'
                          : 'bg-[#996515] text-white font-medium rounded-tr-sm shadow-md'
                      }`}
                    >
                      {msg.text.split('\n').map((line, idx) => {
                        const formatted = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
                        return (
                          <span
                            key={idx}
                            className="block"
                            dangerouslySetInnerHTML={{ __html: formatted }}
                          />
                        );
                      })}
                    </div>

                    {msg.quickReplies && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.quickReplies.map((qr, qrIdx) => (
                          <button
                            key={qrIdx}
                            type="button"
                            onClick={() => handleSendMessage(qr)}
                            className="text-[11px] font-semibold bg-white hover:bg-amber-50 text-slate-700 hover:text-amber-900 border border-slate-200 hover:border-amber-300 px-2.5 py-1.5 rounded-full shadow-2xs transition-all text-left"
                          >
                            {qr}
                          </button>
                        ))}
                      </div>
                    )}

                    {msg.actionType && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {msg.actionType === 'maps' && (
                          <button
                            type="button"
                            onClick={openMaps}
                            className="inline-flex items-center gap-1.5 bg-blue-600 text-white hover:bg-blue-700 px-3 py-1.5 rounded-lg text-[11px] font-bold shadow-sm transition-colors"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>Buka Google Maps Toko</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openWhatsApp(msg.waUrl)}
                          className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-[11px] font-bold shadow-sm transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5 fill-white" />
                          <span>Hubungi Admin WhatsApp</span>
                        </button>
                      </div>
                    )}

                    <span
                      className={`block text-[10px] text-slate-400 px-1 ${
                        isBot ? 'text-left' : 'text-right'
                      }`}
                    >
                      {msg.time}
                    </span>
                  </div>

                  {!isBot && (
                    <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              );
            })}

            {isTyping && (
              <div className="flex gap-2.5 items-center text-slate-500">
                <div className="w-8 h-8 rounded-xl bg-[#071527] border border-amber-400/50 flex items-center justify-center flex-shrink-0 shadow-sm p-0.5">
                  <MajoretteRobotIcon className="w-7 h-7" />
                </div>
                <div className="bg-white border border-slate-200 px-3 py-2 rounded-2xl rounded-tl-sm shadow-sm flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.2s]"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.4s]"></span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleFormSubmit}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 flex-shrink-0"
          >
            <input
              type="text"
              placeholder={
                isOwnerMode
                  ? 'Tanyakan omzet, pesanan, atau produk terlaris...'
                  : 'Tanyakan katalog, jam buka, atau cara pesan...'
              }
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="flex-1 px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none text-slate-800 placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="p-2.5 rounded-xl bg-[#071527] hover:bg-[#996515] disabled:bg-slate-200 disabled:text-slate-400 text-white transition-all shadow-sm"
              aria-label="Kirim Pesan"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
