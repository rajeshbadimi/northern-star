import bcrypt from 'bcryptjs';
import cors from 'cors';
import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import morgan from 'morgan';
import path from 'path';
import { z } from 'zod';
import { HERO_BANNERS, STUDIO_LOOKBOOKS } from './seedData';
import { CommerceStore } from './store';
import { MensCategory, Order, OrderItem, OrderStatus, Product } from './types';

const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET || 'northern-star-dev-jwt-secret-change-in-prod';
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.resolve(__dirname, '../uploads');
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const app = express();
const store = new CommerceStore();

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(morgan('tiny'));
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

interface JwtPayload {
  userId: string;
  email: string;
  role: 'CUSTOMER' | 'ADMIN';
  name: string;
}

interface AuthedRequest extends Request {
  user?: JwtPayload;
}

function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(header.slice(7), JWT_SECRET) as JwtPayload;
    } catch {
      // ignore invalid optional token
    }
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authorization required' });
    return;
  }
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET) as JwtPayload;
    if (payload.role !== 'ADMIN') {
      res.status(403).json({ error: 'Admin privileges required' });
      return;
    }
    req.user = payload;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function getDiscountPct(p: Product): number {
  if (!p.mrp || p.mrp <= p.price) return 0;
  return Math.round(((p.mrp - p.price) / p.mrp) * 100);
}

// =========================================================================
// HEALTH & METADATA
// =========================================================================
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'northern-star-api',
    brand: 'Northern Star — Men’s Wear',
    storeMode: store.mode,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/meta', async (_req, res) => {
  const products = await store.listProducts();
  const coupons = (await store.listCoupons()).filter((c) => c.active);
  const categories = Array.from(new Set(products.map((p) => p.category)));
  const brands = Array.from(new Set(products.map((p) => p.brand))).sort();
  const sizes = Array.from(new Set(products.flatMap((p) => p.sizes)));

  res.json({
    brand: 'Northern Star',
    tagline: 'Exclusive Men’s Fashion & Lifestyle — Visakhapatnam',
    storeContact: {
      phones: ['+91 88968 88862', '+91 79815 24111'],
      whatsapp: 'https://wa.me/918896888862',
      instagram: 'https://instagram.com/northerntarh',
      instagramHandle: '@northerntarh',
      address: 'TSR Complex, Shop No. 47, Dwaraka Nagar, Visakhapatnam, Andhra Pradesh 530004',
    },
    categories,
    brands,
    sizes,
    heroBanners: HERO_BANNERS,
    studioLookbooks: STUDIO_LOOKBOOKS,
    coupons,
  });
});

// =========================================================================
// AUTHENTICATION
// =========================================================================
const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(8).default('+91 98765 00000'),
  password: z.string().min(6),
});

app.post('/api/auth/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid registration details', details: parsed.error.flatten() });
    return;
  }
  const existing = await store.findUserByEmail(parsed.data.email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  const user = await store.createUser({
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    name: parsed.data.name,
    email: parsed.data.email.toLowerCase(),
    phone: parsed.data.phone,
    passwordHash: bcrypt.hashSync(parsed.data.password, 8),
    role: 'CUSTOMER',
    createdAt: new Date().toISOString(),
  });

  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.status(201).json({
    token,
    user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role },
  });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }
  const user = await store.findUserByEmail(email);
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }
  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role },
  });
});

app.get('/api/auth/me', optionalAuth, async (req: AuthedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  const user = await store.findUserById(req.user.userId);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({
    user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role },
  });
});

