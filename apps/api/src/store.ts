import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import {
  createSeedUsers,
  SEED_COUPONS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
} from './seedData';
import { Coupon, Order, OrderStatus, Product, Review, User } from './types';

interface LocalDbShape {
  users: User[];
  products: Product[];
  reviews: Review[];
  coupons: Coupon[];
  orders: Order[];
}

export class CommerceStore {
  private pool: Pool | null = null;
  private localDbPath: string;
  private mem: LocalDbShape;
  public mode: 'postgres' | 'local-json' = 'local-json';

  constructor() {
    this.localDbPath = path.resolve(__dirname, '../data/db.json');
    this.mem = {
      users: [],
      products: [],
      reviews: [],
      coupons: [],
      orders: [],
    };
  }

  async init(): Promise<void> {
    if (process.env.DATABASE_URL) {
      try {
        this.pool = new Pool({ connectionString: process.env.DATABASE_URL });
        await this.pool.query('SELECT 1');
        this.mode = 'postgres';
        await this.initPostgresTables();
        await this.seedPostgresIfEmpty();
        console.log('[store] Connected to PostgreSQL');
        return;
      } catch (err) {
        console.warn('[store] PostgreSQL unavailable, falling back to local JSON store:', (err as Error).message);
        this.pool = null;
      }
    }

    this.mode = 'local-json';
    this.loadLocalDb();
    console.log(`[store] Using persistent local JSON store at ${this.localDbPath}`);
  }

