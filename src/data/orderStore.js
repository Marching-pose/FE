import { CUSTOMER_ORDERS } from './customerData';
import { INITIAL_ORDERS, INCOMING_NOTIFICATIONS, SALES_TRANSACTIONS } from './adminData';

const SHARED_ORDERS_KEY = 'harmoni_shared_orders_v1';
const SHARED_TRANSACTIONS_KEY = 'harmoni_shared_transactions_v1';
const SHARED_NOTIFICATIONS_KEY = 'harmoni_shared_notifications_v1';
export const ORDERS_UPDATED_EVENT = 'harmoni-orders-updated';

const safeRead = (key, fallback = []) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const safeWrite = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
};

export const notifyOrdersUpdated = () => {
  window.dispatchEvent(new CustomEvent(ORDERS_UPDATED_EVENT));
};

export const getSharedOrders = () => safeRead(SHARED_ORDERS_KEY, []);

export const getCustomerOrders = () => {
  const shared = getSharedOrders();
  return [...shared, ...CUSTOMER_ORDERS];
};

export const getAdminOrders = () => {
  const shared = getSharedOrders().map((ord) => ({
    id: ord.id,
    spkNumber: ord.spkNumber || `SPK/${ord.id}`,
    customerName: ord.picName || ord.customerName || 'Pelanggan',
    origin: ord.origin || '-',
    picName: ord.picName,
    whatsapp: ord.whatsapp,
    productCategory: `${ord.category} (Marketplace)`,
    specifications: ord.title + (ord.itemSummary ? ` — ${ord.itemSummary}` : ''),
    materialDetails: ord.notes || 'Sesuai spesifikasi katalog Marching Pose',
    sizes: ord.deliveryAddress || '-',
    finalPrice: Number(ord.total || 0),
    dpAmount: Number(ord.dpAmount || 0),
    paymentPlan: ord.paymentPlan || 'dp',
    paymentMethod: ord.paymentMethod || 'QRIS',
    eventDate: ord.eventDate || ord.date,
    status: ord.adminStatus || 'Menunggu Persetujuan',
    paymentStatus: ord.paymentStatus || 'Menunggu Persetujuan Admin',
    progress: ord.progress ?? 15,
    isCustomerOrder: true,
    approvedByAdmin: Boolean(ord.approvedByAdmin),
    isPaid: Boolean(ord.isPaid),
    paymentReference: ord.paymentReference || '',
  }));

  return [...shared, ...INITIAL_ORDERS];
};

export const getAdminTransactions = () => {
  const shared = safeRead(SHARED_TRANSACTIONS_KEY, []);
  return [...shared, ...SALES_TRANSACTIONS];
};

export const getAdminNotifications = () => {
  const shared = safeRead(SHARED_NOTIFICATIONS_KEY, []);
  return [...shared, ...INCOMING_NOTIFICATIONS];
};

