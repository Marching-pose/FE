import { PRODUCTS, TESTIMONIALS, WORKSHOP_INFO } from '../data/mockData';

const AVATAR_COLORS = [
  'bg-[#193963]',
  'bg-[#0f2744]',
  'bg-[#996515]',
  'bg-[#b91c1c]',
  'bg-[#1d4ed8]',
  'bg-[#047857]',
];

export function mapCategorySlugToTab(slug = '', name = '') {
  const text = `${slug} ${name}`.toLowerCase();
  if (text.includes('aksesori') || text.includes('aksesoris')) {
    return 'aksesori';
  }
  if (
    text.includes('kostum') ||
    text.includes('seragam') ||
    text.includes('busana') ||
    text.includes('mayoret')
  ) {
    return 'kostum';
  }
  return 'alat';
}

export function resolveProductFallbackImage(name = '', tabCategory = 'alat') {
  const q = String(name).toLowerCase();
  if (q.includes('paket') && q.includes('seragam')) return '/products/paket-seragam-drumband.jpeg';
  if (q.includes('paket')) return '/products/paket-alat-drumband.webp';
  if (q.includes('maskot')) return '/products/maskot-drumband.png';
  if (q.includes('stick') && q.includes('bell')) return '/products/stick-marching-bell.jpeg';
  if (q.includes('stick') && q.includes('bass')) return '/products/stick bass drum.jpeg';
  if (q.includes('stick') && q.includes('tenor')) return '/products/stick tenor.jpeg';
  if (q.includes('stick') && q.includes('mayoret')) return '/products/stick mayoret.webp';
  if (q.includes('bendera') || q.includes('guard')) return '/products/bendera colorguard.png';
  if (q.includes('trumpet')) return '/products/Trumpet.png';
  if (q.includes('baut')) return '/products/baut drum.jpeg';
  if (q.includes('ring')) return '/products/ring drum.webp';
  if (q.includes('bass')) return '/products/bass drum.jpeg';
  if (q.includes('bell') || q.includes('lyra')) return '/products/marching bell.webp';
  if (q.includes('cymbal') || q.includes('simbal')) return '/products/Cymbals.png';
  if (q.includes('harness') || q.includes('carrier')) return '/products/harness.jpeg';
  if (q.includes('head')) return '/products/drum head.jpeg';
  if (q.includes('mayoret')) return '/costumes/kostum-mayoret-merahputih.jpg';
  if (q.includes('melodika') || q.includes('pianika')) return '/products/pianika.jpeg';
  if (q.includes('sepatu') || q.includes('boots')) return '/products/sepatu-drumband.jpeg';
  if (q.includes('seragam') || q.includes('kostum')) return '/products/seragam-drumband.png';
  if (q.includes('snare')) return '/products/snappy snare.webp';
  if (q.includes('stik') || q.includes('stick')) return '/products/stick drumband.jpeg';
  if (q.includes('tenor')) return '/products/tenordrum.png';
  if (q.includes('topi') || q.includes('shako')) return '/products/topi-drumband.png';

  if (tabCategory === 'kostum') return '/products/seragam-drumband.png';
  if (tabCategory === 'aksesori') return '/products/harness.jpeg';
  return PRODUCTS.find((p) => p.category === 'alat')?.image || '/products/bass drum.jpeg';
}

export function inferPriceUnit(name = '', categorySlug = '', tabCategory = 'alat') {
  const lowerName = String(name || '').toLowerCase();
  const lowerSlug = String(categorySlug || '').toLowerCase();
  if (lowerName.includes('sepatu')) return 'pasang';
  if (lowerSlug.includes('paket') || lowerName.startsWith('paket alat')) return 'paket';
  if (
    lowerSlug.includes('sparepart') ||
    lowerName.includes('baut') ||
    lowerName.includes('head') ||
    lowerName.includes('ring') ||
    lowerName.includes('snappy') ||
    lowerName.includes('harness') ||
    lowerName.includes('topi') ||
    lowerName.includes('stick mayoret')
  ) {
    return 'pcs';
  }
  if (
    tabCategory === 'kostum' ||
    lowerName.includes('seragam') ||
    lowerName.includes('kostum') ||
    lowerName.includes('maskot') ||
    lowerName.includes('bendera') ||
    lowerName.includes('cymbal') ||
    lowerName.includes('simbal') ||
    lowerName.includes('pianika') ||
    lowerName.includes('trumpet') ||
    lowerName.includes('bass drum') ||
    lowerName.includes('marching bell')
  ) {
    return 'set';
  }
  return 'unit';
}

