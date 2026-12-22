export type MensCategory =
  | 'Topwear'
  | 'Outerwear'
  | 'Ethnic & Festive'
  | 'Bottomwear'
  | 'Footwear'
  | 'Accessories';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  brand: string;
  title: string;
  category: MensCategory;
  subCategory: string;
  price: number;
  mrp: number;
  rating: number;
  reviewCount: number;
  badge?: string;
  isNew: boolean;
  isTrending: boolean;
  sizes: string[];
  colors: ProductColor[];
  image: string;
  gallery: string[];
  description: string;
  fabric: string;
  fit: string;
  care: string;
  stock: number;
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  verified: boolean;
  createdAt: string;
}

export interface Coupon {
  code: string;
  description: string;
  type: 'PERCENT' | 'FLAT';
  value: number;
  minOrder: number;
  maxDiscount?: number;
  active: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: 'CUSTOMER' | 'ADMIN';
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  slug: string;
  title: string;
  brand: string;
  image: string;
  size: string;
  color: string;
  qty: number;
  price: number;
  mrp: number;
}

export type OrderStatus =
  | 'CONFIRMED'
  | 'PACKED'
  | 'SHIPPED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    line1: string;
    city: string;
    state: string;
    pincode: string;
  };
  items: OrderItem[];
  subtotal: number;
  totalMrp: number;
  mrpDiscount: number;
  couponCode?: string;
  couponDiscount: number;
  shippingFee: number;
  totalAmount: number;
  paymentMethod: 'UPI' | 'RAZORPAY_TEST' | 'CARD' | 'COD';
  paymentStatus: 'PAID' | 'PENDING_COD';
  status: OrderStatus;
  estimatedDelivery: string;
  createdAt: string;
}