export const createSharedOrder = ({
  cartItems,
  itemCount,
  orderType,
  paymentPlan,
  paymentMethod,
  duration,
  eventDate,
  notes,
  rentalTotal,
  dpAmount,
  profile,
  deliveryAddress,
}) => {
  const firstItem = cartItems[0]?.product;
  const extraCount = cartItems.length - 1;
  const orderTitle =
    extraCount > 0
      ? `${firstItem?.title || 'Pesanan'} (+${extraCount} produk lainnya)`
      : firstItem?.title || 'Pesanan Baru';

  const itemSummary = cartItems
    .map(({ product, quantity }) => `${product.title} (${quantity} ${product.priceUnit})`)
    .join(', ');

  const paymentSchemeLabel = paymentPlan === 'dp' ? 'DP 50%' : 'Pelunasan (Full)';
  const formattedDate = eventDate
    ? new Date(`${eventDate}T00:00:00`).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

  const orderId = `MP${Math.floor(1000 + Math.random() * 9000)}`;
  const total = orderType === 'sewa' ? rentalTotal : 0;
  const computedDp = orderType === 'sewa' ? dpAmount : 0;
  const customerOrigin = profile.origin || 'Yogyakarta';

  const newOrder = {
    id: orderId,
    spkNumber: `SPK/${orderId}`,
    date: formattedDate,
    eventDate: eventDate || new Date().toISOString().split('T')[0],
    origin: customerOrigin,
    picName: profile.contactName,
    whatsapp: profile.whatsapp,
    deliveryAddress,
    status: 'Menunggu Persetujuan Admin',
    statusType: 'pending',
    adminStatus: 'Menunggu Persetujuan',
    paymentStatus: 'Menunggu Persetujuan Admin',
    approvedByAdmin: false,
    isPaid: false,
    category: orderType === 'sewa' ? 'Sewa' : 'Pembelian',
    title: orderTitle,
    itemSummary,
    notes: notes || '',
    description: `${itemSummary}. Skema: ${paymentSchemeLabel} via ${paymentMethod}${
      orderType === 'sewa' ? ` (${duration} hari)` : ''
    }.${notes ? ` Catatan: ${notes}` : ''}`,
    image: firstItem?.image || '/costumes/seragam-pasukan-drumband.jpg',
    total,
    dpAmount: computedDp,
    paymentPlan,
    paymentMethod,
    items: `${itemCount} unit`,
    progress: 15,
    canRepeat: false,
    createdAt: new Date().toISOString(),
  };

  const existingOrders = getSharedOrders();
  safeWrite(SHARED_ORDERS_KEY, [newOrder, ...existingOrders]);

  const existingNotifs = safeRead(SHARED_NOTIFICATIONS_KEY, []);
  const newNotif = {
    id: Date.now(),
    title: 'Pesanan Baru via WhatsApp!',
    desc: `${profile.contactName} (${customerOrigin}) mengajukan ${orderType === 'sewa' ? 'sewa' : 'pembelian'} ${orderTitle} (${paymentSchemeLabel} via ${paymentMethod}).`,
    time: 'Baru saja',
    unread: true,
    type: 'order',
  };
  safeWrite(SHARED_NOTIFICATIONS_KEY, [newNotif, ...existingNotifs]);

  notifyOrdersUpdated();
  return newOrder;
};

export const approveSharedOrder = (orderId, finalPriceOverride) => {
  const orders = getSharedOrders();
  const updated = orders.map((ord) => {
    if (ord.id !== orderId) return ord;

    const finalTotal =
      finalPriceOverride !== undefined && finalPriceOverride !== '' && Number(finalPriceOverride) > 0
        ? Number(finalPriceOverride)
        : Number(ord.total || 0);
    const dpAmount = Math.round(finalTotal * 0.5);

    return {
      ...ord,
      total: finalTotal,
      dpAmount,
      approvedByAdmin: true,
      status: 'Disetujui - Siap Dibayar',
      statusType: 'approved_unpaid',
      adminStatus: 'Menunggu Pembayaran',
      paymentStatus: 'Disetujui (Menunggu Pembayaran)',
      progress: 25,
    };
  });

  safeWrite(SHARED_ORDERS_KEY, updated);
  notifyOrdersUpdated();
};

export const rejectSharedOrder = (orderId, reason = 'Pesanan dibatalkan / ditolak oleh admin.') => {
  const orders = getSharedOrders();
  const updated = orders.map((ord) => {
    if (ord.id !== orderId) return ord;
    return {
      ...ord,
      approvedByAdmin: false,
      status: 'Ditolak Admin',
      statusType: 'rejected',
      adminStatus: 'Ditolak',
      paymentStatus: 'Ditolak',
      rejectionReason: reason,
      progress: 0,
    };
  });

  safeWrite(SHARED_ORDERS_KEY, updated);
  notifyOrdersUpdated();
};

