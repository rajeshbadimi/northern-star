'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Heart, Ruler, ShieldCheck, ShoppingBag, Star, Tag, Truck, X } from 'lucide-react';
import { api, formatINR, getDiscountPct } from '@/lib/api';
import { Product, Review } from '@/lib/types';
import { useStore } from '@/context/StoreContext';
import { ProductCard } from '@/components/ProductCard';

export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { addToBag, toggleWishlist, isWishlisted, setActiveDrawer, showToast, user } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [showSizeChart, setShowSizeChart] = useState(false);

  // Pincode state
  const [pincode, setPincode] = useState('');
  const [pinMsg, setPinMsg] = useState('');
  const [pinOk, setPinOk] = useState<boolean | null>(null);

  // Review form
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revBusy, setRevBusy] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .getProduct(slug)
      .then((res) => {
        setProduct(res.product);
        setRelated(res.related);
        setReviews(res.reviews);
        setActiveImage(res.product.image);
        setSelectedSize(res.product.sizes[Math.min(1, res.product.sizes.length - 1)] || res.product.sizes[0]);
        setSelectedColor(res.product.colors[0]?.name || 'Standard');
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (user?.name) setRevName(user.name);
  }, [user]);

  const handlePincode = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.checkPincode(pincode);
      setPinOk(res.serviceable);
      setPinMsg(res.message);
    } catch (err) {
      setPinOk(false);
      setPinMsg((err as Error).message);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setRevBusy(true);
    try {
      const res = await api.postReview(product.id, {
        authorName: revName || 'Verified Shopper',
        rating: revRating,
        title: revTitle,
        comment: revComment,
      });
      setReviews((prev) => [res.review, ...prev]);
      setRevTitle('');
      setRevComment('');
      showToast('Thank you! Your review is live.');
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setRevBusy(false);
    }
  };

  if (loading) {
    return <div className="ns-container" style={{ padding: '60px 20px' }}>Loading Men’s Wear style...</div>;
  }

  if (!product) {
    return (
      <div className="ns-container" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <h2>Style not found</h2>
        <Link href="/" className="ns-btn ns-btn-primary" style={{ marginTop: 14 }}>
          Back to Northern Star
        </Link>
      </div>
    );
  }

  const disc = getDiscountPct(product.price, product.mrp);
  const wished = isWishlisted(product.id);
  const gallery = product.gallery?.length ? product.gallery : [product.image];

  return (
    <div className="ns-container" style={{ paddingTop: 24, paddingBottom: 48 }}>
      {/* Breadcrumb */}
      <div style={{ fontSize: 12, color: 'var(--ns-ink-muted)', marginBottom: 20 }}>
        <Link href="/">Home</Link> /{' '}
        <Link href={`/?category=${encodeURIComponent(product.category)}#catalog`}>{product.category}</Link> /{' '}
        <strong style={{ color: 'var(--ns-ink)' }}>{product.brand}</strong>
      </div>

      <div className="ns-pdp-grid">
        {/* Left Gallery */}
        <div className="ns-pdp-gallery">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {gallery.map((img) => (
              <button
                key={img}
                type="button"
                onClick={() => setActiveImage(img)}
                style={{
                  padding: 0,
                  border: activeImage === img ? '2px solid var(--ns-accent)' : '1px solid var(--ns-border)',
                  borderRadius: 8,
                  overflow: 'hidden',
                  cursor: 'pointer',
                  background: '#fff',
                  aspectRatio: '3 / 4',
                }}
              >
                <img src={img} alt={product.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </button>
            ))}
          </div>
          <div className="ns-pdp-main-img">
            <img src={activeImage || product.image} alt={product.title} />
          </div>
        </div>

        {/* Right Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ borderBottom: '1px solid var(--ns-border)', paddingBottom: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase' }}>
              {product.brand}
            </div>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 30, margin: '6px 0 10px', lineHeight: 1.2 }}>
              {product.title}
            </h1>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 6, border: '1px solid var(--ns-border)', background: '#fff', fontSize: 12, fontWeight: 800 }}>
              <span>{product.rating.toFixed(1)}</span>
              <Star size={13} fill="#0d8a55" color="#0d8a55" />
              <span style={{ color: 'var(--ns-ink-muted)', fontWeight: 600 }}>
                | {product.reviewCount.toLocaleString('en-IN')} Verified Ratings
              </span>
            </div>
          </div>

          {/* Pricing */}
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 28, fontWeight: 800 }}>{formatINR(product.price)}</span>
              <span style={{ fontSize: 16, color: 'var(--ns-ink-muted)', textDecoration: 'line-through' }}>
                MRP {formatINR(product.mrp)}
              </span>
              {disc > 0 && (
                <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--ns-accent)' }}>
                  ({disc}% OFF)
                </span>
              )}
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ns-success)', marginTop: 4 }}>
              inclusive of all taxes • {product.stock} in stock
            </div>
          </div>

          {/* Color Selector */}
          <div>
            <div className="ns-label">Color: {selectedColor}</div>
            <div style={{ display: 'flex', gap: 10 }}>
              {product.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedColor(c.name)}
                  title={c.name}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    background: c.hex,
                    border: selectedColor === c.name ? '3px solid var(--ns-accent)' : '1px solid var(--ns-border-strong)',
                    cursor: 'pointer',
                  }}
                />
              ))}
            </div>
          </div>

          {/* Size Selector */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span className="ns-label" style={{ marginBottom: 0 }}>Select Size</span>
              <button
                type="button"
                onClick={() => setShowSizeChart(true)}
                style={{ background: 'none', border: 0, color: 'var(--ns-accent)', fontSize: 12, fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Ruler size={14} /> Size Chart
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {product.sizes.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className={`ns-pdp-size-btn ${selectedSize === sz ? 'active' : ''}`}
                  onClick={() => setSelectedSize(sz)}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Actions */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 12 }}>
            <button
              type="button"
              className="ns-btn ns-btn-primary"
              style={{ padding: '15px 20px' }}
              onClick={() => {
                addToBag(product, selectedSize, selectedColor);
                setActiveDrawer('bag');
              }}
            >
              <ShoppingBag size={16} /> Add to Bag
            </button>
            <button
              type="button"
              className="ns-btn ns-btn-outline"
              style={{ padding: '15px 20px' }}
              onClick={() => toggleWishlist(product)}
            >
              <Heart size={16} fill={wished ? 'var(--ns-accent)' : 'none'} color={wished ? 'var(--ns-accent)' : 'currentColor'} />
              {wished ? 'Wishlisted' : 'Wishlist'}
            </button>
          </div>

          {/* Pincode Delivery Checker */}
          <div style={{ padding: 16, borderRadius: 12, background: '#fff', border: '1px solid var(--ns-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 10 }}>
              <Truck size={15} color="var(--ns-accent)" /> Delivery Options
            </div>
            <form onSubmit={handlePincode} style={{ display: 'flex', gap: 8 }}>
              <input
                className="ns-input"
                maxLength={6}
                placeholder="Enter 6-digit pincode (e.g. 560001)"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
              />
              <button type="submit" className="ns-btn ns-btn-dark ns-btn-sm">
                Check
              </button>
            </form>
            {pinMsg && (
              <div style={{ marginTop: 10, fontSize: 12, fontWeight: 700, color: pinOk ? 'var(--ns-success)' : 'var(--ns-accent)' }}>
                {pinOk ? '✓ ' : ''}{pinMsg}
              </div>
            )}
          </div>

          {/* Best Offers */}
          <div style={{ padding: 16, borderRadius: 12, background: 'var(--ns-surface-muted)', border: '1px solid var(--ns-border)', fontSize: 13 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 8 }}>
              <Tag size={14} color="var(--ns-gold)" /> Best Offers
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8 }}>
              <li>Extra 20% OFF above ₹1,499 — Code: <strong>STAR20</strong></li>
              <li>Flat ₹500 OFF above ₹1,999 — Code: <strong>FIRST500</strong></li>
              <li>100% Original Northern Star Guarantee • 14-day easy size exchange</li>
            </ul>
          </div>

          {/* Specs */}
          <div style={{ borderTop: '1px solid var(--ns-border)', paddingTop: 16 }}>
            <h2 style={{ fontSize: 13, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', margin: '0 0 10px' }}>
              Product Details
            </h2>
            <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--ns-ink-muted)', margin: '0 0 14px' }}>
              {product.description}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 13 }}>
              <div style={{ padding: 12, borderRadius: 8, background: '#fff', border: '1px solid var(--ns-border)' }}>
                <div style={{ fontSize: 11, color: 'var(--ns-ink-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Fabric</div>
                <div style={{ fontWeight: 700, marginTop: 4 }}>{product.fabric}</div>
              </div>
              <div style={{ padding: 12, borderRadius: 8, background: '#fff', border: '1px solid var(--ns-border)' }}>
                <div style={{ fontSize: 11, color: 'var(--ns-ink-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Fit</div>
                <div style={{ fontWeight: 700, marginTop: 4 }}>{product.fit}</div>
              </div>
              <div style={{ padding: 12, borderRadius: 8, background: '#fff', border: '1px solid var(--ns-border)' }}>
                <div style={{ fontSize: 11, color: 'var(--ns-ink-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Wash Care</div>
                <div style={{ fontWeight: 700, marginTop: 4 }}>{product.care}</div>
              </div>
              <div style={{ padding: 12, borderRadius: 8, background: '#fff', border: '1px solid var(--ns-border)' }}>
                <div style={{ fontSize: 11, color: 'var(--ns-ink-muted)', textTransform: 'uppercase', fontWeight: 700 }}>SKU Code</div>
                <div style={{ fontWeight: 700, marginTop: 4 }}>{product.sku}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="ns-section" style={{ borderTop: '1px solid var(--ns-border)', paddingTop: 32 }}>
        <h2 className="ns-section-title" style={{ marginBottom: 20 }}>
          Verified Customer Reviews ({reviews.length})
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {reviews.length === 0 ? (
              <div style={{ padding: 24, borderRadius: 12, background: '#fff', border: '1px solid var(--ns-border)', fontSize: 13, color: 'var(--ns-ink-muted)' }}>
                Be the first to review this Northern Star Men’s style!
              </div>
            ) : (
              reviews.map((r) => (
                <div key={r.id} style={{ padding: 18, borderRadius: 12, background: '#fff', border: '1px solid var(--ns-border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 800, fontSize: 13 }}>{r.title}</span>
                    <span style={{ background: 'var(--ns-success)', color: '#fff', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 800 }}>
                      {r.rating} ★
                    </span>
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--ns-ink-muted)', lineHeight: 1.6, margin: '8px 0' }}>{r.comment}</p>
                  <div style={{ fontSize: 11, color: 'var(--ns-ink-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle2 size={13} color="var(--ns-success)" />
                    <span>{r.authorName} • Verified Buyer</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleReviewSubmit}
            style={{ padding: 22, borderRadius: 12, background: '#fff', border: '1px solid var(--ns-border)', display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Write a Review
            </div>
            <div>
              <label className="ns-label">Your Name</label>
              <input className="ns-input" required value={revName} onChange={(e) => setRevName(e.target.value)} placeholder="Your name" />
            </div>
            <div>
              <label className="ns-label">Rating</label>
              <select className="ns-input" value={revRating} onChange={(e) => setRevRating(Number(e.target.value))}>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{n} Stars</option>
                ))}
              </select>
            </div>
            <div>
              <label className="ns-label">Headline</label>
              <input className="ns-input" required value={revTitle} onChange={(e) => setRevTitle(e.target.value)} placeholder="Great fit & fabric" />
            </div>
            <div>
              <label className="ns-label">Review</label>
              <textarea className="ns-input" rows={3} required value={revComment} onChange={(e) => setRevComment(e.target.value)} placeholder="Share fit, fabric weight, and sizing feedback..." />
            </div>
            <button type="submit" disabled={revBusy} className="ns-btn ns-btn-dark">
              {revBusy ? 'Posting...' : 'Submit Review'}
            </button>
          </form>
        </div>
      </section>

      {/* Related Styles */}
      {related.length > 0 && (
        <section className="ns-section">
          <div className="ns-section-head">
            <h2 className="ns-section-title">Similar Men’s Styles</h2>
          </div>
          <div className="ns-product-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Men's Size Chart Modal */}
      {showSizeChart && (
        <div className="ns-modal-backdrop" onClick={() => setShowSizeChart(false)}>
          <div className="ns-modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Men’s Size Guide (Inches)</h3>
              <button type="button" className="ns-icon-btn" onClick={() => setShowSizeChart(false)}>
                <X size={18} />
              </button>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--ns-border)', textAlign: 'left' }}>
                  <th style={{ padding: '8px 4px' }}>Size</th>
                  <th style={{ padding: '8px 4px' }}>Chest</th>
                  <th style={{ padding: '8px 4px' }}>Shoulder</th>
                  <th style={{ padding: '8px 4px' }}>Length</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['S', '38"', '17.0"', '27.5"'],
                  ['M', '40"', '17.8"', '28.5"'],
                  ['L', '42"', '18.5"', '29.5"'],
                  ['XL', '44"', '19.3"', '30.5"'],
                  ['XXL', '46"', '20.0"', '31.0"'],
                ].map((row) => (
                  <tr key={row[0]} style={{ borderBottom: '1px solid var(--ns-border)' }}>
                    {row.map((cell, i) => (
                      <td key={i} style={{ padding: '9px 4px', fontWeight: i === 0 ? 800 : 500 }}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ marginTop: 14, fontSize: 12, color: 'var(--ns-ink-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={14} color="var(--ns-success)" />
              Free 14-day size exchange if the fit isn’t exact.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