  private async initPostgresTables(): Promise<void> {
    if (!this.pool) return;
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS ns_users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        data JSONB NOT NULL
      );
      CREATE TABLE IF NOT EXISTS ns_products (
        id TEXT PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        data JSONB NOT NULL
      );
      CREATE TABLE IF NOT EXISTS ns_reviews (
        id TEXT PRIMARY KEY,
        product_id TEXT NOT NULL,
        data JSONB NOT NULL
      );
      CREATE TABLE IF NOT EXISTS ns_coupons (
        code TEXT PRIMARY KEY,
        data JSONB NOT NULL
      );
      CREATE TABLE IF NOT EXISTS ns_orders (
        id TEXT PRIMARY KEY,
        order_number TEXT UNIQUE NOT NULL,
        data JSONB NOT NULL
      );
    `);
  }

  private async seedPostgresIfEmpty(): Promise<void> {
    if (!this.pool) return;
    const { rows } = await this.pool.query('SELECT COUNT(*)::int AS cnt FROM ns_products');
    if (rows[0].cnt === 0) {
      for (const p of SEED_PRODUCTS) {
        await this.pool.query(
          'INSERT INTO ns_products (id, slug, data) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING',
          [p.id, p.slug, JSON.stringify(p)]
        );
      }
      for (const r of SEED_REVIEWS) {
        await this.pool.query(
          'INSERT INTO ns_reviews (id, product_id, data) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING',
          [r.id, r.productId, JSON.stringify(r)]
        );
      }
      for (const c of SEED_COUPONS) {
        await this.pool.query(
          'INSERT INTO ns_coupons (code, data) VALUES ($1, $2) ON CONFLICT (code) DO NOTHING',
          [c.code, JSON.stringify(c)]
        );
      }
      for (const u of createSeedUsers()) {
        await this.pool.query(
          'INSERT INTO ns_users (id, email, data) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING',
          [u.id, u.email.toLowerCase(), JSON.stringify(u)]
        );
      }
    }
  }

  private loadLocalDb(): void {
    const dir = path.dirname(this.localDbPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (fs.existsSync(this.localDbPath)) {
      const raw = fs.readFileSync(this.localDbPath, 'utf-8');
      this.mem = JSON.parse(raw) as LocalDbShape;
    } else {
      this.mem = {
        users: createSeedUsers(),
        products: [...SEED_PRODUCTS],
        reviews: [...SEED_REVIEWS],
        coupons: [...SEED_COUPONS],
        orders: [],
      };
      this.saveLocalDb();
    }
  }

  private saveLocalDb(): void {
    fs.writeFileSync(this.localDbPath, JSON.stringify(this.mem, null, 2));
  }

  // ---- PRODUCTS ----
  async listProducts(): Promise<Product[]> {
    if (this.pool) {
      const { rows } = await this.pool.query('SELECT data FROM ns_products');
      return rows.map((r) => r.data as Product);
    }
    return [...this.mem.products];
  }

  async getProductByIdOrSlug(key: string): Promise<Product | undefined> {
    if (this.pool) {
      const { rows } = await this.pool.query(
        'SELECT data FROM ns_products WHERE id = $1 OR slug = $1 LIMIT 1',
        [key]
      );
      return rows[0]?.data as Product | undefined;
    }
    return this.mem.products.find((p) => p.id === key || p.slug === key);
  }

  async upsertProduct(product: Product): Promise<Product> {
    if (this.pool) {
      await this.pool.query(
        `INSERT INTO ns_products (id, slug, data) VALUES ($1, $2, $3)
         ON CONFLICT (id) DO UPDATE SET slug = EXCLUDED.slug, data = EXCLUDED.data`,
        [product.id, product.slug, JSON.stringify(product)]
      );
      return product;
    }
    const idx = this.mem.products.findIndex((p) => p.id === product.id);
    if (idx >= 0) this.mem.products[idx] = product;
    else this.mem.products.unshift(product);
    this.saveLocalDb();
    return product;
  }

  async deleteProduct(id: string): Promise<boolean> {
    if (this.pool) {
      const res = await this.pool.query('DELETE FROM ns_products WHERE id = $1', [id]);
      return (res.rowCount ?? 0) > 0;
    }
    const before = this.mem.products.length;
    this.mem.products = this.mem.products.filter((p) => p.id !== id);
    this.saveLocalDb();
    return this.mem.products.length < before;
  }

  // ---- REVIEWS ----
  async listReviews(productId: string): Promise<Review[]> {
    if (this.pool) {
      const { rows } = await this.pool.query(
        'SELECT data FROM ns_reviews WHERE product_id = $1',
        [productId]
      );
      return rows
        .map((r) => r.data as Review)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return this.mem.reviews
      .filter((r) => r.productId === productId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async addReview(review: Review): Promise<Review> {
    if (this.pool) {
      await this.pool.query(
        'INSERT INTO ns_reviews (id, product_id, data) VALUES ($1, $2, $3)',
        [review.id, review.productId, JSON.stringify(review)]
      );
    } else {
      this.mem.reviews.unshift(review);
      this.saveLocalDb();
    }

    const product = await this.getProductByIdOrSlug(review.productId);
    if (product) {
      const total = product.rating * product.reviewCount + review.rating;
      product.reviewCount += 1;
      product.rating = Number((total / product.reviewCount).toFixed(1));
      await this.upsertProduct(product);
    }
    return review;
  }

  // ---- COUPONS ----
  async listCoupons(): Promise<Coupon[]> {
    if (this.pool) {
      const { rows } = await this.pool.query('SELECT data FROM ns_coupons');
      return rows.map((r) => r.data as Coupon);
    }
    return [...this.mem.coupons];
  }

  async getCoupon(code: string): Promise<Coupon | undefined> {
    const normalized = code.trim().toUpperCase();
    if (this.pool) {
      const { rows } = await this.pool.query('SELECT data FROM ns_coupons WHERE code = $1', [normalized]);
      return rows[0]?.data as Coupon | undefined;
    }
    return this.mem.coupons.find((c) => c.code === normalized);
  }

  // ---- USERS ----
  async findUserByEmail(email: string): Promise<User | undefined> {
    const norm = email.trim().toLowerCase();
    if (this.pool) {
      const { rows } = await this.pool.query('SELECT data FROM ns_users WHERE email = $1', [norm]);
      return rows[0]?.data as User | undefined;
    }
    return this.mem.users.find((u) => u.email.toLowerCase() === norm);
  }

  async findUserById(id: string): Promise<User | undefined> {
    if (this.pool) {
      const { rows } = await this.pool.query('SELECT data FROM ns_users WHERE id = $1', [id]);
      return rows[0]?.data as User | undefined;
    }
    return this.mem.users.find((u) => u.id === id);
  }

  async createUser(user: User): Promise<User> {
    if (this.pool) {
      await this.pool.query(
        'INSERT INTO ns_users (id, email, data) VALUES ($1, $2, $3)',
        [user.id, user.email.toLowerCase(), JSON.stringify(user)]
      );
      return user;
    }
    this.mem.users.push(user);
    this.saveLocalDb();
    return user;
  }

  async updateUserPassword(id: string, passwordHash: string): Promise<boolean> {
    const user = await this.findUserById(id);
    if (!user) return false;
    user.passwordHash = passwordHash;
    if (this.pool) {
      await this.pool.query('UPDATE ns_users SET data = $1 WHERE id = $2', [
        JSON.stringify(user),
        id,
      ]);
      return true;
    }
    const idx = this.mem.users.findIndex((u) => u.id === id);
    if (idx < 0) return false;
    this.mem.users[idx] = user;
    this.saveLocalDb();
    return true;
  }

  // ---- ORDERS ----
  async createOrder(order: Order): Promise<Order> {
    if (this.pool) {
      await this.pool.query(
        'INSERT INTO ns_orders (id, order_number, data) VALUES ($1, $2, $3)',
        [order.id, order.orderNumber, JSON.stringify(order)]
      );
    } else {
      this.mem.orders.unshift(order);
      this.saveLocalDb();
    }

    for (const item of order.items) {
      const prod = await this.getProductByIdOrSlug(item.productId);
      if (prod) {
        prod.stock = Math.max(0, prod.stock - item.qty);
        await this.upsertProduct(prod);
      }
    }
    return order;
  }

  async listOrders(emailFilter?: string): Promise<Order[]> {
    let orders: Order[];
    if (this.pool) {
      const { rows } = await this.pool.query('SELECT data FROM ns_orders');
      orders = rows.map((r) => r.data as Order);
    } else {
      orders = [...this.mem.orders];
    }
    if (emailFilter) {
      const norm = emailFilter.trim().toLowerCase();
      orders = orders.filter((o) => o.customerEmail.toLowerCase() === norm);
    }
    return orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getOrderByNumber(orderNumber: string): Promise<Order | undefined> {
    const norm = orderNumber.trim().toUpperCase();
    if (this.pool) {
      const { rows } = await this.pool.query('SELECT data FROM ns_orders WHERE order_number = $1', [norm]);
      return rows[0]?.data as Order | undefined;
    }
    return this.mem.orders.find((o) => o.orderNumber.toUpperCase() === norm);
  }

  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order | undefined> {
    const orders = await this.listOrders();
    const order = orders.find((o) => o.id === id || o.orderNumber === id);
    if (!order) return undefined;
    order.status = status;
    if (this.pool) {
      await this.pool.query('UPDATE ns_orders SET data = $1 WHERE id = $2', [
        JSON.stringify(order),
        order.id,
      ]);
    } else {
      const idx = this.mem.orders.findIndex((o) => o.id === order.id);
      if (idx >= 0) this.mem.orders[idx] = order;
      this.saveLocalDb();
    }
    return order;
  }
}
