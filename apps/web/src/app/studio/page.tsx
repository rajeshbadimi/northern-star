'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShoppingBag, Sparkles } from 'lucide-react';
import { api, formatINR } from '@/lib/api';
import { Product, StudioLookbook } from '@/lib/types';
import { useStore } from '@/context/StoreContext';

export default function StudioPage() {
  const { addToBag, setActiveDrawer, showToast } = useStore();
  const [looks, setLooks] = useState<StudioLookbook[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    Promise.all([api.getMeta(), api.getProducts()])
      .then(([m, p]) => {
        setLooks(m.studioLookbooks);
        setProducts(p.products);
      })
      .catch(() => {});
  }, []);

  const addCompleteLook = (items: Product[]) => {
    items.forEach((item) => addToBag(item, item.sizes[Math.min(1, item.sizes.length - 1)]));
    showToast(`Added complete ${items.length}-piece Men’s Look to Bag`);
    setActiveDrawer('bag');
  };

  return (
    <div className="ns-container" style={{ paddingTop: 32, paddingBottom: 48 }}>
      <div style={{ maxWidth: 680, marginBottom: 32 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 800, letterSpacing: '0.18em', color: 'var(--ns-accent)', textTransform: 'uppercase' }}>
          <Sparkles size={14} /> Northern Star Studio
        </div>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 38, margin: '8px 0 10px' }}>
          Shop the Men’s Look
        </h1>
        <p style={{ fontSize: 14, color: 'var(--ns-ink-muted)', lineHeight: 1.7, margin: 0 }}>
          Editorial menswear pairings styled by Northern Star’s fashion directors — add individual pieces or the complete curated ensemble in one click.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
        {looks.map((look) => {
          const lookItems = look.productIds
            .map((id) => products.find((p) => p.id === id))
            .filter(Boolean) as Product[];
          const bundleTotal = lookItems.reduce((s, p) => s + p.price, 0);

          return (
            <section
              key={look.id}
              style={{
                background: '#fff',
                border: '1px solid var(--ns-border)',
                borderRadius: 16,
                padding: 26,
                boxShadow: 'var(--ns-shadow-sm)',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.14em', color: 'var(--ns-gold)' }}>
                    {look.tag} • STYLED BY {look.stylist.toUpperCase()}
                  </span>
                  <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 26, margin: '4px 0 6px' }}>{look.title}</h2>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--ns-ink-muted)', maxWidth: 620 }}>{look.description}</p>
                </div>
                {lookItems.length > 0 && (
                  <button
                    type="button"
                    className="ns-btn ns-btn-primary"
                    onClick={() => addCompleteLook(lookItems)}
                  >
                    <ShoppingBag size={15} /> Shop Full Look ({formatINR(bundleTotal)})
                  </button>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 18 }}>
                {lookItems.map((p) => (
                  <div key={p.id} style={{ border: '1px solid var(--ns-border)', borderRadius: 12, overflow: 'hidden', background: 'var(--ns-bg)' }}>
                    <Link href={`/product/${p.slug}`}>
                      <img src={p.image} alt={p.title} style={{ width: '100%', aspectRatio: '3 / 4', objectFit: 'cover', objectPosition: 'center top' }} />
                    </Link>
                    <div style={{ padding: 14 }}>
                      <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em' }}>{p.brand}</div>
                      <Link href={`/product/${p.slug}`} style={{ fontSize: 13, color: 'var(--ns-ink-muted)', display: 'block', marginTop: 2 }}>
                        {p.title}
                      </Link>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                        <span style={{ fontSize: 14, fontWeight: 800 }}>{formatINR(p.price)}</span>
                        <button
                          type="button"
                          className="ns-btn ns-btn-dark ns-btn-sm"
                          onClick={() => addToBag(p, p.sizes[0])}
                        >
                          + Bag
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
