const DEFAULT_API_BASE_URL = 'https://marching-pose-be.vercel.app/api/v1';
const RAW_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
const API_BASE_URL =
  import.meta.env.DEV && RAW_API_BASE_URL.startsWith('https://marching-pose-be.vercel.app')
    ? '/api/v1'
    : RAW_API_BASE_URL;

const TOKEN_KEY = 'marchingpose_token';
const USER_KEY = 'marchingpose_user';
const CHAT_SESSION_KEY = 'marchingpose_chat_session_id';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || localStorage.getItem('token') || '';
  } catch {
    return '';
  }
}

export function setToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem('token');
    }
  } catch {
    // ignore storage errors
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY) || localStorage.getItem('harmoni_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user) {
  try {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem('harmoni_user');
    }
  } catch {
    // ignore storage errors
  }
}

export function clearAuthSession() {
  setToken(null);
  setStoredUser(null);
  try {
    localStorage.removeItem('marchingpose_admin_session');
  } catch {
    // ignore
  }
}

export function getChatSessionId() {
  try {
    let id = localStorage.getItem(CHAT_SESSION_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `sess-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(CHAT_SESSION_KEY, id);
    }
    return id;
  } catch {
    return `sess-${Date.now()}`;
  }
}

export class ApiError extends Error {
  constructor(message, { status = 500, code = 'INTERNAL_ERROR', reason = null, errors = [] } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.reason = reason;
    this.errors = errors;
  }
}

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      sp.set(key, String(val));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export async function apiRequest(path, { method = 'GET', body, params, headers = {} } = {}) {
  const url = `${API_BASE_URL}${path}${buildQuery(params)}`;
  const token = getToken();

  const reqHeaders = {
    ...headers,
  };

  if (body !== undefined && !(body instanceof FormData)) {
    reqHeaders['Content-Type'] = 'application/json';
  }
  if (token) {
    reqHeaders.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: reqHeaders,
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });
  } catch (err) {
    throw new ApiError('Tidak dapat terhubung ke server backend. Pastikan server backend berjalan.', {
      status: 0,
      code: 'NETWORK_ERROR',
    });
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : await response.text();

  if (!response.ok) {
    if (response.status === 401) {
      clearAuthSession();
    }
    const defaultStatusMessages = {
      413: 'Ukuran data melebihi batas maksimal server (100 KB untuk payload JSON).',
      422: 'Data atau status pesanan tidak dapat diproses.',
      503: 'Layanan penyimpanan server sedang tidak tersedia. Silakan coba lagi.',
    };
    const errMessage =
      (payload && typeof payload === 'object' && payload.message) ||
      defaultStatusMessages[response.status] ||
      `Permintaan gagal (${response.status})`;
    throw new ApiError(errMessage, {
      status: response.status,
      code: payload?.code || 'API_ERROR',
      reason: payload?.reason || null,
      errors: Array.isArray(payload?.errors) ? payload.errors : [],
    });
  }

  return payload;
}

export const authApi = {
  register: (data) => apiRequest('/auth/register', { method: 'POST', body: data }),
  login: (data) => apiRequest('/auth/login', { method: 'POST', body: data }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  me: () => apiRequest('/auth/me'),
  updateMe: (data) => apiRequest('/auth/me', { method: 'PATCH', body: data }),
  uploadAvatar: (file) => {
    const formData = new FormData();
    formData.append('avatar', file);
    return apiRequest('/auth/me/avatar', { method: 'POST', body: formData });
  },
  updatePassword: (data) => apiRequest('/auth/me/password', { method: 'PATCH', body: data }),
};

export const catalogApi = {
  getCategories: () => apiRequest('/categories'),
  getProducts: (params) => apiRequest('/products', { params }),
  getProduct: (id) => apiRequest(`/products/${id}`),
};

export const storeApi = {
  getHealth: () => apiRequest('/health'),
  getStoreInfo: () => apiRequest('/store-info'),
  getTestimonials: (limit = 6) => apiRequest('/testimonials', { params: { limit } }),
};

export const ordersApi = {
  whatsappPreview: (data) => apiRequest('/whatsapp/preview', { method: 'POST', body: data }),
  createOrder: (data) => apiRequest('/orders', { method: 'POST', body: data }),
  getOrders: (params) => apiRequest('/orders', { params }),
  getSummary: () => apiRequest('/orders/summary'),
  getOrder: (id) => apiRequest(`/orders/${id}`),
  waRedirect: (id) => apiRequest(`/orders/${id}/wa-redirect`, { method: 'POST' }),
  repeatOrder: (id) => apiRequest(`/orders/${id}/repeat`, { method: 'POST' }),
};

export const chatbotApi = {
  askCustomer: (message, sessionId = getChatSessionId()) =>
    apiRequest('/chatbot/customer', {
      method: 'POST',
      body: { message, session_id: sessionId },
    }),
  askOwner: (message, sessionId = getChatSessionId()) =>
    apiRequest('/chatbot/owner', {
      method: 'POST',
      body: { message, session_id: sessionId },
    }),
  getLogs: (params) => apiRequest('/admin/chatbot/logs', { params }),
};

export const adminApi = {
  getDashboard: () => apiRequest('/admin/dashboard'),
  getCustomers: (params) => apiRequest('/admin/customers', { params }),
  createCustomer: (data) => apiRequest('/admin/customers', { method: 'POST', body: data }),
  getCustomer: (id) => apiRequest(`/admin/customers/${id}`),
  updateCustomer: (id, data) => apiRequest(`/admin/customers/${id}`, { method: 'PATCH', body: data }),

  getOrders: (params) => apiRequest('/admin/orders', { params }),
  getOrder: (id) => apiRequest(`/admin/orders/${id}`),
  createOrder: (data) => apiRequest('/admin/orders', { method: 'POST', body: data }),
  updateOrder: (id, data) => apiRequest(`/admin/orders/${id}`, { method: 'PATCH', body: data }),
  updateOrderStatus: (id, data) => apiRequest(`/admin/orders/${id}/status`, { method: 'PATCH', body: data }),
  repeatOrder: (id) => apiRequest(`/admin/orders/${id}/repeat`, { method: 'POST' }),

  createPayment: (orderId, data) =>
    apiRequest(`/admin/orders/${orderId}/payments`, { method: 'POST', body: data }),
  getOrderPayments: (orderId) => apiRequest(`/admin/orders/${orderId}/payments`),
  getPayments: (params) => apiRequest('/admin/payments', { params }),
  deletePayment: (id) => apiRequest(`/admin/payments/${id}`, { method: 'DELETE' }),

  getSalesSummary: (params) => apiRequest('/admin/reports/sales/summary', { params }),
  getSalesTrend: (params) => apiRequest('/admin/reports/sales/trend', { params }),
  getTopProducts: (params) => apiRequest('/admin/reports/sales/top-products', { params }),
  exportOrdersCsv: async (params = {}) => {
    const url = `${API_BASE_URL}/admin/reports/export/orders.csv${buildQuery(params)}`;
    const token = getToken();
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new ApiError('Gagal mengunduh CSV', { status: res.status });
    return res.text();
  },

  createCategory: (data) => apiRequest('/admin/categories', { method: 'POST', body: data }),
  updateCategory: (id, data) => apiRequest(`/admin/categories/${id}`, { method: 'PUT', body: data }),
  deleteCategory: (id) => apiRequest(`/admin/categories/${id}`, { method: 'DELETE' }),

  createProduct: (data) => apiRequest('/admin/products', { method: 'POST', body: data }),
  updateProduct: (id, data) => apiRequest(`/admin/products/${id}`, { method: 'PUT', body: data }),
  uploadProductImage: (id, file) => {
    const formData = new FormData();
    formData.append('image', file);
    return apiRequest(`/admin/products/${id}/image`, { method: 'POST', body: formData });
  },
  deleteProduct: (id) => apiRequest(`/admin/products/${id}`, { method: 'DELETE' }),

  getNotifications: (params) => apiRequest('/admin/notifications', { params }),
  markNotificationRead: (id) =>
    apiRequest(`/admin/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () =>
    apiRequest('/admin/notifications/read-all', { method: 'PATCH' }),

  getTestimonials: (params) => apiRequest('/admin/testimonials', { params }),
  createTestimonial: (data) =>
    apiRequest('/admin/testimonials', { method: 'POST', body: data }),
  updateTestimonial: (id, data) =>
    apiRequest(`/admin/testimonials/${id}`, { method: 'PATCH', body: data }),
  uploadTestimonialImage: (id, file) => {
    const formData = new FormData();
    formData.append('image', file);
    return apiRequest(`/admin/testimonials/${id}/image`, { method: 'POST', body: formData });
  },
  deleteTestimonial: (id) =>
    apiRequest(`/admin/testimonials/${id}`, { method: 'DELETE' }),

  downloadImportTemplate: async (entity) => {
    const url = `${API_BASE_URL}/admin/${entity}/import/template`;
    const token = getToken();
    let res;
    try {
      res = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch {
      throw new ApiError('Tidak dapat terhubung ke server backend. Pastikan server backend berjalan.', {
        status: 0,
        code: 'NETWORK_ERROR',
      });
    }
    if (!res.ok) {
      if (res.status === 401) clearAuthSession();
      const ct = res.headers.get('content-type') || '';
      const errPayload = ct.includes('application/json') ? await res.json().catch(() => null) : null;
      throw new ApiError(
        errPayload?.message || `Gagal mengunduh template CSV (${res.status})`,
        {
          status: res.status,
          code: errPayload?.code || 'API_ERROR',
          errors: Array.isArray(errPayload?.errors) ? errPayload.errors : [],
        }
      );
    }
    const disposition = res.headers.get('content-disposition') || '';
    const match = disposition.match(/filename\*?=(?:UTF-8''|")?([^";\n]+)/i);
    const filename = match ? decodeURIComponent(match[1].replace(/"/g, '').trim()) : `template_import_${entity}.csv`;
    return {
      text: await res.text(),
      filename,
    };
  },

  importEntityData: (entity, file, { mode = 'skip', dry_run = false } = {}) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest(`/admin/${entity}/import`, {
      method: 'POST',
      params: {
        mode,
        dry_run: String(Boolean(dry_run)),
      },
      body: formData,
    });
  },
};
