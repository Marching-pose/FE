import { PRODUCTS, TESTIMONIALS } from '../data/mockData';

const FALLBACK_IMAGES = {
  kostum: PRODUCTS.find((p) => p.category === 'kostum')?.image || '/images/kostum-mayoret.jpg',
  alat: PRODUCTS.find((p) => p.category === 'alat')?.image || '/images/snare-drum.jpg',
};

export function mapCategorySlugToTab(slug = '', name = '') {
  const text = `${slug} ${name}`.toLowerCase();
  if (text.includes('aksesori') || text.includes('aksesoris')) {
    return 'aksesori';
  }
  if (text.includes('kostum') || text.includes('seragam') || text.includes('busana') || text.includes('mayoret')) {
    return 'kostum';
  }
  return 'alat';
}

export function mapBackendProduct(p) {
  if (!p) return null;
  const tabCategory = mapCategorySlugToTab(p.category?.slug, p.category?.name);
  return {
    id: p.id,
    title: p.name,
    category: tabCategory,
    categorySlug: p.category?.slug || tabCategory,
    categoryName: p.category?.name || (tabCategory === 'kostum' ? 'Kostum & Busana' : 'Alat Musik'),
    price: p.base_price ?? 0,
    priceUnit: tabCategory === 'kostum' ? 'set' : 'unit',
    desc: p.description || 'Produk berkualitas workshop Marching Pose Yogyakarta.',
    image: p.image_url || FALLBACK_IMAGES[tabCategory] || FALLBACK_IMAGES.alat,
    tagPrimary: p.category?.name || (tabCategory === 'kostum' ? 'Kostum & Seragam' : 'Alat Musik'),
    tagSecondary: p.default_material || 'Standar Workshop',
    specs: [
      p.default_material ? `Material: ${p.default_material}` : null,
      p.default_size_info ? `Ukuran: ${p.default_size_info}` : null,
      p.is_available === false ? 'Stok sedang tidak tersedia' : 'Ready Stock Workshop',
    ].filter(Boolean),
    default_material: p.default_material || '',
    default_size_info: p.default_size_info || '',
    is_available: p.is_available !== false,
    raw: p,
  };
}

export function mapBackendTestimonial(t, idx = 0) {
  const fallback = TESTIMONIALS[idx % TESTIMONIALS.length];
  return {
    id: t.id,
    name: t.author_name || fallback?.name || 'Pelanggan Marching Pose',
    role: t.institution_name || fallback?.role || 'Instansi / Sekolah',
    quote: t.content || fallback?.quote || '',
    rating: t.rating || 5,
    image: fallback?.image || '/images/testi-1.jpg',
    tag: t.institution_name ? 'Sekolah & Instansi' : fallback?.tag || 'Pelanggan Terverifikasi',
    imageCaption: t.institution_name || fallback?.imageCaption || 'Dokumentasi Marching Pose',
    created_at: t.created_at,
  };
}

const ORDER_STATUS_LABEL = {
  menunggu_dp: 'Menunggu DP',
  dalam_produksi: 'Sedang Produksi',
  siap_kirim: 'Siap Kirim',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan',
};

const PAYMENT_STATUS_LABEL = {
  unpaid: 'Belum Bayar',
  dp_paid: 'DP Dibayar',
  paid: 'Lunas',
};

export function mapBackendOrderToCustomerOrder(o) {
  const items = Array.isArray(o.items) ? o.items : [];
  const firstItem = items[0];
  const extraCount = Math.max(0, items.length - 1);
  const title = firstItem
    ? extraCount > 0
      ? `${firstItem.product_name_snapshot} (+${extraCount} item)`
      : firstItem.product_name_snapshot
    : `Pesanan ${o.order_code}`;

  const itemSummary =
    items.length > 0
      ? items.map((it) => `${it.product_name_snapshot} (${it.quantity}x)`).join(', ')
      : `${o.items_count || 1} item pesanan`;

  const totalAmount = Number(o.final_total ?? o.estimated_total ?? 0);
  const dpAmount = Number(o.estimated_dp_amount ?? Math.round(totalAmount * 0.5));
  const createdDate = o.created_at
    ? new Date(o.created_at).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '-';

  return {
    id: o.order_code || String(o.id),
    backendId: o.id,
    title,
    itemSummary,
    date: createdDate,
    eventDate: createdDate,
    status: ORDER_STATUS_LABEL[o.order_status] || o.order_status,
    rawStatus: o.order_status,
    paymentStatus: PAYMENT_STATUS_LABEL[o.payment_status] || o.payment_status,
    paymentScheme: o.payment_scheme === 'dp_50' ? 'DP 50%' : 'Pelunasan (Full)',
    total: totalAmount,
    dpPaid: Number(o.paid_amount || 0),
    estimatedDp: dpAmount,
    shippingAddress: o.shipping_address,
    shippingProvince: o.shipping_province,
    recipientName: o.recipient_name,
    recipientPhone: o.recipient_phone,
    waUrl: o.wa_url || null,
    items: items.map((it) => ({
      productId: it.product_id,
      name: it.product_name_snapshot,
      qty: it.quantity,
      price: Number(it.unit_price_snapshot || 0),
      material: it.material_spec,
      size: it.size_spec,
      notes: it.customer_notes,
    })),
    raw: o,
  };
}

export function mapBackendOrderToAdminOrder(o) {
  const totalAmount = Number(o.final_total ?? o.estimated_total ?? 0);
  const progressMap = {
    menunggu_dp: 20,
    dalam_produksi: 55,
    siap_kirim: 85,
    selesai: 100,
    dibatalkan: 0,
  };
  return {
    id: o.order_code || String(o.id),
    backendId: o.id,
    spkNumber: o.order_code,
    customerName:
      o.customer?.name || o.recipient_name || 'Pelanggan',
    origin: o.shipping_city || o.shipping_province || o.customer?.city || '',
    customerContact: o.customer?.phone_wa || o.recipient_phone || '',
    productCategory: 'Pesanan Workshop',
    specifications:
      o.items?.map((i) => `${i.product_name_snapshot} (${i.quantity})`).join(', ') ||
      `${o.items_count || 1} item pesanan`,
    materialDetails: o.items?.[0]?.material_spec || '-',
    sizes: o.items?.[0]?.size_spec || '-',
    finalPrice: totalAmount,
    paidAmount: Number(o.paid_amount || 0),
    eventDate: o.created_at ? o.created_at.split('T')[0] : '',
    status: ORDER_STATUS_LABEL[o.order_status] || o.order_status,
    rawStatus: o.order_status,
    paymentStatus: PAYMENT_STATUS_LABEL[o.payment_status] || o.payment_status,
    rawPaymentStatus: o.payment_status,
    progress: progressMap[o.order_status] ?? 30,
    raw: o,
  };
}
