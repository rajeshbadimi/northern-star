'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, SlidersHorizontal, Zap } from 'lucide-react';
import { api, formatINR } from '@/lib/api';
import { HeroBanner, Product, StoreMeta } from '@/lib/types';
import { ProductCard } from '@/components/ProductCard';
import { useStore } from '@/context/StoreContext';

const CATEGORY_CARDS = [
  { id: 'Outerwear', label: 'Outerwear & Coats', offer: '45–55% OFF', image: '/images/prod-overcoat.jpg' },
  { id: 'Topwear', label: 'Shirts & Linen', offer: 'Flat 50% OFF', image: '/images/prod-linen-shirt.jpg' },
  { id: 'Ethnic & Festive', label: 'Ethnic & Festive', offer: 'Up to 55% OFF', image: '/images/prod-nehru-jacket.jpg' },
  { id: 'Bottomwear', label: 'Tailored Trousers', offer: 'Min 40% OFF', image: '/images/prod-tailored-trousers.jpg' },
  { id: 'Footwear', label: 'Sneakers & Boots', offer: 'From ₹2,499', image: '/images/prod-sneakers-teal.jpg' },
  { id: 'Accessories', label: 'Watches & Bags', offer: 'Luxe Drop', image: '/images/prod-messenger-bag.jpg' },
];

const ALL_SIZES = ['S', 'M', 'L', 'XL', 'XXL', '30', '32', '34', '36', 'UK 8', 'UK 9', 'UK 10', 'ONE SIZE'];