// =========================================================================
// PRODUCTS & SEARCH (100% MEN'S WEAR)
// =========================================================================
app.get('/api/products', async (req, res) => {
  const { category, brand, size, minPrice, maxPrice, minDiscount, q, sort, trending } =
    req.query as Record<string, string | undefined>;

  let items = await store.listProducts();

  if (category && category !== 'All') {
    items = items.filter((p) => p.category.toLowerCase() === category.toLowerCase());
  }
  if (brand) {
    const selectedBrands = brand.split(',').map((b) => b.trim().toLowerCase());
    items = items.filter((p) => selectedBrands.includes(p.brand.toLowerCase()));
  }
  if (size) {
    items = items.filter((p) => p.sizes.includes(size));
  }
  if (minPrice) {
    items = items.filter((p) => p.price >= Number(minPrice));
  }
  if (maxPrice) {
    items = items.filter((p) => p.price <= Number(maxPrice));
  }
  if (minDiscount) {
    items = items.filter((p) => getDiscountPct(p) >= Number(minDiscount));
  }
  if (trending === 'true') {
    items = items.filter((p) => p.isTrending);
  }
  if (q && q.trim()) {
    const needle = q.trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.title.toLowerCase().includes(needle) ||
        p.brand.toLowerCase().includes(needle) ||
        p.category.toLowerCase().includes(needle) ||
        p.subCategory.toLowerCase().includes(needle) ||
        p.description.toLowerCase().includes(needle)
    );
  }

  switch (sort) {
    case 'price_asc':
      items.sort((a, b) => a.price - b.price);
      break;
    case 'price_desc':
      items.sort((a, b) => b.price - a.price);
      break;
    case 'discount':
      items.sort((a, b) => getDiscountPct(b) - getDiscountPct(a));
      break;
    case 'rating':
      items.sort((a, b) => b.rating - a.rating);
      break;
    case 'newest':
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    default:
      items.sort((a, b) => Number(b.isTrending) - Number(a.isTrending) || b.rating - a.rating);
  }

  res.json({ total: items.length, products: items });
});

app.get('/api/products/:key', async (req, res) => {
  const product = await store.getProductByIdOrSlug(req.params.key);
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  const all = await store.listProducts();
  const related = all
    .filter((p) => p.id !== product.id && (p.category === product.category || p.brand === product.brand))
    .slice(0, 4);
  const reviews = await store.listReviews(product.id);
  res.json({ product, related, reviews });
});

