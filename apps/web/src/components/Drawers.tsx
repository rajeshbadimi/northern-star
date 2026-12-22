'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, Tag, Trash2, X } from 'lucide-react';
import { api, formatINR, getDiscountPct } from '@/lib/api';
import { useStore } from '@/context/StoreContext';

export function Drawers() {
  const {
    activeDrawer,
    setActiveDrawer,
    bag,
    wishlist,
    user,
    couponCode,
    couponDiscount,
    bagSubtotal,
    bagTotalMrp,
    updateBagQty,
    removeFromBag,
    addToBag,
    toggleWishlist,
    applyCoupon,
    removeCoupon,
    setAuthSession,
    logout,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  if (!activeDrawer) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res =
        authMode === 'login'
          ? await api.login(email, password)
          : await api.register({ name, email, phone, password });
      setAuthSession(res.token, res.user);
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setAuthBusy(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPass: string) => {
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await api.login(demoEmail, demoPass);
      setAuthSession(res.token, res.user);
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setAuthBusy(false);
    }
  };

  // Auth Modal
  if (activeDrawer === 'auth') {
    return (
      <div className="ns-modal-backdrop" onClick={() => setActiveDrawer(null)}>
        <div className="ns-modal-card" onClick={(e) => e.stopPropagation()}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.16em', color: 'var(--ns-accent)' }}>
                NORTHERN STAR ACCOUNT
              </div>
              <h2 style={{ margin: '4px 0 0', fontSize: 22, fontFamily: 'var(--font-serif)' }}>
                {user ? `Hi, ${user.name}` : authMode === 'login' ? 'Sign In to Shop' : 'Create Account'}
              </h2>
            </div>
            <button type="button" className="ns-icon-btn" onClick={() => setActiveDrawer(null)}>
              <X size={18} />
            </button>
          </div>

          {user ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ padding: 14, borderRadius: 10, background: 'var(--ns-surface-muted)', fontSize: 13 }}>
                <div><strong>Email:</strong> {user.email}</div>
                <div style={{ marginTop: 4 }}><strong>Role:</strong> {user.role}</div>
              </div>
              <Link
                href="/orders"
                className="ns-btn ns-btn-outline"
                onClick={() => setActiveDrawer(null)}
              >
                View My Orders
              </Link>
              {user.role === 'ADMIN' && (
                <Link
                  href="/admin"
                  className="ns-btn ns-btn-dark"
                  onClick={() => setActiveDrawer(null)}
                >
                  Open Seller / Admin Console
                </Link>
              )}
              <button
                type="button"
                className="ns-btn ns-btn-primary"
                onClick={() => {
                  logout();
                  setActiveDrawer(null);
                }}
              >
                Sign Out
              </button>
            </div>
          ) : (
            <>
              <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {authMode === 'register' && (
                  <>
                    <div>
                      <label className="ns-label">Full Name</label>
                      <input className="ns-input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Rajesh Badimi" />
                    </div>
                    <div>
                      <label className="ns-label">Phone</label>
                      <input className="ns-input" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
                    </div>
                  </>
                )}
                <div>
                  <label className="ns-label">Email</label>
                  <input className="ns-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@northernstar.in" />
                </div>
                <div>
                  <label className="ns-label">Password</label>
                  <input className="ns-input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                </div>
                {authError && (
                  <div style={{ fontSize: 12, color: 'var(--ns-accent)', fontWeight: 700 }}>{authError}</div>
                )}
                <button type="submit" disabled={authBusy} className="ns-btn ns-btn-primary" style={{ marginTop: 4 }}>
                  {authBusy ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Create Account'}
                </button>
              </form>

              <div style={{ marginTop: 14, textAlign: 'center', fontSize: 12, color: 'var(--ns-ink-muted)' }}>
                {authMode === 'login' ? (
                  <>
                    New to Northern Star?{' '}
                    <button type="button" onClick={() => setAuthMode('register')} style={{ background: 'none', border: 0, color: 'var(--ns-accent)', fontWeight: 800, cursor: 'pointer' }}>
                      Create Account
                    </button>
                  </>
                ) : (
                  <>
                    Already registered?{' '}
                    <button type="button" onClick={() => setAuthMode('login')} style={{ background: 'none', border: 0, color: 'var(--ns-accent)', fontWeight: 800, cursor: 'pointer' }}>
                      Sign In
                    </button>
                  </>
                )}
              </div>

              <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--ns-border)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ns-ink-muted)', marginBottom: 8, textTransform: 'uppercase' }}>
                  Quick 1-Click Demo Access
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    className="ns-btn ns-btn-outline ns-btn-sm"
                    onClick={() => quickLogin('rajesh@northernstar.in', 'Shop@123')}
                  >
                    Demo Shopper
                  </button>
                  <button
                    type="button"
                    className="ns-btn ns-btn-dark ns-btn-sm"
                    onClick={() => quickLogin('admin@northernstar.in', 'Admin@123')}
                  >
                    Demo Admin
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // Wishlist Drawer
  if (activeDrawer === 'wishlist') {
    return (
      <div className="ns-overlay" onClick={() => setActiveDrawer(null)}>
        <div className="ns-drawer" onClick={(e) => e.stopPropagation()}>
          <div className="ns-drawer-head">
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              My Wishlist ({wishlist.length})
            </h3>
            <button type="button" className="ns-icon-btn" onClick={() => setActiveDrawer(null)}>
              <X size={18} />
            </button>
          </div>
          <div className="ns-drawer-body">
            {wishlist.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--ns-ink-muted)', fontSize: 13 }}>
                No styles saved yet. Tap the heart on any Men’s Wear piece to save it here.
              </div>
            ) : (
              wishlist.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    gap: 12,
                    padding: 12,
                    border: '1px solid var(--ns-border)',
                    borderRadius: 10,
                  }}
                >
                  <img
                    src={p.image}
                    alt={p.title}
                    style={{ width: 68, height: 88, objectFit: 'cover', borderRadius: 6 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 800 }}>{p.brand}</div>
                    <div style={{ fontSize: 12, color: 'var(--ns-ink-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {p.title}
                    </div>
                    <div style={{ marginTop: 4, fontSize: 13, fontWeight: 800 }}>
                      {formatINR(p.price)}{' '}
                      <span style={{ color: 'var(--ns-accent)', fontSize: 11 }}>
                        ({getDiscountPct(p.price, p.mrp)}% OFF)
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <button
                        type="button"
                        className="ns-btn ns-btn-primary ns-btn-sm"
                        onClick={() => {
                          addToBag(p, p.sizes[0]);
                          toggleWishlist(p);
                        }}
                      >
                        Move to Bag
                      </button>
                      <button
                        type="button"
                        className="ns-btn ns-btn-outline ns-btn-sm"
                        onClick={() => toggleWishlist(p)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  // Shopping Bag Drawer
  const shippingFee = bagSubtotal === 0 || bagSubtotal >= 999 ? 0 : 99;
  const finalPayable = Math.max(0, bagSubtotal - couponDiscount + shippingFee);

  return (
    <div className="ns-overlay" onClick={() => setActiveDrawer(null)}>
      <div className="ns-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="ns-drawer-head">
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Shopping Bag ({bag.reduce((s, i) => s + i.qty, 0)})
          </h3>
          <button type="button" className="ns-icon-btn" onClick={() => setActiveDrawer(null)}>
            <X size={18} />
          </button>
        </div>

        <div className="ns-drawer-body">
          {bag.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--ns-ink-muted)', fontSize: 13 }}>
              Your Northern Star bag is empty. Explore Men’s Outerwear, Ethnic &amp; Footwear drops.
            </div>
          ) : (
            <>
              {bag.map((item) => (
                <div
                  key={`${item.product.id}-${item.size}-${item.color}`}
                  style={{
                    display: 'flex',
                    gap: 12,
                    padding: 12,
                    border: '1px solid var(--ns-border)',
                    borderRadius: 10,
                  }}
                >
                  <img
                    src={item.product.image}
                    alt={item.product.title}
                    style={{ width: 70, height: 92, objectFit: 'cover', borderRadius: 6 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                      <span style={{ fontSize: 12, fontWeight: 800 }}>{item.product.brand}</span>
                      <button
                        type="button"
                        onClick={() => removeFromBag(item.product.id, item.size, item.color)}
                        style={{ background: 'none', border: 0, cursor: 'pointer', color: 'var(--ns-ink-muted)' }}
                        aria-label="Remove item"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ns-ink-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.product.title}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--ns-ink-muted)', marginTop: 4 }}>
                      Size: <strong>{item.size}</strong> • {item.color}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, border: '1px solid var(--ns-border-strong)', borderRadius: 6, padding: '2px 8px' }}>
                        <button
                          type="button"
                          onClick={() => updateBagQty(item.product.id, item.size, item.color, -1)}
                          style={{ background: 'none', border: 0, cursor: 'pointer', display: 'flex' }}
                        >
                          <Minus size={12} />
                        </button>
                        <span style={{ fontSize: 12, fontWeight: 800 }}>{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateBagQty(item.product.id, item.size, item.color, 1)}
                          style={{ background: 'none', border: 0, cursor: 'pointer', display: 'flex' }}
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 800 }}>
                        {formatINR(item.product.price * item.qty)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Coupon Box */}
              <div style={{ padding: 14, borderRadius: 10, background: 'var(--ns-bg)', border: '1px solid var(--ns-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 8 }}>
                  <Tag size={13} color="var(--ns-accent)" /> Apply Coupon
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="ns-input"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="STAR20 or FIRST500"
                    style={{ textTransform: 'uppercase' }}
                  />
                  <button
                    type="button"
                    className="ns-btn ns-btn-dark ns-btn-sm"
                    onClick={() => applyCoupon(couponInput || 'STAR20')}
                  >
                    Apply
                  </button>
                </div>
                {couponCode ? (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, fontSize: 12, color: 'var(--ns-success)', fontWeight: 700 }}>
                    <span>✓ {couponCode} applied (−{formatINR(couponDiscount)})</span>
                    <button type="button" onClick={removeCoupon} style={{ background: 'none', border: 0, color: 'var(--ns-accent)', cursor: 'pointer', fontSize: 11, fontWeight: 700 }}>
                      Remove
                    </button>
                  </div>
                ) : (
                  <div style={{ marginTop: 8, fontSize: 11, color: 'var(--ns-ink-muted)' }}>
                    Try:{' '}
                    <button type="button" onClick={() => { setCouponInput('STAR20'); applyCoupon('STAR20'); }} style={{ background: 'none', border: 0, color: 'var(--ns-accent)', fontWeight: 800, cursor: 'pointer', textDecoration: 'underline' }}>
                      STAR20
                    </button>{' '}
                    or{' '}
                    <button type="button" onClick={() => { setCouponInput('FIRST500'); applyCoupon('FIRST500'); }} style={{ background: 'none', border: 0, color: 'var(--ns-accent)', fontWeight: 800, cursor: 'pointer', textDecoration: 'underline' }}>
                      FIRST500
                    </button>
                  </div>
                )}
              </div>

              {/* Price Details */}
              <div style={{ padding: 14, borderRadius: 10, border: '1px solid var(--ns-border)', fontSize: 13, display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', paddingBottom: 6, borderBottom: '1px solid var(--ns-border)' }}>
                  Price Summary
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Total MRP</span>
                  <span>{formatINR(bagTotalMrp)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ns-success)' }}>
                  <span>Discount on MRP</span>
                  <span>−{formatINR(bagTotalMrp - bagSubtotal)}</span>
                </div>
                {couponDiscount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ns-success)' }}>
                    <span>Coupon ({couponCode})</span>
                    <span>−{formatINR(couponDiscount)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Delivery</span>
                  <span style={{ color: shippingFee === 0 ? 'var(--ns-success)' : undefined, fontWeight: 700 }}>
                    {shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 15, paddingTop: 8, borderTop: '1px solid var(--ns-border)' }}>
                  <span>Total Amount</span>
                  <span>{formatINR(finalPayable)}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {bag.length > 0 && (
          <div className="ns-drawer-foot">
            <Link
              href="/checkout"
              className="ns-btn ns-btn-primary"
              style={{ width: '100%' }}
              onClick={() => setActiveDrawer(null)}
            >
              Proceed to Checkout • {formatINR(finalPayable)}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