export const updateSharedOrderStatus = (orderId, newAdminStatus) => {
  const orders = getSharedOrders();
  const updated = orders.map((ord) => {
    if (ord.id !== orderId) return ord;

    let progress = ord.progress ?? 25;
    let status = ord.status;
    let statusType = ord.statusType;

    if (newAdminStatus === 'Menunggu Persetujuan') {
      progress = 15;
      status = 'Menunggu Persetujuan Admin';
      statusType = 'pending';
    } else if (newAdminStatus === 'Menunggu Pembayaran') {
      progress = 25;
      status = 'Disetujui - Siap Dibayar';
      statusType = 'approved_unpaid';
    } else if (newAdminStatus === 'Sedang Produksi') {
      progress = 55;
      status = 'Dalam Produksi (55%)';
      statusType = 'progress';
    } else if (newAdminStatus === 'Fitting Workshop') {
      progress = 80;
      status = 'Fitting Workshop (80%)';
      statusType = 'progress';
    } else if (newAdminStatus === 'Siap Kirim') {
      progress = 95;
      status = 'Siap Kirim (95%)';
      statusType = 'progress';
    } else if (newAdminStatus === 'Selesai') {
      progress = 100;
      status = 'Lunas & Selesai';
      statusType = 'complete';
    }

    return {
      ...ord,
      adminStatus: newAdminStatus,
      status,
      statusType,
      progress,
      canRepeat: newAdminStatus === 'Selesai',
    };
  });

  safeWrite(SHARED_ORDERS_KEY, updated);
  notifyOrdersUpdated();
};

export const completeSimulatedPayment = (orderId, { paymentMethod, paymentReference, paidAmount }) => {
  const orders = getSharedOrders();
  let paidOrder = null;

  const updated = orders.map((ord) => {
    if (ord.id !== orderId) return ord;
    const isDp = ord.paymentPlan === 'dp';
    paidOrder = {
      ...ord,
      isPaid: true,
      paidAt: new Date().toISOString(),
      paidAmount,
      paymentMethod,
      paymentReference,
      status: isDp ? 'DP Terbayar - Dalam Produksi' : 'Lunas - Dalam Produksi',
      statusType: 'progress',
      adminStatus: 'Sedang Produksi',
      paymentStatus: isDp ? `DP 50% Lunas (${paymentMethod})` : `Lunas Full (${paymentMethod})`,
      progress: 50,
    };
    return paidOrder;
  });

  safeWrite(SHARED_ORDERS_KEY, updated);

  if (paidOrder) {
    const existingTransactions = safeRead(SHARED_TRANSACTIONS_KEY, []);
    const newTx = {
      id: `INV-${paidOrder.id}`,
      date: new Date().toISOString().split('T')[0],
      schoolName: `${paidOrder.picName || 'Pelanggan'} (${paidOrder.origin || '-'})`,
      description: `${paidOrder.title} (${paidOrder.paymentPlan === 'dp' ? 'DP 50%' : 'Pelunasan'})`,
      method: `Simulasi ${paymentMethod} (${paymentReference})`,
      subtotal: Number(paidAmount || 0),
      tax: 0,
      total: Number(paidAmount || 0),
      status: paidOrder.paymentPlan === 'dp' ? 'DP 50%' : 'Lunas',
    };
    safeWrite(SHARED_TRANSACTIONS_KEY, [newTx, ...existingTransactions]);

    const existingNotifs = safeRead(SHARED_NOTIFICATIONS_KEY, []);
    const newNotif = {
      id: Date.now() + 1,
      title: 'Pembayaran Pelanggan Diterima!',
      desc: `${paidOrder.picName || 'Pelanggan'} (${paidOrder.origin || '-'}) telah membayar ${new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
      }).format(paidAmount)} via ${paymentMethod} (Ref: ${paymentReference}).`,
      time: 'Baru saja',
      unread: true,
      type: 'payment',
    };
    safeWrite(SHARED_NOTIFICATIONS_KEY, [newNotif, ...existingNotifs]);
  }

  notifyOrdersUpdated();
  return paidOrder;
};