app.post('/api/products/:id/reviews', async (req, res) => {
  const product = await store.getProductByIdOrSlug(req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  const schema = z.object({
    authorName: z.string().min(2),
    rating: z.number().min(1).max(5),
    title: z.string().min(2),
    comment: z.string().min(4),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid review payload' });
    return;
  }
  const review = await store.addReview({
    id: `rev-${crypto.randomUUID().slice(0, 8)}`,
    productId: product.id,
    ...parsed.data,
    verified: true,
    createdAt: new Date().toISOString(),
  });
  res.status(201).json({ review });
});

// =========================================================================
// PINCODE DELIVERY CHECK & COUPONS
// =========================================================================
app.get('/api/pincode/:code', (req, res) => {
  const code = req.params.code.trim();
  if (!/^\d{6}$/.test(code)) {
    res.status(400).json({ serviceable: false, message: 'Enter a valid 6-digit Indian pincode.' });
    return;
  }
  const metroPrefixes = ['53', '11', '40', '56', '50', '60', '70', '12', '20', '41'];
  const isMetro = metroPrefixes.some((p) => code.startsWith(p));
  const etaDays = isMetro ? 2 : 4;
  const etaDate = new Date(Date.now() + etaDays * 86400000);
  const formatted = etaDate.toLocaleDateString('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  res.json({
    serviceable: true,
    pincode: code,
    expressDelivery: isMetro,
    estimatedDate: formatted,
    codAvailable: true,
    message: `${isMetro ? 'Express' : 'Standard'} delivery by ${formatted} • Pay on Delivery available`,
  });
});

app.post('/api/coupons/validate', async (req, res) => {
  const { code, subtotal } = req.body as { code?: string; subtotal?: number };
  if (!code) {
    res.status(400).json({ valid: false, message: 'Please enter a coupon code.' });
    return;
  }
  const coupon = await store.getCoupon(code);
  if (!coupon || !coupon.active) {
    res.status(404).json({ valid: false, message: 'Invalid coupon. Try STAR20, FIRST500, or NORTHERN10.' });
    return;
  }
  const amount = Number(subtotal || 0);
  if (amount < coupon.minOrder) {
    res.status(400).json({
      valid: false,
      message: `Minimum order of ₹${coupon.minOrder.toLocaleString('en-IN')} required for ${coupon.code}.`,
    });
    return;
  }
  let discount =
    coupon.type === 'PERCENT' ? Math.round((amount * coupon.value) / 100) : coupon.value;
  if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.min(discount, amount);

  res.json({
    valid: true,
    coupon,
    discount,
    message: `Applied ${coupon.code} — You save ₹${discount.toLocaleString('en-IN')}!`,
  });
});

// =========================================================================
// ORDERS & CHECKOUT
// =========================================================================
const orderSchema = z.object({
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  customerPhone: z.string().min(8),
  shippingAddress: z.object({
    line1: z.string().min(4),
    city: z.string().min(2),
    state: z.string().min(2),
    pincode: z.string().regex(/^\d{6}$/),
  }),
  items: z
    .array(
      z.object({
        productId: z.string(),
        size: z.string(),
        color: z.string().default('Standard'),
        qty: z.number().int().min(1).max(10),
      })
    )
    .min(1),
  couponCode: z.string().optional(),
  paymentMethod: z.enum(['UPI', 'RAZORPAY_TEST', 'CARD', 'COD']),
});

app.post('/api/orders', optionalAuth, async (req: AuthedRequest, res) => {
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid checkout details', details: parsed.error.flatten() });
    return;
  }

  const resolvedItems: OrderItem[] = [];
  let subtotal = 0;
  let totalMrp = 0;

  for (const line of parsed.data.items) {
    const product = await store.getProductByIdOrSlug(line.productId);
    if (!product) {
      res.status(400).json({ error: `Product not found: ${line.productId}` });
      return;
    }
    resolvedItems.push({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      brand: product.brand,
      image: product.image,
      size: line.size,
      color: line.color,
      qty: line.qty,
      price: product.price,
      mrp: product.mrp,
    });
    subtotal += product.price * line.qty;
    totalMrp += product.mrp * line.qty;
  }

  let couponDiscount = 0;
  let appliedCoupon: string | undefined;
  if (parsed.data.couponCode) {
    const coupon = await store.getCoupon(parsed.data.couponCode);
    if (coupon && coupon.active && subtotal >= coupon.minOrder) {
      couponDiscount =
        coupon.type === 'PERCENT' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
      if (coupon.maxDiscount) couponDiscount = Math.min(couponDiscount, coupon.maxDiscount);
      couponDiscount = Math.min(couponDiscount, subtotal);
      appliedCoupon = coupon.code;
    }
  }

  const shippingFee = subtotal >= 999 ? 0 : 99;
  const totalAmount = Math.max(0, subtotal - couponDiscount + shippingFee);
  const eta = new Date(Date.now() + 3 * 86400000).toLocaleDateString('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const order: Order = {
    id: `ord-${crypto.randomUUID().slice(0, 8)}`,
    orderNumber: `NS-2026-${Math.floor(1000 + Math.random() * 9000)}`,
    userId: req.user?.userId,
    customerName: parsed.data.customerName,
    customerEmail: parsed.data.customerEmail,
    customerPhone: parsed.data.customerPhone,
    shippingAddress: parsed.data.shippingAddress,
    items: resolvedItems,
    subtotal,
    totalMrp,
    mrpDiscount: totalMrp - subtotal,
    couponCode: appliedCoupon,
    couponDiscount,
    shippingFee,
    totalAmount,
    paymentMethod: parsed.data.paymentMethod,
    paymentStatus: parsed.data.paymentMethod === 'COD' ? 'PENDING_COD' : 'PAID',
    status: 'CONFIRMED',
    estimatedDelivery: eta,
    createdAt: new Date().toISOString(),
  };

  await store.createOrder(order);
  res.status(201).json({ order });
});

app.get('/api/orders', optionalAuth, async (req: AuthedRequest, res) => {
  const emailQuery = req.query.email as string | undefined;
  if (req.user?.role === 'ADMIN') {
    const orders = await store.listOrders();
    res.json({ orders });
    return;
  }
  const email = emailQuery || req.user?.email;
  const orders = await store.listOrders(email);
  res.json({ orders });
});