function StorefrontContent() {
  const searchParams = useSearchParams();
  const { searchQuery, setSearchQuery, showToast } = useStore();

  const [meta, setMeta] = useState<StoreMeta | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [heroIdx, setHeroIdx] = useState(0);

  // Filters
  const [category, setCategory] = useState('All');
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedSize, setSelectedSize] = useState('');
  const [maxPrice, setMaxPrice] = useState(10000);
  const [minDiscount, setMinDiscount] = useState(0);
  const [sort, setSort] = useState('recommended');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Flash countdown
  const [secondsLeft, setSecondsLeft] = useState(4 * 3600 + 18 * 60 + 42);

  useEffect(() => {
    const catParam = searchParams.get('category');
    if (catParam) setCategory(catParam);
  }, [searchParams]);

  useEffect(() => {
    api.getMeta().then(setMeta).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 4 * 3600));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      setHeroIdx((i) => (i + 1) % 3);
    }, 6500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getProducts({
        category,
        brand: selectedBrands.length > 0 ? selectedBrands.join(',') : undefined,
        size: selectedSize || undefined,
        maxPrice,
        minDiscount: minDiscount > 0 ? minDiscount : undefined,
        q: searchQuery || undefined,
        sort,
      })
      .then((res) => {
        if (!cancelled) setProducts(res.products);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [category, selectedBrands, selectedSize, maxPrice, minDiscount, searchQuery, sort]);

  const banners: HeroBanner[] = meta?.heroBanners || [
    {
      id: 'winter-luxe',
      tag: 'WINTER LUXE ’26 • MEN’S EXCLUSIVE',
      title: 'TAILORED LAYERS & ARCHITECTURAL OUTERWEAR',
      subtitle:
        'Italian wool-blend overcoats, brushed suede bombers, and fine merino knits crafted exclusively for modern menswear.',
      offer: 'UP TO 55% OFF',
      cta: 'Shop Outerwear',
      filterCategory: 'Outerwear',
      image: '/images/hero-winter.jpg',
    },
  ];
  const activeHero = banners[heroIdx % banners.length];

  const toggleBrand = (b: string) => {
    setSelectedBrands((prev) =>
      prev.includes(b) ? prev.filter((item) => item !== b) : [...prev, b]
    );
  };

  const resetFilters = () => {
    setCategory('All');
    setSelectedBrands([]);
    setSelectedSize('');
    setMaxPrice(10000);
    setMinDiscount(0);
    setSort('recommended');
    setSearchQuery('');
  };

  const hrs = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const mins = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="ns-container" style={{ paddingTop: 22, paddingBottom: 24 }}>
      {/* Editorial Hero Carousel */}
      <section className="ns-hero" aria-label="Featured Men's Wear Collections">
        <img src={activeHero.image} alt={activeHero.title} className="ns-hero-bg" />
        <div className="ns-hero-scrim" />
        <div className="ns-hero-content">
          <div className="ns-hero-kicker">{activeHero.tag}</div>
          <h1 className="ns-hero-title">{activeHero.title}</h1>
          <p className="ns-hero-sub">{activeHero.subtitle}</p>
          <div className="ns-hero-cta-row">
            <button
              type="button"
              className="ns-btn ns-btn-primary"
              onClick={() => {
                setCategory(activeHero.filterCategory);
                document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              {activeHero.cta} →
            </button>
            <span className="ns-hero-offer">{activeHero.offer}</span>
          </div>
        </div>

        <div className="ns-hero-controls">
          <div className="ns-hero-dots">
            {banners.map((b, idx) => (
              <button
                key={b.id}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                className={`ns-hero-dot ${idx === heroIdx % banners.length ? 'active' : ''}`}
                onClick={() => setHeroIdx(idx)}
              />
            ))}
          </div>
          <div className="ns-hero-arrows">
            <button
              type="button"
              className="ns-circle-btn"
              aria-label="Previous slide"
              onClick={() => setHeroIdx((i) => (i - 1 + banners.length) % banners.length)}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="ns-circle-btn"
              aria-label="Next slide"
              onClick={() => setHeroIdx((i) => (i + 1) % banners.length)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* Flash Drop + Star Club Coupon Bar */}
      <section className="ns-promo-grid" style={{ marginTop: 22 }}>
        <div className="ns-promo-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span
              style={{
                background: 'rgba(217,27,66,0.1)',
                color: 'var(--ns-accent)',
                padding: '7px 10px',
                borderRadius: 8,
                fontSize: 11,
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Zap size={14} /> CRAZY DEALS
            </span>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800 }}>Men’s Winter &amp; Festive Flash Drop — Min 50% OFF</div>
              <div style={{ fontSize: 12, color: 'var(--ns-ink-muted)' }}>
                Handpicked wool coats, silk Nehru jackets &amp; knit runners
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="ns-timer-box">
              {hrs}h : {mins}m : {secs}s
            </span>
            <button
              type="button"
              className="ns-btn ns-btn-primary ns-btn-sm"
              onClick={() => {
                setMinDiscount(50);
                document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Shop 50%+
            </button>
          </div>
        </div>

        <div className="ns-promo-card">
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--ns-gold)', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              Star Insider Exclusive
            </div>
            <div style={{ fontSize: 14, fontWeight: 800, marginTop: 2 }}>Flat ₹500 OFF First Order</div>
            <div style={{ fontSize: 12, color: 'var(--ns-ink-muted)' }}>
              Use code <strong style={{ color: 'var(--ns-ink)' }}>FIRST500</strong> above ₹1,999
            </div>
          </div>
          <button
            type="button"
            className="ns-btn ns-btn-outline ns-btn-sm"
            onClick={() => {
              navigator.clipboard?.writeText('FIRST500').catch(() => {});
              showToast('Copied code FIRST500');
            }}
          >
            Copy Code
          </button>
        </div>
      </section>

      {/* Shop by Men's Category */}
      <section className="ns-section">
        <div className="ns-section-head">
          <h2 className="ns-section-title">Shop Men’s Categories</h2>
          <button
            type="button"
            onClick={resetFilters}
            style={{ background: 'none', border: 0, color: 'var(--ns-accent)', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}
          >
            View All Men’s Wear →
          </button>
        </div>
        <div className="ns-cat-grid">
          {CATEGORY_CARDS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`ns-cat-card ${category === c.id ? 'active' : ''}`}
              onClick={() => {
                setCategory(c.id);
                document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              <div className="ns-cat-thumb">
                <img src={c.image} alt={c.label} />
              </div>
              <div className="ns-cat-label">{c.label}</div>
              <div className="ns-cat-offer">{c.offer}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Medal Worthy Brands */}
      <section className="ns-section">
        <div className="ns-section-head">
          <h2 className="ns-section-title">Medal Worthy Men’s Labels</h2>
          <span className="ns-section-sub">Tap any label to filter the catalog below</span>
        </div>
        <div className="ns-brand-grid">
          {(meta?.brands || ['NORTHERN STUDIO', 'URBAN DRIFT', 'KALA HERITAGE', 'STRIDE LAB', 'VELVET LOOM', 'CHRONO NORTH']).map((b) => {
            const active = selectedBrands.includes(b);
            return (
              <button
                key={b}
                type="button"
                className={`ns-brand-tile ${active ? 'active' : ''}`}
                onClick={() => {
                  toggleBrand(b);
                  document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <div className="ns-brand-name">{b}</div>
                <div className="ns-brand-deal">Min. 45% Off</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Filterable Catalog */}
      <section id="catalog" className="ns-section" style={{ paddingTop: 22, borderTop: '1px solid var(--ns-border)' }}>
        <div className="ns-section-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <h2 className="ns-section-title">
              {category === 'All' ? 'All Men’s Wear' : `Men’s ${category}`}
            </h2>
            <span className="ns-section-sub">— {products.length} styles</span>
            {(category !== 'All' || selectedBrands.length > 0 || selectedSize || minDiscount > 0 || maxPrice < 10000 || searchQuery) && (
              <button
                type="button"
                className="ns-btn ns-btn-outline ns-btn-sm"
                onClick={resetFilters}
              >
                Clear All Filters ✕
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="ns-btn ns-btn-outline ns-btn-sm"
              onClick={() => setShowMobileFilters((v) => !v)}
              style={{ display: 'inline-flex' }}
            >
              <SlidersHorizontal size={14} /> Filters
            </button>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 12,
                background: 'var(--ns-surface)',
                border: '1px solid var(--ns-border-strong)',
                borderRadius: 8,
                padding: '7px 12px',
              }}
            >
              <span style={{ color: 'var(--ns-ink-muted)', fontWeight: 600 }}>Sort:</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                style={{ border: 0, background: 'transparent', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}
              >
                <option value="recommended">Recommended</option>
                <option value="newest">What’s New</option>
                <option value="discount">Better Discount</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Customer Rating</option>
              </select>
            </label>
          </div>
        </div>

        <div className="ns-catalog-layout">
          {/* Left Faceted Filters */}
          <aside className="ns-filters" style={{ display: showMobileFilters ? 'block' : undefined }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase' }}>
                Filters
              </span>
              <button
                type="button"
                onClick={resetFilters}
                style={{ background: 'none', border: 0, color: 'var(--ns-accent)', fontSize: 11, fontWeight: 800, cursor: 'pointer', textTransform: 'uppercase' }}
              >
                Reset
              </button>
            </div>

            <div className="ns-filter-group">
              <div className="ns-filter-title">Category</div>
              {['All', 'Outerwear', 'Topwear', 'Ethnic & Festive', 'Bottomwear', 'Footwear', 'Accessories'].map((c) => (
                <label key={c} className="ns-check-row">
                  <input type="radio" name="cat" checked={category === c} onChange={() => setCategory(c)} />
                  <span style={{ fontWeight: category === c ? 700 : 500 }}>{c}</span>
                </label>
              ))}
            </div>

            <div className="ns-filter-group">
              <div className="ns-filter-title">Brands</div>
              {(meta?.brands || ['NORTHERN STUDIO', 'URBAN DRIFT', 'KALA HERITAGE', 'STRIDE LAB', 'VELVET LOOM', 'CHRONO NORTH']).map((b) => (
                <label key={b} className="ns-check-row">
                  <input type="checkbox" checked={selectedBrands.includes(b)} onChange={() => toggleBrand(b)} />
                  <span>{b}</span>
                </label>
              ))}
            </div>

            <div className="ns-filter-group">
              <div className="ns-filter-title">Size</div>
              <div className="ns-size-pills">
                {ALL_SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    className={`ns-size-pill ${selectedSize === sz ? 'active' : ''}`}
                    onClick={() => setSelectedSize((prev) => (prev === sz ? '' : sz))}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="ns-filter-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span className="ns-filter-title" style={{ marginBottom: 0 }}>Max Price</span>
                <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--ns-accent)' }}>{formatINR(maxPrice)}</span>
              </div>
              <input
                type="range"
                min={1000}
                max={10000}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--ns-accent)' }}
              />
            </div>

            <div className="ns-filter-group">
              <div className="ns-filter-title">Discount</div>
              {[0, 40, 50, 53].map((d) => (
                <label key={d} className="ns-check-row">
                  <input type="radio" name="disc" checked={minDiscount === d} onChange={() => setMinDiscount(d)} />
                  <span>{d === 0 ? 'All Offers' : `${d}% and above`}</span>
                </label>
              ))}
            </div>
          </aside>

          {/* Product Grid */}
          <div>
            {loading ? (
              <div className="ns-product-grid">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    style={{
                      height: 410,
                      borderRadius: 12,
                      background: 'var(--ns-surface-muted)',
                      border: '1px solid var(--ns-border)',
                    }}
                  />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div
                style={{
                  background: 'var(--ns-surface)',
                  border: '1px solid var(--ns-border)',
                  borderRadius: 14,
                  padding: '54px 24px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 17, fontWeight: 800 }}>No matching Men’s Wear styles</div>
                <p style={{ fontSize: 13, color: 'var(--ns-ink-muted)', margin: '8px 0 18px' }}>
                  Try clearing a filter or searching another garment category.
                </p>
                <button type="button" className="ns-btn ns-btn-primary" onClick={resetFilters}>
                  Show All Styles
                </button>
              </div>
            ) : (
              <div className="ns-product-grid">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="ns-container" style={{ padding: 48 }}>Loading Northern Star...</div>}>
      <StorefrontContent />
    </Suspense>
  );
}
