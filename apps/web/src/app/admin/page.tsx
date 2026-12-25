'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, Package, Plus, ShieldCheck, Trash2, TrendingUp, Upload } from 'lucide-react';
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

  // Admin manual sign-in form
  const [loginEmail, setLoginEmail] = useState('admin@northernstar.in');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Add Product Form
  const [brand, setBrand] = useState('NORTHERN STUDIO');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MensCategory>('Outerwear');
  const [price, setPrice] = useState('2999');
  const [mrp, setMrp] = useState('5999');
  const [stock, setStock] = useState('35');
  const [image, setImage] = useState('/images/prod-overcoat.jpg');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [description, setDescription] = useState('');

  // Change Password Form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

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

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await api.login(loginEmail, loginPassword);
      if (res.user.role !== 'ADMIN') {
        setLoginError('This account does not have Admin access.');
        return;
      }
      setAuthSession(res.token, res.user);
    } catch (err) {
      setLoginError((err as Error).message);
    }
  };

  const demoAdminLogin = async () => {
    setLoginError('');
    try {
      const res = await api.login('admin@northernstar.in', 'Admin@123');
      setAuthSession(res.token, res.user);
    } catch (err) {
      setLoginError((err as Error).message);
    }
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5.5 * 1024 * 1024) {
      showToast('Please select an image smaller than 5.5 MB');
      return;
    }
    setUploadingPhoto(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
      });
      const uploaded = await api.adminUploadImage(file.name, dataUrl);
      setImage(uploaded.url);
      showToast('Photo uploaded to Northern Star server!');
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setUploadingPhoto(false);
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

  const handleAdjustStock = async (product: Product, delta: number) => {
    try {
      const nextStock = Math.max(0, product.stock + delta);
      await api.adminUpdateProduct(product.id, { stock: nextStock });
      showToast(`${product.title}: stock updated to ${nextStock}`);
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

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwBusy(true);
    try {
      const res = await api.adminChangePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      showToast(res.message);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setPwBusy(false);
    }
  };

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="ns-container" style={{ padding: '64px 20px', maxWidth: 480 }}>
        <div style={{ background: '#fff', border: '1px solid var(--ns-border)', borderRadius: 16, padding: 34, boxShadow: 'var(--ns-shadow-sm)' }}>
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <ShieldCheck size={42} color="var(--ns-accent)" style={{ margin: '0 auto 10px' }} />
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 28, margin: '0 0 8px' }}>
              Northern Star Seller Portal
            </h1>
            <p style={{ fontSize: 13, color: 'var(--ns-ink-muted)', lineHeight: 1.6, margin: 0 }}>
              Sign in as Admin to upload Men’s Wear photos, manage inventory, and fulfill orders.
            </p>
          </div>

          <form onSubmit={handleAdminSignIn} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="ns-label">Admin Email</label>
              <input className="ns-input" type="email" required value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} />
            </div>
            <div>
              <label className="ns-label">Password</label>
              <input className="ns-input" type="password" required value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="Enter admin password" />
            </div>
            {loginError && <div style={{ fontSize: 12, color: 'var(--ns-accent)', fontWeight: 700 }}>{loginError}</div>}
            <button type="submit" className="ns-btn ns-btn-primary">
              Sign In to Seller Portal
            </button>
          </form>

          <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--ns-border)', textAlign: 'center' }}>
            <button type="button" className="ns-btn ns-btn-outline ns-btn-sm" onClick={demoAdminLogin}>
              Use Default Demo Admin (admin@northernstar.in)
            </button>
          </div>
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

      {/* Add Product + Order Fulfillment & Security */}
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

          {/* Direct Photo Upload + Preview */}
          <div style={{ padding: 12, borderRadius: 10, background: 'var(--ns-bg)', border: '1px dashed var(--ns-border-strong)' }}>
            <label className="ns-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Upload size={13} color="var(--ns-accent)" /> Upload Product Photo (JPG / PNG / WEBP)
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <img
                src={image}
                alt="Preview"
                style={{ width: 54, height: 70, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--ns-border)' }}
              />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoFileChange}
                  disabled={uploadingPhoto}
                  style={{ fontSize: 12 }}
                />
                <select className="ns-input" value={IMAGE_PRESETS.some((p) => p.value === image) ? image : ''} onChange={(e) => e.target.value && setImage(e.target.value)}>
                  <option value="">{uploadingPhoto ? 'Uploading photo...' : image.startsWith('/uploads/') ? `Uploaded: ${image}` : 'Or pick a studio preset...'}</option>
                  {IMAGE_PRESETS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="ns-label">Description</label>
            <textarea className="ns-input" rows={2} required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe fabric, silhouette, and occasion..." />
          </div>
          <button type="submit" disabled={uploadingPhoto} className="ns-btn ns-btn-primary">
            Publish to Men’s Storefront
          </button>
        </form>

        {/* Right Column: Orders + Admin Password Security */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ background: '#fff', border: '1px solid var(--ns-border)', borderRadius: 14, padding: 24 }}>
            <h2 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Order Fulfillment ({orders.length})
            </h2>
            {orders.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--ns-ink-muted)', padding: '12px 0' }}>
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

          <form onSubmit={handleChangePassword} style={{ background: '#fff', border: '1px solid var(--ns-border)', borderRadius: 14, padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 14, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', display: 'flex', alignItems: 'center', gap: 8 }}>
              <KeyRound size={15} color="var(--ns-accent)" /> Update Admin Password
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label className="ns-label">Current Password</label>
                <input className="ns-input" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Admin@123" />
              </div>
              <div>
                <label className="ns-label">New Password (8+ chars)</label>
                <input className="ns-input" type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Strong new password" />
              </div>
            </div>
            <button type="submit" disabled={pwBusy} className="ns-btn ns-btn-dark ns-btn-sm" style={{ alignSelf: 'flex-start' }}>
              {pwBusy ? 'Updating...' : 'Save New Admin Password'}
            </button>
          </form>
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
                <td style={{ padding: '10px 8px' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <button type="button" className="ns-btn ns-btn-outline ns-btn-sm" style={{ padding: '3px 8px' }} onClick={() => handleAdjustStock(p, -5)}>−5</button>
                    <span style={{ fontWeight: 800, minWidth: 28, textAlign: 'center', color: p.stock <= 25 ? 'var(--ns-accent)' : 'var(--ns-success)' }}>{p.stock}</span>
                    <button type="button" className="ns-btn ns-btn-outline ns-btn-sm" style={{ padding: '3px 8px' }} onClick={() => handleAdjustStock(p, 5)}>+5</button>
                  </div>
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
