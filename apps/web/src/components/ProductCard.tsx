'use client';

import Link from 'next/link';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { formatINR, getDiscountPct } from '@/lib/api';
import { Product } from '@/lib/types';
import { useStore } from '@/context/StoreContext';

export function ProductCard({ product }: { product: Product }) {
  const { addToBag, toggleWishlist, isWishlisted } = useStore();
  const wished = isWishlisted(product.id);
  const disc = getDiscountPct(product.price, product.mrp);

  return (
    <article className="ns-card">
      <div className="ns-card-media">
        <Link href={`/product/${product.slug}`} aria-label={product.title}>
          <img src={product.image} alt={product.title} loading="lazy" />
        </Link>
        {product.badge && <span className="ns-card-badge">{product.badge}</span>}
        <button
          type="button"
          className={`ns-wish-btn ${wished ? 'wished' : ''}`}
          onClick={() => toggleWishlist(product)}
          aria-label="Toggle wishlist"
        >
          <Heart size={16} fill={wished ? 'currentColor' : 'none'} />
        </button>
        <div className="ns-rating-pill">
          <span>{product.rating.toFixed(1)}</span>
          <Star size={11} fill="#0d8a55" color="#0d8a55" />
          <span style={{ color: 'var(--ns-ink-muted)', fontWeight: 600 }}>
            | {product.reviewCount >= 1000 ? `${(product.reviewCount / 1000).toFixed(1)}k` : product.reviewCount}
          </span>
        </div>
      </div>

      <div className="ns-card-body">
        <div>
          <div className="ns-card-brand">{product.brand}</div>
          <Link href={`/product/${product.slug}`}>
            <div className="ns-card-title">{product.title}</div>
          </Link>
          <div className="ns-price-row">
            <span className="ns-price-now">{formatINR(product.price)}</span>
            <span className="ns-price-mrp">{formatINR(product.mrp)}</span>
            {disc > 0 && <span className="ns-price-off">({disc}% OFF)</span>}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="ns-btn ns-btn-primary ns-btn-sm"
            style={{ flex: 1 }}
            onClick={() => addToBag(product, product.sizes[Math.min(1, product.sizes.length - 1)])}
          >
            <ShoppingBag size={13} /> Add to Bag
          </button>
          <Link href={`/product/${product.slug}`} className="ns-btn ns-btn-outline ns-btn-sm">
            View
          </Link>
        </div>
      </div>
    </article>
  );
}
