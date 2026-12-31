'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, CreditCard, Lock, MapPin } from 'lucide-react';
import { api, formatINR } from '@/lib/api';
import { Order } from '@/lib/types';
import { useStore } from '@/context/StoreContext';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpaySdk(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const { bag, user, couponCode, couponDiscount, bagSubtotal, bagTotalMrp, clearBag, showToast } =
    useStore();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+91 88968 88862');
  const [line1, setLine1] = useState('TSR Complex, Shop No. 47, Dwaraka Nagar');
  const [city, setCity] = useState('Visakhapatnam');
  const [stateName, setStateName] = useState('Andhra Pradesh');
  const [pincode, setPincode] = useState('530004');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'RAZORPAY_TEST' | 'CARD' | 'COD'>('RAZORPAY_TEST');
  const [razorpayLive, setRazorpayLive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  useEffect(() => {
    api
      .getPaymentConfig()
      .then((cfg) => setRazorpayLive(cfg.razorpayEnabled))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setCustomerName(user.name);
      setCustomerEmail(user.email);
      if (user.phone) setCustomerPhone(user.phone);
    }
  }, [user]);

  const shippingFee = bagSubtotal >= 999 || bagSubtotal === 0 ? 0 : 99;
  const totalPayable = Math.max(0, bagSubtotal - couponDiscount + shippingFee);

  const finalizeOrder = async () => {
    const res = await api.createOrder({
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress: { line1, city, state: stateName, pincode },
      items: bag.map((i) => ({
        productId: i.product.id,
        size: i.size,
        color: i.color,
        qty: i.qty,
      })),
      couponCode: couponCode || undefined,
      paymentMethod,
    });
    setPlacedOrder(res.order);
    clearBag();
    showToast(`Order ${res.order.orderNumber} confirmed!`);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (paymentMethod === 'RAZORPAY_TEST' || paymentMethod === 'UPI' || paymentMethod === 'CARD') {
        const rzpOrder = await api.createRazorpayOrder(totalPayable);
        if (rzpOrder.mode === 'razorpay') {
          const loaded = await loadRazorpaySdk();
          if (!loaded || !window.Razorpay) {
            throw new Error('Could not load Razorpay Checkout SDK');
          }
          await new Promise<void>((resolve, reject) => {
            const rzp = new window.Razorpay!({
              key: rzpOrder.keyId,
              amount: rzpOrder.amount,
              currency: rzpOrder.currency,
              name: 'Northern Star Men’s Wear',
              description: 'Curated Men’s Fashion Order',
              order_id: rzpOrder.orderId,
              prefill: {
                name: customerName,
                email: customerEmail,
                contact: customerPhone,
              },
              theme: { color: '#111521' },
              handler: async (response: {
                razorpay_order_id: string;
                razorpay_payment_id: string;
                razorpay_signature: string;
              }) => {
                try {
                  const verified = await api.verifyRazorpayPayment(response);
                  if (!verified.verified) throw new Error('Payment verification failed');
                  resolve();
                } catch (err) {
                  reject(err);
                }
              },
              modal: {
                ondismiss: () => reject(new Error('Payment cancelled by user')),
              },
            });
            rzp.open();
          });
        }
      }
      await finalizeOrder();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="ns-container" style={{ padding: '56px 20px', maxWidth: 680 }}>
        <div style={{ background: '#fff', border: '1px solid var(--ns-border)', borderRadius: 18, padding: 36, textAlign: 'center', boxShadow: 'var(--ns-shadow-md)' }}>
          <CheckCircle2 size={56} color="var(--ns-success)" style={{ margin: '0 auto 14px' }} />
          <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.16em', color: 'var(--ns-success)', textTransform: 'uppercase' }}>
            Order Confirmed
          </div>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 32, margin: '8px 0 10px' }}>
            Thank You, {placedOrder.customerName}!
          </h1>
          <p style={{ fontSize: 14, color: 'var(--ns-ink-muted)', marginBottom: 24 }}>
            Your Northern Star Men’s Wear order <strong style={{ color: 'var(--ns-ink)' }}>{placedOrder.orderNumber}</strong> is confirmed for delivery by <strong>{placedOrder.estimatedDelivery}</strong>.
          </p>

          <div style={{ textAlign: 'left', padding: 18, borderRadius: 12, background: 'var(--ns-bg)', border: '1px solid var(--ns-border)', fontSize: 13, marginBottom: 24 }}>
            <div><strong>Order ID:</strong> {placedOrder.orderNumber}</div>
            <div style={{ marginTop: 6 }}><strong>Payment:</strong> {placedOrder.paymentMethod} ({placedOrder.paymentStatus})</div>
            <div style={{ marginTop: 6 }}><strong>Total Paid:</strong> {formatINR(placedOrder.totalAmount)}</div>
            <div style={{ marginTop: 6 }}>
              <strong>Shipping To:</strong> {placedOrder.shippingAddress.line1}, {placedOrder.shippingAddress.city} — {placedOrder.shippingAddress.pincode}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Link href={`/orders?track=${placedOrder.orderNumber}`} className="ns-btn ns-btn-dark">
              Track Live Order
            </Link>
            <Link href="/" className="ns-btn ns-btn-primary">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (bag.length === 0) {
    return (
      <div className="ns-container" style={{ padding: '72px 20px', textAlign: 'center' }}>
        <h1 style={{ fontFamily: 'var(--font-serif)' }}>Your Shopping Bag is Empty</h1>
        <p style={{ color: 'var(--ns-ink-muted)', fontSize: 14 }}>
          Add Men’s Outerwear, Shirts, Ethnic Wear, or Footwear to proceed to checkout.
        </p>
        <Link href="/" className="ns-btn ns-btn-primary" style={{ marginTop: 12 }}>
          Explore Men’s Wear
        </Link>
      </div>
    );
  }

  return (
    <div className="ns-container" style={{ paddingTop: 32, paddingBottom: 48 }}>
      <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 32, margin: '0 0 24px' }}>
        Express Checkout
      </h1>

      <form
        onSubmit={handlePlaceOrder}
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 28, alignItems: 'start' }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Delivery Address */}
          <div style={{ background: '#fff', border: '1px solid var(--ns-border)', borderRadius: 14, padding: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 16 }}>
              <MapPin size={16} color="var(--ns-accent)" /> 1. Delivery Address
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="ns-label">Full Name</label>
                <input className="ns-input" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Rajesh Badimi" />
              </div>
              <div>
                <label className="ns-label">Email</label>
                <input className="ns-input" type="email" required value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="rajesh@northernstar.in" />
              </div>
              <div>
                <label className="ns-label">Mobile Number</label>
                <input className="ns-input" required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="ns-label">Street / Apartment Address</label>
                <input className="ns-input" required value={line1} onChange={(e) => setLine1(e.target.value)} />
              </div>
              <div>
                <label className="ns-label">City</label>
                <input className="ns-input" required value={city} onChange={(e) => setCity(e.target.value)} />
              </div>
              <div>
                <label className="ns-label">State</label>
                <input className="ns-input" required value={stateName} onChange={(e) => setStateName(e.target.value)} />
              </div>
              <div>
                <label className="ns-label">6-Digit Pincode</label>
                <input className="ns-input" required pattern="\d{6}" maxLength={6} value={pincode} onChange={(e) => setPincode(e.target.value)} />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div style={{ background: '#fff', border: '1px solid var(--ns-border)', borderRadius: 14, padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                <CreditCard size={16} color="var(--ns-accent)" /> 2. Payment Method
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: razorpayLive ? 'var(--ns-success)' : 'var(--ns-ink-muted)' }}>
                {razorpayLive ? '● Razorpay Live Gateway' : '● Razorpay Ready (Test Mode)'}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { id: 'RAZORPAY_TEST', label: razorpayLive ? 'Razorpay (UPI / Cards / NetBanking)' : 'Razorpay Express (UPI / Cards — Test Mode)' },
                { id: 'UPI', label: 'UPI Instant Pay (GPay / PhonePe / Paytm)' },
                { id: 'CARD', label: 'Credit / Debit Card' },
                { id: 'COD', label: 'Cash / Pay on Delivery (COD)' },
              ].map((opt) => (
                <label
                  key={opt.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: 14,
                    borderRadius: 10,
                    border: paymentMethod === opt.id ? '1.5px solid var(--ns-obsidian)' : '1px solid var(--ns-border)',
                    cursor: 'pointer',
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === opt.id}
                    onChange={() => setPaymentMethod(opt.id as typeof paymentMethod)}
                    style={{ accentColor: 'var(--ns-accent)' }}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div style={{ background: '#fff', border: '1px solid var(--ns-border)', borderRadius: 14, padding: 24 }}>
          <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 16 }}>
            Order Summary ({bag.reduce((s, i) => s + i.qty, 0)} Items)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
            {bag.map((item) => (
              <div key={`${item.product.id}-${item.size}`} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <img src={item.product.image} alt={item.product.title} style={{ width: 52, height: 68, objectFit: 'cover', borderRadius: 6 }} />
                <div style={{ flex: 1, fontSize: 12 }}>
                  <div style={{ fontWeight: 800 }}>{item.product.brand}</div>
                  <div style={{ color: 'var(--ns-ink-muted)' }}>{item.product.title}</div>
                  <div style={{ marginTop: 2 }}>Size: {item.size} × {item.qty}</div>
                </div>
                <div style={{ fontSize: 13, fontWeight: 800 }}>{formatINR(item.product.price * item.qty)}</div>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid var(--ns-border)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Total MRP</span>
              <span>{formatINR(bagTotalMrp)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ns-success)' }}>
              <span>MRP Savings</span>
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
              <span style={{ color: 'var(--ns-success)', fontWeight: 700 }}>{shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 17, fontWeight: 800, paddingTop: 10, borderTop: '1px solid var(--ns-border)' }}>
              <span>Total Payable</span>
              <span>{formatINR(totalPayable)}</span>
            </div>
          </div>

          {error && <div style={{ marginTop: 12, fontSize: 12, color: 'var(--ns-accent)', fontWeight: 700 }}>{error}</div>}

          <button
            type="submit"
            disabled={submitting}
            className="ns-btn ns-btn-primary"
            style={{ width: '100%', marginTop: 18, padding: '15px 20px' }}
          >
            <Lock size={15} /> {submitting ? 'Processing Payment...' : `Confirm & Pay ${formatINR(totalPayable)}`}
          </button>
        </div>
      </form>
    </div>
  );
}