app.get('/api/orders/:orderNumber', async (req, res) => {
  const order = await store.getOrderByNumber(req.params.orderNumber);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  res.json({ order });
});

// =========================================================================
// ADMIN / SELLER PORTAL APIs
// =========================================================================
app.get('/api/admin/stats', requireAdmin, async (_req, res) => {
  const products = await store.listProducts();
  const orders = await store.listOrders();
  const revenue = orders
    .filter((o) => o.status !== 'CANCELLED')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const lowStock = products.filter((p) => p.stock <= 25);

  res.json({
    totalRevenue: revenue,
    totalOrders: orders.length,
    totalProducts: products.length,
    lowStockCount: lowStock.length,
    recentOrders: orders.slice(0, 10),
    lowStockProducts: lowStock,
  });
});

app.post('/api/admin/products', requireAdmin, async (req, res) => {
  const schema = z.object({
    brand: z.string().min(2),
    title: z.string().min(3),
    category: z.enum([
      'Topwear',
      'Outerwear',
      'Ethnic & Festive',
      'Bottomwear',
      'Footwear',
      'Accessories',
    ]),
    subCategory: z.string().default('Men’s Style'),
    price: z.number().positive(),
    mrp: z.number().positive(),
    sizes: z.array(z.string()).min(1).default(['S', 'M', 'L', 'XL']),
    image: z.string().default('/images/prod-overcoat.jpg'),
    description: z.string().min(5),
    fabric: z.string().default('100% Premium Cotton Blend'),
    fit: z.string().default('Tailored Regular Fit'),
    stock: z.number().int().min(0).default(30),
    badge: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product payload', details: parsed.error.flatten() });
    return;
  }
  const slug =
    parsed.data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Math.floor(100 + Math.random() * 900);

  const product: Product = {
    id: `ns-m-${crypto.randomUUID().slice(0, 6)}`,
    slug,
    sku: `NS-MEN-${Math.floor(1000 + Math.random() * 9000)}`,
    brand: parsed.data.brand.toUpperCase(),
    title: parsed.data.title,
    category: parsed.data.category as MensCategory,
    subCategory: parsed.data.subCategory,
    price: parsed.data.price,
    mrp: Math.max(parsed.data.mrp, parsed.data.price),
    rating: 4.8,
    reviewCount: 1,
    badge: parsed.data.badge || 'NEW DROP',
    isNew: true,
    isTrending: true,
    sizes: parsed.data.sizes,
    colors: [{ name: 'Signature', hex: '#1e293b' }],
    image: parsed.data.image,
    gallery: [parsed.data.image],
    description: parsed.data.description,
    fabric: parsed.data.fabric,
    fit: parsed.data.fit,
    care: 'Refer to garment care label',
    stock: parsed.data.stock,
    createdAt: new Date().toISOString(),
  };

  await store.upsertProduct(product);
  res.status(201).json({ product });
});

app.patch('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const existing = await store.getProductByIdOrSlug(String(req.params.id));
  if (!existing) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  const updates = req.body as Partial<Product>;
  const updated: Product = {
    ...existing,
    ...updates,
    id: existing.id,
    slug: existing.slug,
  };
  await store.upsertProduct(updated);
  res.json({ product: updated });
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const ok = await store.deleteProduct(String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  res.json({ deleted: true });
});

app.patch('/api/admin/orders/:id/status', requireAdmin, async (req, res) => {
  const { status } = req.body as { status?: OrderStatus };
  const valid: OrderStatus[] = [
    'CONFIRMED',
    'PACKED',
    'SHIPPED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
  ];
  if (!status || !valid.includes(status)) {
    res.status(400).json({ error: 'Invalid order status' });
    return;
  }
  const order = await store.updateOrderStatus(String(req.params.id), status);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  res.json({ order });
});

// =========================================================================
// ADMIN PHOTO UPLOAD & PASSWORD SECURITY
// =========================================================================
const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

app.post('/api/admin/upload', requireAdmin, (req, res) => {
  const { dataUrl, filename } = req.body as { dataUrl?: string; filename?: string };
  if (!dataUrl || typeof dataUrl !== 'string') {
    res.status(400).json({ error: 'Missing image dataUrl' });
    return;
  }
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) {
    res.status(400).json({ error: 'Invalid base64 image data URL' });
    return;
  }
  const mime = match[1].toLowerCase();
  const ext = ALLOWED_MIME_EXT[mime];
  if (!ext) {
    res.status(400).json({ error: 'Unsupported image format. Use JPG, PNG, or WEBP.' });
    return;
  }
  const buf = Buffer.from(match[2], 'base64');
  if (buf.length > 6 * 1024 * 1024) {
    res.status(413).json({ error: 'Image exceeds 6MB limit' });
    return;
  }
  const safeBase = String(filename || 'menswear')
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 32);
  const outName = `ns-${safeBase || 'item'}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, outName), buf);
  res.status(201).json({ url: `/uploads/${outName}`, bytes: buf.length });
});

app.post('/api/admin/change-password', requireAdmin, async (req: AuthedRequest, res) => {
  const { currentPassword, newPassword } = req.body as {
    currentPassword?: string;
    newPassword?: string;
  };
  if (!currentPassword || !newPassword || newPassword.length < 8) {
    res.status(400).json({ error: 'New password must be at least 8 characters' });
    return;
  }
  const user = await store.findUserById(req.user!.userId);
  if (!user || !bcrypt.compareSync(currentPassword, user.passwordHash)) {
    res.status(401).json({ error: 'Current password is incorrect' });
    return;
  }
  await store.updateUserPassword(user.id, bcrypt.hashSync(newPassword, 10));
  res.json({ updated: true, message: 'Admin password updated successfully' });
});

// =========================================================================
// RAZORPAY UPI / CARD PAYMENT GATEWAY
// =========================================================================
app.get('/api/payments/config', (_req, res) => {
  const live = Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);
  res.json({
    razorpayEnabled: live,
    razorpayKeyId: live ? RAZORPAY_KEY_ID : null,
    mode: live ? 'live_or_test_keys' : 'simulated_test',
  });
});

app.post('/api/payments/razorpay/order', async (req, res) => {
  const amountInRupees = Number((req.body as { amount?: number }).amount || 0);
  if (!Number.isFinite(amountInRupees) || amountInRupees <= 0) {
    res.status(400).json({ error: 'Invalid payment amount' });
    return;
  }
  const amountPaise = Math.round(amountInRupees * 100);
  const receipt = `ns_rcpt_${Date.now()}`;

  if (RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET) {
    try {
      const auth = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt,
        }),
      });
      const data = (await rzpRes.json()) as { id?: string; error?: { description?: string } };
      if (!rzpRes.ok || !data.id) {
        res.status(502).json({ error: data.error?.description || 'Razorpay order creation failed' });
        return;
      }
      res.json({
        mode: 'razorpay',
        keyId: RAZORPAY_KEY_ID,
        orderId: data.id,
        amount: amountPaise,
        currency: 'INR',
      });
      return;
    } catch (err) {
      res.status(502).json({ error: `Razorpay API unreachable: ${(err as Error).message}` });
      return;
    }
  }

  // Built-in test simulation when RAZORPAY_KEY_ID/SECRET are not set yet
  res.json({
    mode: 'simulated',
    keyId: 'rzp_test_northernstar',
    orderId: `order_ns_sim_${crypto.randomUUID().slice(0, 10)}`,
    amount: amountPaise,
    currency: 'INR',
  });
});

app.post('/api/payments/razorpay/verify', (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body as {
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  };
  if (!razorpay_order_id || !razorpay_payment_id) {
    res.status(400).json({ verified: false, error: 'Missing Razorpay payment fields' });
    return;
  }
  if (!RAZORPAY_KEY_SECRET) {
    res.json({ verified: true, mode: 'simulated' });
    return;
  }
  const expected = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');
  if (expected !== razorpay_signature) {
    res.status(400).json({ verified: false, error: 'Invalid Razorpay signature' });
    return;
  }
  res.json({ verified: true, mode: 'razorpay' });
});

// Boot
store.init().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[northern-star-api] Listening on http://0.0.0.0:${PORT} (${store.mode})`);
  });
});