export function extractColorsFromDescription(description = '') {
  const match = String(description || '').match(
    /(?:pilihan\s+(?:warna|karakter|model)\s*:\s*)([^.\n]+)/i
  );
  if (!match) return [];
  return match[1]
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function mapBackendProduct(p) {
  if (!p) return null;
  const tabCategory = mapCategorySlugToTab(p.category?.slug, p.category?.name);
  const categoryName =
    p.category?.name ||
    (tabCategory === 'kostum'
      ? 'Seragam Drumband'
      : tabCategory === 'aksesori'
        ? 'Aksesoris'
        : 'Alat Musik Drumband');
  const parsedPrice =
    p.base_price !== null && p.base_price !== undefined && p.base_price !== ''
      ? Number(p.base_price)
      : null;
  const priceUnit = inferPriceUnit(p.name, p.category?.slug, tabCategory);
  const colors = extractColorsFromDescription(p.description);

  const specs = [
    p.default_material ? `Material: ${p.default_material}` : null,
    p.default_size_info ? `Ukuran: ${p.default_size_info}` : null,
    p.is_available === false
      ? 'Stok sedang tidak tersedia'
      : 'Tersedia untuk pemesanan toko',
    parsedPrice === null ? 'Harga ditentukan melalui diskusi bersama owner' : null,
  ].filter(Boolean);

  return {
    id: p.id,
    title: p.name,
    category: tabCategory,
    categoryId: p.category?.id ?? p.category_id ?? null,
    categorySlug: p.category?.slug || tabCategory,
    categoryName,
    categoryLabel: categoryName,
    price: Number.isFinite(parsedPrice) ? parsedPrice : null,
    priceUnit,
    colors,
    desc: p.description || 'Produk berkualitas toko Marching Pose Yogyakarta.',
    image: p.image_url || resolveProductFallbackImage(p.name, tabCategory),
    tagPrimary: categoryName,
    tagSecondary: p.default_material || 'Standar Toko',
    specs,
    details: {
      specs,
    },
    default_material: p.default_material || '',
    default_size_info: p.default_size_info || '',
    is_available: p.is_available !== false,
    raw: p,
  };
}

const VARIANT_JENJANG_ORDER = [
  'tk',
  'tk-sd',
  'sd',
  'smp',
  'smp/sma',
  'sma',
  'sma/dewasa',
  'dewasa',
  'jumbo',
];

function extractVariantKey(name = '') {
  const trimmed = String(name || '').trim();
  const dashMatch = trimmed.match(/^(.+?)\s+[-\u2013\u2014]\s+(.+)$/);
  if (dashMatch) {
    return { baseName: dashMatch[1].trim(), suffix: dashMatch[2].trim() };
  }
  const patterns = [
    /^(.+?)\s+(\d+(?:[.,]\d+)?\s*(?:inch|in|"))$/i,
    /^(.+?)\s+(ukuran\s+\d+(?:\s*-\s*\d+)?)$/i,
    /^(.+?)\s+(M\d+(?:\s+\d+\s*cm)?)$/i,
    /^(.+?)\s+((?:TK-SD|SMP\/SMA|SMA\/Dewasa|TK|SD|SMP|SMA|Dewasa|Jumbo)(?:\s*\([^)]+\))?)$/i,
    /^(.+?)\s+(Kayu|Alumunium|Aluminium|Fiber|Plastik|Logam|Stainless)$/i,
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m) return { baseName: m[1].trim(), suffix: m[2].trim() };
  }
  return { baseName: trimmed, suffix: '' };
}

function variantSortKey(v) {
  const lbl = String(v.label || '').trim().toLowerCase();
  const jMatch = lbl.match(
    /^(tk-sd|smp\/sma|sma\/dewasa|tk|sd|smp|sma|dewasa|jumbo)\b/
  );
  if (jMatch) {
    return [0, VARIANT_JENJANG_ORDER.indexOf(jMatch[1]), v.price ?? Infinity];
  }
  const nMatch = lbl.match(/(\d+(?:[.,]\d+)?)/);
  if (nMatch && !lbl.startsWith('m')) {
    return [1, parseFloat(nMatch[1].replace(',', '.')), v.price ?? Infinity];
  }
  return [2, v.price ?? Infinity, lbl];
}

function compareSortKeys(a, b) {
  const ka = variantSortKey(a);
  const kb = variantSortKey(b);
  for (let i = 0; i < 3; i += 1) {
    if (ka[i] < kb[i]) return -1;
    if (ka[i] > kb[i]) return 1;
  }
  return 0;
}

export function groupBackendProducts(mappedProducts = []) {
  const list = Array.isArray(mappedProducts) ? mappedProducts.filter(Boolean) : [];
  const buckets = new Map();

  list.forEach((p) => {
    const { baseName, suffix } = extractVariantKey(p.title);
    const key = `${p.categorySlug || p.category}::${baseName.toLowerCase()}`;
    if (!buckets.has(key)) {
      buckets.set(key, { baseName, items: [] });
    }
    buckets.get(key).items.push({ p, suffix });
  });

  const grouped = [];
  buckets.forEach(({ baseName, items }) => {
    if (items.length === 1) {
      const p = items[0].p;
      const singleVariant = {
        productId: p.id,
        rawTitle: p.title,
        label: p.default_size_info || 'Standar',
        price: p.price,
        desc: p.desc,
        default_material: p.default_material,
        default_size_info: p.default_size_info,
        image: p.image,
        specs: p.details?.specs || p.specs || [],
        is_available: p.is_available !== false,
      };
      grouped.push({
        ...p,
        isGrouped: false,
        variants: [singleVariant],
      });
      return;
    }

    const sizeInfos = items.map((x) => String(x.p.default_size_info || '').trim());
    const distinctNonGeneric =
      new Set(sizeInfos.filter((s) => s && s.toLowerCase() !== 'standar')).size === items.length;

    const variants = items
      .map(({ p, suffix }) => ({
        productId: p.id,
        rawTitle: p.title,
        label: distinctNonGeneric
          ? String(p.default_size_info).trim()
          : suffix || p.default_size_info || p.title,
        price: p.price,
        desc: p.desc,
        default_material: p.default_material,
        default_size_info: p.default_size_info,
        image: p.image,
        specs: p.details?.specs || p.specs || [],
        is_available: p.is_available !== false,
        _source: p,
      }))
      .sort(compareSortKeys);

    const primaryVariant = variants.find((v) => v.is_available) || variants[0];
    const primary = primaryVariant._source;

    const finitePrices = variants
      .map((v) => v.price)
      .filter((val) => val !== null && val !== undefined && Number.isFinite(val));
    const minPrice = finitePrices.length > 0 ? Math.min(...finitePrices) : null;
    const maxPrice = finitePrices.length > 0 ? Math.max(...finitePrices) : null;

    const rawImageProduct = items.find((x) => Boolean(x.p.raw?.image_url))?.p;
    const groupImage = rawImageProduct ? rawImageProduct.image : primary.image;

    const distinctLabels = Array.from(new Set(variants.map((v) => v.label).filter(Boolean)));
    const sizeSummary =
      distinctLabels.length > 0 && distinctLabels.length <= 6
        ? distinctLabels.join(', ')
        : primary.default_size_info;

    const colorsSet = new Set();
    items.forEach(({ p }) => {
      (Array.isArray(p.colors) ? p.colors : []).forEach((c) => colorsSet.add(c));
    });
    const colors = Array.from(colorsSet);

    const isAvailable = items.some((x) => x.p.is_available !== false);

    const specs = [
      primary.default_material ? `Material: ${primary.default_material}` : null,
      sizeSummary ? `Ukuran: ${sizeSummary}` : null,
      colors.length > 0 ? `Pilihan warna/karakter: ${colors.join(', ')}` : null,
      !isAvailable ? 'Stok sedang tidak tersedia' : 'Tersedia untuk pemesanan toko',
      minPrice === null ? 'Harga ditentukan melalui diskusi bersama owner' : null,
    ].filter(Boolean);

    const cleanVariants = variants.map(({ _source, ...rest }) => rest);

    grouped.push({
      ...primary,
      id: primaryVariant.productId,
      isGrouped: true,
      title: baseName,
      price: minPrice,
      maxPrice,
      image: groupImage,
      default_size_info: sizeSummary,
      colors,
      is_available: isAvailable,
      variants: cleanVariants,
      specs,
      details: {
        specs,
      },
    });
  });

  return grouped;
}

function getInitials(name = 'MP') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function resolveTestimonialAvatarImage(authorName = '', fallbackAvatar = '') {
  const lower = String(authorName || '').toLowerCase();
  if (lower.includes('sri wahyuni')) return '/testimonials/ibu-sri-wahyuni.jpg';
  if (lower.includes('prasetyo')) return '/testimonials/drs-prasetyo-wibowo.jpg';
  if (lower.includes('dian')) return '/testimonials/bunda-dian.jpg';
  if (lower.includes('ratna sari')) return '/testimonials/ibu-ratna-sari.jpg';
  if (lower.includes('ahmad fauzi')) return '/testimonials/bpk-ahmad-fauzi.jpg';
  if (lower.includes('nurul hidayah')) return '/testimonials/ibu-nurul-hidayah.jpg';
  return fallbackAvatar || '';
}

export function mapBackendTestimonial(t, idx = 0) {
  const authorNameRaw = t.author_name || '';
  const matchedByName = TESTIMONIALS.find(
    (item) =>
      authorNameRaw &&
      item.name.toLowerCase() === authorNameRaw.toLowerCase()
  );
  const fallback = matchedByName || TESTIMONIALS[idx % TESTIMONIALS.length];
  const authorName = authorNameRaw || fallback?.name || 'Pelanggan Marching Pose';
  const institutionName = t.institution_name || fallback?.school || 'Sekolah / Instansi';
  return {
    id: t.id ?? `testi-${idx}`,
    name: authorName,
    role: t.author_role || t.institution_name || fallback?.role || 'Instansi / Sekolah',
    school: institutionName,
    avatarText: getInitials(authorName),
    avatarImage: t.avatar_url || resolveTestimonialAvatarImage(authorName, matchedByName?.avatarImage),
    avatarBg: fallback?.avatarBg || AVATAR_COLORS[idx % AVATAR_COLORS.length],
    quote: t.content || fallback?.quote || '',
    rating: Number(t.rating || 5),
    image: t.image_url || fallback?.image || '/testimonials/testi-aba-karanganyar.jpg',
    tag: t.institution_name ? 'Sekolah & Instansi' : fallback?.tag || 'Pelanggan Terverifikasi',
    imageCaption: t.institution_name || fallback?.imageCaption || 'Dokumentasi Marching Pose',
    eventDate: t.event_date || fallback?.eventDate || '',
    created_at: t.created_at,
  };
}

function isPlaceholderTodo(val) {
  return !val || String(val).trim().startsWith('[TODO');
}

function formatWaPhoneDisplay(wa = '') {
  const digits = String(wa).replace(/[^0-9]/g, '');
  if (!digits) return WORKSHOP_INFO.phone;
  if (digits.startsWith('62')) {
    return `+62 ${digits.slice(2, 5)}-${digits.slice(5, 9)}-${digits.slice(9)}`;
  }
  return digits;
}

const LEGACY_WHATSAPP_NUMBER = '6285117120061';
const LEGACY_STORE_EMAIL = 'info@marchingpose.com';

function isLegacyWhatsappNumber(val) {
  const digits = String(val || '').replace(/[^0-9]/g, '');
  return digits === LEGACY_WHATSAPP_NUMBER;
}

function isLegacyStoreEmail(val) {
  return String(val || '').trim().toLowerCase() === LEGACY_STORE_EMAIL;
}

export function normalizeStoreWaUrl(url, targetNumber = WORKSHOP_INFO.whatsappNumber) {
  if (!url || typeof url !== 'string') return url || null;
  let normalized = url.replace(
    /(https?:\/\/wa\.me\/)\d+/i,
    `$1${targetNumber}`
  );
  normalized = normalized.replace(
    /([?&]phone=)\d+/i,
    `$1${targetNumber}`
  );
  if (normalized.includes(LEGACY_WHATSAPP_NUMBER)) {
    normalized = normalized.replaceAll(LEGACY_WHATSAPP_NUMBER, targetNumber);
  }
  return normalized;
}

function isLegacyStoreLocation(raw) {
  const addr = String(raw?.address || '');
  const maps = String(raw?.maps_url || '');
  return (
    /ringroad selatan/i.test(addr) ||
    addr.includes('55188') ||
    maps.includes('M7oR3MT5PMLJx563A')
  );
}

export function mapBackendStoreInfo(raw) {
  if (!raw || typeof raw !== 'object') return WORKSHOP_INFO;
  const whatsappNumber =
    !raw.whatsapp_number || isLegacyWhatsappNumber(raw.whatsapp_number)
      ? WORKSHOP_INFO.whatsappNumber
      : raw.whatsapp_number;
  const useLocalLocation = isLegacyStoreLocation(raw);
  const mapsUrl =
    useLocalLocation || isPlaceholderTodo(raw.maps_url)
      ? WORKSHOP_INFO.mapsEmbedUrl
      : raw.maps_url;
  const latitude =
    !useLocalLocation &&
    raw.latitude !== null &&
    raw.latitude !== undefined &&
    Number.isFinite(Number(raw.latitude))
      ? Number(raw.latitude)
      : WORKSHOP_INFO.lat;
  const longitude =
    !useLocalLocation &&
    raw.longitude !== null &&
    raw.longitude !== undefined &&
    Number.isFinite(Number(raw.longitude))
      ? Number(raw.longitude)
      : WORKSHOP_INFO.lng;

  return {
    ...WORKSHOP_INFO,
    name: isPlaceholderTodo(raw.name) ? WORKSHOP_INFO.name : raw.name,
    tagline: isPlaceholderTodo(raw.tagline) ? WORKSHOP_INFO.tagline : raw.tagline,
    description: isPlaceholderTodo(raw.description) ? WORKSHOP_INFO.description : raw.description,
    address:
      useLocalLocation || isPlaceholderTodo(raw.address) ? WORKSHOP_INFO.address : raw.address,
    hours: isPlaceholderTodo(raw.operating_hours) ? WORKSHOP_INFO.hours : raw.operating_hours,
    email:
      isPlaceholderTodo(raw.email) || isLegacyStoreEmail(raw.email)
        ? WORKSHOP_INFO.email
        : raw.email,
    mapsUrl,
    mapsEmbedUrl: mapsUrl,
    latitude,
    longitude,
    lat: latitude,
    lng: longitude,
    whatsappNumber,
    phone: formatWaPhoneDisplay(whatsappNumber),
    paymentInfo: isPlaceholderTodo(raw.payment_info) ? WORKSHOP_INFO.paymentInfo : raw.payment_info,
    orderFlow: Array.isArray(raw.order_flow) && raw.order_flow.length > 0 ? raw.order_flow : WORKSHOP_INFO.orderFlow,
  };
}

export const ORDER_STATUS_LABEL = {
  menunggu_dp: 'Menunggu DP',
  dalam_produksi: 'Dalam Produksi',
  siap_kirim: 'Siap Kirim',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan',
};

export const PAYMENT_STATUS_LABEL = {
  unpaid: 'Belum Bayar',
  dp_paid: 'DP Dibayar',
  paid: 'Lunas',
};

const STATUS_TYPE_MAP = {
  menunggu_dp: 'pending',
  dalam_produksi: 'progress',
  siap_kirim: 'progress',
  selesai: 'complete',
  dibatalkan: 'cancelled',
};

export function mapBackendOrderToCustomerOrder(o) {
  const items = Array.isArray(o.items) ? o.items : [];
  const firstItem = items[0];
  const extraCount = Math.max(0, items.length - 1);
  const title = firstItem
    ? extraCount > 0
      ? `${firstItem.product_name_snapshot} (+${extraCount} item)`
      : firstItem.product_name_snapshot
    : `Pesanan ${o.order_code || o.id}`;

  const itemSummary =
    items.length > 0
      ? items.map((it) => `${it.product_name_snapshot} (${it.quantity}x)`).join(', ')
      : `${o.items_count || 1} item pesanan`;

  const estimatedTotal =
    o.estimated_total !== null && o.estimated_total !== undefined ? Number(o.estimated_total) : null;
  const finalTotal =
    o.final_total !== null && o.final_total !== undefined ? Number(o.final_total) : null;
  const effectiveTotal = finalTotal ?? estimatedTotal ?? 0;
  const dpAmount = Number(
    o.estimated_dp_amount ?? (effectiveTotal > 0 ? Math.round(effectiveTotal * 0.5) : 0)
  );
  const createdDate = o.created_at
    ? new Date(o.created_at).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '-';

  const paymentSchemeRaw = o.payment_scheme || 'dp_50';
  const paymentScheme = paymentSchemeRaw === 'dp_50' ? 'DP 50%' : 'Pelunasan (Full)';

  return {
    id: o.order_code || String(o.id),
    backendId: o.id,
    orderCode: o.order_code || String(o.id),
    orderStatus: o.order_status || 'menunggu_dp',
    status: ORDER_STATUS_LABEL[o.order_status] || o.order_status || 'Menunggu DP',
    statusType: STATUS_TYPE_MAP[o.order_status] || 'pending',
    paymentStatusRaw: o.payment_status || 'unpaid',
    paymentStatus: PAYMENT_STATUS_LABEL[o.payment_status] || o.payment_status || 'Belum Bayar',
    paymentSchemeRaw,
    paymentScheme,
    title,
    itemSummary,
    description: `${itemSummary} · Skema: ${paymentScheme}`,
    date: createdDate,
    createdAt: o.created_at || '',
    estimatedTotal,
    finalTotal,
    total: effectiveTotal,
    dpAmount,
    estimatedDp: dpAmount,
    paidAmount: Number(o.paid_amount || 0),
    itemsCount: Number(o.items_count ?? (items.reduce((sum, it) => sum + Number(it.quantity || 0), 0) || 1)),
    shippingAddress: o.shipping_address || '',
    shippingProvince: o.shipping_province || '',
    recipientName: o.recipient_name || '',
    recipientPhone: o.recipient_phone || '',
    adminNotes: o.admin_notes || '',
    waUrl: normalizeStoreWaUrl(o.wa_url) || null,
    waMessage: o.wa_message || null,
    canRepeat: o.order_status !== 'dibatalkan',
    image: firstItem
      ? resolveProductFallbackImage(firstItem.product_name_snapshot)
      : '/costumes/seragam-pasukan-drumband.jpg',
    items: items.map((it) => {
      const rawSubtotal = it.subtotal_snapshot ?? it.subtotal;
      return {
        id: it.id,
        productId: it.product_id,
        name: it.product_name_snapshot,
        qty: Number(it.quantity || 1),
        price:
          it.unit_price_snapshot !== null && it.unit_price_snapshot !== undefined
            ? Number(it.unit_price_snapshot)
            : null,
        subtotal:
          rawSubtotal !== null && rawSubtotal !== undefined ? Number(rawSubtotal) : null,
        material: it.material_spec || '',
        size: it.size_spec || '',
        notes: it.customer_notes || '',
      };
    }),
    statusLogs: Array.isArray(o.status_logs) ? o.status_logs : [],
    raw: o,
  };
}

export function mapBackendOrderToAdminOrder(o) {
  const estimatedTotal =
    o.estimated_total !== null && o.estimated_total !== undefined ? Number(o.estimated_total) : 0;
  const finalTotal =
    o.final_total !== null && o.final_total !== undefined ? Number(o.final_total) : null;
  const effectiveTotal = finalTotal ?? estimatedTotal;
  const progressMap = {
    menunggu_dp: 20,
    dalam_produksi: 55,
    siap_kirim: 85,
    selesai: 100,
    dibatalkan: 0,
  };

  const items = Array.isArray(o.items) ? o.items : [];
  const specsList = items
    .map((i) => `${i.product_name_snapshot} (${i.quantity}x)`)
    .join(', ');
  const materialList = items
    .map((i) => i.material_spec)
    .filter(Boolean)
    .join(', ');
  const sizeList = items
    .map((i) => i.size_spec)
    .filter(Boolean)
    .join(', ');

  return {
    id: o.order_code || String(o.id),
    backendId: o.id,
    orderCode: o.order_code || String(o.id),
    customerId: o.customer_id ?? o.customer?.id ?? null,
    customerName: o.customer?.name || o.recipient_name || 'Pelanggan',
    institutionName: o.customer?.institution_name || '',
    customerEmail: o.customer?.email || '',
    customerContact: o.customer?.phone_wa || o.recipient_phone || '',
    shippingAddress: o.shipping_address || '',
    shippingProvince: o.shipping_province || '',
    paymentSchemeRaw: o.payment_scheme || 'dp_50',
    paymentScheme: o.payment_scheme === 'dp_50' ? 'DP 50%' : 'Pelunasan (Full)',
    specifications: specsList || `${o.items_count || 1} item pesanan`,
    materialDetails: materialList || '-',
    sizes: sizeList || '-',
    itemsCount: Number(o.items_count || items.length || 1),
    estimatedTotal,
    finalTotal,
    finalPrice: effectiveTotal,
    paidAmount: Number(o.paid_amount || 0),
    createdAt: o.created_at || '',
    eventDate: o.created_at ? o.created_at.split('T')[0] : '',
    status: ORDER_STATUS_LABEL[o.order_status] || o.order_status || 'Menunggu DP',
    rawStatus: o.order_status || 'menunggu_dp',
    paymentStatus: PAYMENT_STATUS_LABEL[o.payment_status] || o.payment_status || 'Belum Bayar',
    rawPaymentStatus: o.payment_status || 'unpaid',
    adminNotes: o.admin_notes || '',
    progress: progressMap[o.order_status] ?? 20,
    items,
    statusLogs: Array.isArray(o.status_logs) ? o.status_logs : [],
    raw: o,
  };
}

export function mapBackendCustomerToAdminCustomer(c) {
  return {
    id: c.id,
    name: c.name || 'Pelanggan',
    email: c.email || '-',
    phone_wa: c.phone_wa || '-',
    institution_name: c.institution_name || '-',
    address: c.address || '-',
    province: c.province || '',
    avatar_url: c.avatar_url || null,
    is_active: c.is_active !== false,
    orders_count: Number(c.orders_count ?? c.total_orders ?? 0),
    total_spent: Number(c.total_spent ?? c.total_omzet ?? 0),
    created_at: c.created_at || '',
    raw: c,
  };
}

export function mapBackendPaymentToTransaction(p) {
  const typeLabelMap = {
    dp: 'DP 50%',
    pelunasan: 'Pelunasan',
    tambahan: 'Tambahan',
  };
  const methodLabelMap = {
    transfer: 'Transfer Bank',
    tunai: 'Tunai',
    qris: 'QRIS',
    lainnya: 'Lainnya',
  };
  return {
    id: p.id,
    code: `PAY-${p.id}`,
    orderId: p.order_id,
    orderCode: p.order_code || p.order?.order_code || (p.order_id ? `ORD-${p.order_id}` : '-'),
    date: p.paid_at
      ? String(p.paid_at).split('T')[0]
      : p.created_at
        ? String(p.created_at).split('T')[0]
        : '-',
    customerName:
      p.customer_name || p.order?.customer?.name || p.order?.recipient_name || 'Pelanggan',
    institutionName: p.institution_name || p.order?.customer?.institution_name || '',
    paymentType: p.payment_type || 'dp',
    paymentTypeLabel: typeLabelMap[p.payment_type] || p.payment_type || 'Pembayaran',
    method: methodLabelMap[p.method] || p.method || 'Transfer',
    amount: Number(p.amount || 0),
    note: p.note || '',
    raw: p,
  };
}
