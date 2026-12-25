import { Order, OrderStatus, Product, Review, StoreMeta, User } from './types';

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('ns_token');
    if (token && !headers.Authorization) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `Request failed (${res.status})`);
  }
  return data as T;
}

export function formatINR(amount: number): string {
  return '₹' + Math.round(amount).toLocaleString('en-IN');
}

export function getDiscountPct(price: number, mrp: number): number {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export const api = {
  getMeta: () => apiFetch<StoreMeta>('/api/meta'),
  getProducts: (params: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== 'All') qs.set(k, String(v));
    });
    const query = qs.toString();
    return apiFetch<{ total: number; products: Product[] }>(
      `/api/products${query ? `?${query}` : ''}`
    );
  },
  getProduct: (slugOrId: string) =>
    apiFetch<{ product: Product; related: Product[]; reviews: Review[] }>(
      `/api/products/${encodeURIComponent(slugOrId)}`
    ),
  postReview: (
    productId: string,
    payload: { authorName: string; rating: number; title: string; comment: string }
  ) =>
    apiFetch<{ review: Review }>(`/api/products/${productId}/reviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  checkPincode: (code: string) =>
    apiFetch<{
      serviceable: boolean;
      estimatedDate?: string;
      expressDelivery?: boolean;
      codAvailable?: boolean;
      message: string;
    }>(`/api/pincode/${encodeURIComponent(code)}`),
  validateCoupon: (code: string, subtotal: number) =>
    apiFetch<{ valid: boolean; discount: number; message: string; coupon: { code: string } }>(
      '/api/coupons/validate',
      {
        method: 'POST',
        body: JSON.stringify({ code, subtotal }),
      }
    ),
  login: (email: string, password: string) =>
    apiFetch<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (payload: { name: string; email: string; phone: string; password: string }) =>
    apiFetch<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => apiFetch<{ user: User }>('/api/auth/me'),
  createOrder: (payload: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: { line1: string; city: string; state: string; pincode: string };
    items: Array<{ productId: string; size: string; color: string; qty: number }>;
    couponCode?: string;
    paymentMethod: 'UPI' | 'RAZORPAY_TEST' | 'CARD' | 'COD';
  }) =>
    apiFetch<{ order: Order }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listOrders: (email?: string) =>
    apiFetch<{ orders: Order[] }>(
      `/api/orders${email ? `?email=${encodeURIComponent(email)}` : ''}`
    ),
  trackOrder: (orderNumber: string) =>
    apiFetch<{ order: Order }>(`/api/orders/${encodeURIComponent(orderNumber)}`),
  adminStats: () =>
    apiFetch<{
      totalRevenue: number;
      totalOrders: number;
      totalProducts: number;
      lowStockCount: number;
      recentOrders: Order[];
      lowStockProducts: Product[];
    }>('/api/admin/stats'),
  adminCreateProduct: (payload: Record<string, unknown>) =>
    apiFetch<{ product: Product }>('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminUpdateProduct: (id: string, payload: Partial<Product>) =>
    apiFetch<{ product: Product }>(`/api/admin/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  adminDeleteProduct: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/api/admin/products/${id}`, {
      method: 'DELETE',
    }),
  adminUpdateOrderStatus: (id: string, status: OrderStatus) =>
    apiFetch<{ order: Order }>(`/api/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  adminUploadImage: (filename: string, dataUrl: string) =>
    apiFetch<{ url: string; bytes: number }>('/api/admin/upload', {
      method: 'POST',
      body: JSON.stringify({ filename, dataUrl }),
    }),
  adminChangePassword: (currentPassword: string, newPassword: string) =>
    apiFetch<{ updated: boolean; message: string }>('/api/admin/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  getPaymentConfig: () =>
    apiFetch<{ razorpayEnabled: boolean; razorpayKeyId: string | null; mode: string }>(
      '/api/payments/config'
    ),
  createRazorpayOrder: (amount: number) =>
    apiFetch<{ mode: string; keyId: string; orderId: string; amount: number; currency: string }>(
      '/api/payments/razorpay/order',
      {
        method: 'POST',
        body: JSON.stringify({ amount }),
      }
    ),
  verifyRazorpayPayment: (payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) =>
    apiFetch<{ verified: boolean }>('/api/payments/razorpay/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
