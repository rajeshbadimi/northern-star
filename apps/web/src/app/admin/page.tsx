'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Package, Plus, ShieldCheck, Trash2, TrendingUp } from 'lucide-react';
import { api, formatINR } from '@/lib/api';
import { MensCategory, Order, OrderStatus, Product } from '@/lib/types';
import { useStore } from '@/context/StoreContext';

const IMAGE_PRESETS = [
  { label: 'Navy Wool Overcoat', value: '/images/prod-overcoat.jpg' },
  { label: 'Espresso Suede Bomber', value: '/images/prod-suede-bomber.jpg' },
  { label: 'Indigo Nehru Jacket', value: '/images/prod-nehru-jacket.jpg' },
  { label: 'Slate Linen Overshirt', value: '/images/prod-linen-shirt.jpg' },
  { label: 'Teal Knit Sneakers', value: '/images/prod-sneakers-teal.jpg' },
  { label: 'Burnished Chelsea Boots', value: '/images/prod-chelsea-boots.jpg' },
  { label: 'Cognac Leather Messenger', value: '/images/prod-messenger-bag.jpg' },
  { label: 'Gunmetal Chronograph', value: '/images/prod-chrono-watch.jpg' },
];

export default function AdminPage() {
  const { user, setAuthSession, showToast } = useStore();
  const [stats, setStats] = useState<{
    totalRevenue: number;
    totalOrders: number;
    totalProducts: number;
    lowStockCount: number;
  } | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  // Add Product Form
  const [brand, setBrand] = useState('NORTHERN STUDIO');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MensCategory>('Outerwear');
  const [price, setPrice] = useState('2999');
  const [mrp, setMrp] = useState('5999');
  const [stock, setStock] = useState('35');
  const [image, setImage] = useState('/images/prod-overcoat.jpg');
  const [description, setDescription] = useState('');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [s, p, o] = await Promise.all([api.adminStats(), api.getProducts(), api.listOrders()]);
      setStats(s);
      setProducts(p.products);
      setOrders(o.orders);
    } catch {
      // requires admin auth
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      loadAdminData();
    }
  }, [user, loadAdminData]);

  const demoAdminLogin = async () => {
    try {
      const res = await api.login('admin@northernstar.in', 'Admin@123');
      setAuthSession(res.token, res.user);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.adminCreateProduct({
        brand,
        title,
        category,
        price: Number(price),
        mrp: Number(mrp),
        stock: Number(stock),
        image,
        description,
      });
      setTitle('');
      setDescription('');
      showToast('New Men’s Wear product published!');
      loadAdminData();
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await api.adminDeleteProduct(id);
      showToast('Product removed from catalog');
      loadAdminData();
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await api.adminUpdateOrderStatus(orderId, status);
      showToast(`Order updated to ${status}`);
      loadAdminData();
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="ns-container" style={{ padding: '72px 20px', maxWidth: 520, textAlign: 'center' }}>
        <div style={{ background: '#fff', border: '1px solid var(--ns-border)', borderRadius: 16, padding: 36, boxShadow: 'var(--ns-shadow-sm)' }}>
          <ShieldCheck size={42} color="var(--ns-accent)" style={{ margin: '0 auto 12px' }} />
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 28, margin: '0 0 10px' }}>
            Northern Star Seller &amp; Admin Portal
          </h1>
          <p style={{ fontSize: 13, color: 'var(--ns-ink-muted)', lineHeight: 1.6, marginBottom: 22 }}>
            Sign in with your Northern Star Admin account to add Men’s Wear inventory, manage pricing, and fulfill orders.
          </p>
          <button type="button" className="ns-btn ns-btn-dark" onClick={demoAdminLogin}>
            Sign In as Demo Admin (admin@northernstar.in)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ns-container" style={{ paddingTop: 32, paddingBottom: 56 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.16em', color: 'var(--ns-accent)', textTransform: 'uppercase' }}>
            Northern Star Commerce Console
          </div>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 32, margin: '4px 0 0' }}>
            Men’s Wear Inventory &amp; Orders
          </h1>
        </div>
        <button type="button" className="ns-btn ns-btn-outline ns-btn-sm" onClick={loadAdminData}>
          {loading ? 'Refreshing...' : 'Refresh Live Data'}
        </button>
      </div>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 28 }}>
        {[
          { label: 'Gross Revenue', value: formatINR(stats?.totalRevenue || 0), icon: TrendingUp },
          { label: 'Total Orders', value: String(stats?.totalOrders || 0), icon: Package },
          { label: 'Active Men’s SKUs', value: String(stats?.totalProducts || products.length), icon: ShieldCheck },
          { label: 'Low Stock Alerts', value: String(stats?.lowStockCount || 0), icon: Plus },
        ].map((kpi) => (
          <div key={kpi.label} style={{ background: '#fff', border: '1px solid var(--ns-border)', borderRadius: 12, padding: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--ns-ink-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              {kpi.label}
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, marginTop: 8 }}>{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Add Product + Order Fulfillment */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 24, marginBottom: 32 }}>
        <form onSubmit={handleAddProduct} style={{ background: '#fff', border: '1px solid var(--ns-border)', borderRadius: 14, padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            + Add New Men’s Product
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label className="ns-label">Brand</label>
              <input className="ns-input" required value={brand} onChange={(e) => setBrand(e.target.value)} />
            </div>
            <div>
              <label className="ns-label">Category</label>
              <select className="ns-input" value={category} onChange={(e) => setCategory(e.target.value as MensCategory)}>
                {['Outerwear', 'Topwear', 'Ethnic & Festive', 'Bottomwear', 'Footwear', 'Accessories'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="ns-label">Product Title</label>
            <input className="ns-input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Merino Wool Crewneck Sweater" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <div>
              <label className="ns-label">Sale Price (₹)</label>
              <input className="ns-input" type="number" required value={price} onChange={(e) => setPrice(e.target.value)} />
            </div>
            <div>
              <label className="ns-label">MRP (₹)</label>
              <input className="ns-input" type="number" required value={mrp} onChange={(e) => setMrp(e.target.value)} />
            </div>
            <div>
              <label className="ns-label">Stock</label>
              <input className="ns-input" type="number" required value={stock} onChange={(e) => setStock(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="ns-label">Studio Image</label>
            <select className="ns-input" value={image} onChange={(e) => setImage(e.target.value)}>
              {IMAGE_PRESETS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="ns-label">Description</label>
            <textarea className="ns-input" rows={2} required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe fabric, silhouette, and occasion..." />
          </div>
          <button type="submit" className="ns-btn ns-btn-primary">
            Publish to Men’s Storefront
          </button>
        </form>

        {/* Live Orders Table */}
        <div style={{ background: '#fff', border: '1px solid var(--ns-border)', borderRadius: 14, padding: 24 }}>
          <h2 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Order Fulfillment ({orders.length})
          </h2>
          {orders.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--ns-ink-muted)', padding: '24px 0' }}>
              No customer orders yet. Place a test order in Checkout to manage fulfillment here.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {orders.map((o) => (
                <div key={o.id} style={{ padding: 14, borderRadius: 10, background: 'var(--ns-bg)', border: '1px solid var(--ns-border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13 }}>{o.orderNumber}</div>
                      <div style={{ fontSize: 12, color: 'var(--ns-ink-muted)' }}>
                        {o.customerName} • {formatINR(o.totalAmount)} ({o.paymentMethod})
                      </div>
                    </div>
                    <select
                      className="ns-input"
                      style={{ width: 'auto', fontWeight: 700, fontSize: 12 }}
                      value={o.status}
                      onChange={(e) => handleOrderStatus(o.id, e.target.value as OrderStatus)}
                    >
                      {['CONFIRMED', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'].map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Catalog Table */}
      <div style={{ background: '#fff', border: '1px solid var(--ns-border)', borderRadius: 14, padding: 24, overflowX: 'auto' }}>
        <h2 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          Active Men’s Catalog ({products.length})
        </h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--ns-border)', textAlign: 'left', color: 'var(--ns-ink-muted)', fontSize: 11, textTransform: 'uppercase' }}>
              <th style={{ padding: '10px 8px' }}>Style</th>
              <th style={{ padding: '10px 8px' }}>Category</th>
              <th style={{ padding: '10px 8px' }}>Price / MRP</th>
              <th style={{ padding: '10px 8px' }}>Stock</th>
              <th style={{ padding: '10px 8px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} style={{ borderBottom: '1px solid var(--ns-border)' }}>
                <td style={{ padding: '10px 8px', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <img src={p.image} alt={p.title} style={{ width: 38, height: 48, objectFit: 'cover', borderRadius: 4 }} />
                  <div>
                    <div style={{ fontWeight: 800 }}>{p.brand}</div>
                    <div style={{ color: 'var(--ns-ink-muted)', fontSize: 12 }}>{p.title}</div>
                  </div>
                </td>
                <td style={{ padding: '10px 8px' }}>{p.category}</td>
                <td style={{ padding: '10px 8px', fontWeight: 700 }}>
                  {formatINR(p.price)} <span style={{ color: 'var(--ns-ink-muted)', textDecoration: 'line-through', fontWeight: 500 }}>{formatINR(p.mrp)}</span>
                </td>
                <td style={{ padding: '10px 8px', fontWeight: 700, color: p.stock <= 25 ? 'var(--ns-accent)' : 'var(--ns-success)' }}>
                  {p.stock}
                </td>
                <td style={{ padding: '10px 8px' }}>
                  <button
                    type="button"
                    className="ns-btn ns-btn-outline ns-btn-sm"
                    onClick={() => handleDeleteProduct(p.id)}
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
