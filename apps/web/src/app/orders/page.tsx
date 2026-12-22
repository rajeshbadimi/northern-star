'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Package, Search } from 'lucide-react';
import { api, formatINR } from '@/lib/api';
import { Order, OrderStatus } from '@/lib/types';
import { useStore } from '@/context/StoreContext';

const STAGES: OrderStatus[] = ['CONFIRMED', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];

function OrdersContent() {
  const searchParams = useSearchParams();
  const { user } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [trackInput, setTrackInput] = useState(searchParams.get('track') || '');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [trackError, setTrackError] = useState('');

  useEffect(() => {
    api
      .listOrders(user?.email)
      .then((res) => setOrders(res.orders))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    const t = searchParams.get('track');
    if (t) {
      api
        .trackOrder(t)
        .then((res) => setTrackedOrder(res.order))
        .catch(() => {});
    }
  }, [searchParams]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    try {
      const res = await api.trackOrder(trackInput);
      setTrackedOrder(res.order);
    } catch (err) {
      setTrackedOrder(null);
      setTrackError((err as Error).message);
    }
  };

  const renderOrderCard = (order: Order) => {
    const stageIdx = STAGES.indexOf(order.status);
    return (
      <div
        key={order.id}
        style={{ background: '#fff', border: '1px solid var(--ns-border)', borderRadius: 14, padding: 22 }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, paddingBottom: 14, borderBottom: '1px solid var(--ns-border)' }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800 }}>Order #{order.orderNumber}</div>
            <div style={{ fontSize: 12, color: 'var(--ns-ink-muted)', marginTop: 2 }}>
              Placed {new Date(order.createdAt).toLocaleDateString('en-IN')} • Est. Delivery {order.estimatedDelivery}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ background: 'var(--ns-obsidian)', color: '#f5c97a', padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 800 }}>
              {order.status.replace(/_/g, ' ')}
            </span>
            <div style={{ fontSize: 15, fontWeight: 800, marginTop: 6 }}>{formatINR(order.totalAmount)}</div>
          </div>
        </div>

        {/* Tracking Stepper */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, margin: '18px 0' }}>
          {STAGES.map((st, idx) => {
            const done = stageIdx >= idx;
            return (
              <div key={st} style={{ textAlign: 'center' }}>
                <div
                  style={{
                    height: 6,
                    borderRadius: 99,
                    background: done ? 'var(--ns-success)' : 'var(--ns-border)',
                    marginBottom: 6,
                  }}
                />
                <div style={{ fontSize: 10, fontWeight: done ? 800 : 600, color: done ? 'var(--ns-ink)' : 'var(--ns-ink-muted)' }}>
                  {st.replace(/_/g, ' ')}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {order.items.map((item, idx) => (
            <div key={idx} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: 10, borderRadius: 10, background: 'var(--ns-bg)', border: '1px solid var(--ns-border)' }}>
              <img src={item.image} alt={item.title} style={{ width: 46, height: 60, objectFit: 'cover', borderRadius: 6 }} />
              <div style={{ fontSize: 12 }}>
                <div style={{ fontWeight: 800 }}>{item.brand}</div>
                <div style={{ color: 'var(--ns-ink-muted)' }}>{item.title}</div>
                <div>Size {item.size} × {item.qty} • {formatINR(item.price)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="ns-container" style={{ paddingTop: 32, paddingBottom: 56 }}>
      <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 32, margin: '0 0 18px' }}>
        Track &amp; Manage Orders
      </h1>

      <form
        onSubmit={handleTrack}
        style={{ display: 'flex', gap: 10, maxWidth: 520, marginBottom: 24 }}
      >
        <input
          className="ns-input"
          placeholder="Enter Order ID (e.g. NS-2026-4821)"
          value={trackInput}
          onChange={(e) => setTrackInput(e.target.value.toUpperCase())}
        />
        <button type="submit" className="ns-btn ns-btn-dark">
          <Search size={15} /> Track
        </button>
      </form>

      {trackError && <div style={{ color: 'var(--ns-accent)', fontSize: 13, fontWeight: 700, marginBottom: 18 }}>{trackError}</div>}

      {trackedOrder && (
        <div style={{ marginBottom: 32 }}>
          <div className="ns-label">Tracking Result</div>
          {renderOrderCard(trackedOrder)}
        </div>
      )}

      <div className="ns-label" style={{ marginBottom: 12 }}>Recent Northern Star Orders</div>
      {orders.length === 0 ? (
        <div style={{ background: '#fff', border: '1px solid var(--ns-border)', borderRadius: 14, padding: 40, textAlign: 'center', color: 'var(--ns-ink-muted)', fontSize: 14 }}>
          <Package size={32} style={{ margin: '0 auto 10px' }} />
          No orders yet. Add any Men’s Wear item to Bag and complete Checkout to test live tracking!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {orders.map(renderOrderCard)}
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<div className="ns-container" style={{ padding: 48 }}>Loading orders...</div>}>
      <OrdersContent />
    </Suspense>
  );
}
