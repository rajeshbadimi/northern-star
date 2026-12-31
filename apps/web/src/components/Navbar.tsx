'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Heart, Package, Search, ShieldCheck, ShoppingBag, Sparkles, User as UserIcon } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

const MENS_NAV = [
  { label: 'Topwear', category: 'Topwear' },
  { label: 'Outerwear', category: 'Outerwear' },
  { label: 'Ethnic & Festive', category: 'Ethnic & Festive' },
  { label: 'Bottomwear', category: 'Bottomwear' },
  { label: 'Footwear', category: 'Footwear' },
  { label: 'Accessories', category: 'Accessories' },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { bagCount, wishlist, user, searchQuery, setSearchQuery, setActiveDrawer, showToast } =
    useStore();

  const handleCategoryClick = (category: string) => {
    router.push(`/?category=${encodeURIComponent(category)}#catalog`);
  };

  return (
    <>
      <div className="ns-ribbon">
        <span className="ns-ribbon-highlight">★ NORTHERN STAR MEN’S WEAR • VISAKHAPATNAM</span>
        <span>Extra 20% OFF with code</span>
        <button
          type="button"
          className="ns-ribbon-code"
          onClick={() => {
            navigator.clipboard?.writeText('STAR20').catch(() => {});
            showToast('Coupon STAR20 copied — apply at Bag!');
          }}
        >
          STAR20
        </button>
        <span>
          • Call:{' '}
          <a href="tel:+918896888862" style={{ textDecoration: 'underline', fontWeight: 700 }}>
            8896888862
          </a>{' '}
          /{' '}
          <a href="tel:+917981524111" style={{ textDecoration: 'underline', fontWeight: 700 }}>
            7981524111
          </a>{' '}
          • IG:{' '}
          <a
            href="https://instagram.com/northerntarh"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#f5c97a', fontWeight: 700, textDecoration: 'underline' }}
          >
            @northerntarh
          </a>
        </span>
      </div>

      <header className="ns-header">
        <div className="ns-container ns-header-inner">
          <Link href="/" className="ns-logo" id="nav-logo">
            <span className="ns-logo-mark" aria-hidden="true">
              <Sparkles size={19} />
            </span>
            <div>
              <div className="ns-logo-title">NORTHERN STAR</div>
              <div className="ns-logo-sub">Men’s Fashion • Vizag</div>
            </div>
          </Link>

          <nav className="ns-nav" aria-label="Men's Departments">
            {MENS_NAV.map((item) => (
              <button
                key={item.category}
                type="button"
                className="ns-nav-link"
                onClick={() => handleCategoryClick(item.category)}
              >
                {item.label}
              </button>
            ))}
            <Link
              href="/studio"
              className={`ns-nav-link ${pathname === '/studio' ? 'active' : ''}`}
            >
              Studio <span className="ns-new-tag">NEW</span>
            </Link>
          </nav>

          <div className="ns-search-wrap">
            <Search size={16} className="ns-search-icon" />
            <input
              id="global-search"
              type="search"
              className="ns-search-input"
              placeholder="Search coats, kurtas, linen shirts, boots..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (pathname !== '/') router.push('/#catalog');
              }}
            />
          </div>

          <div className="ns-header-actions">
            <Link href="/orders" className="ns-icon-btn" title="Track Orders">
              <Package size={18} />
              <span>Orders</span>
            </Link>

            <Link href="/admin" className="ns-icon-btn" title="Seller / Admin Console">
              <ShieldCheck size={18} />
              <span>Admin</span>
            </Link>

            <button
              type="button"
              className="ns-icon-btn"
              onClick={() => setActiveDrawer('auth')}
              id="nav-profile-btn"
            >
              <UserIcon size={18} />
              <span>{user ? user.name.split(' ')[0] : 'Sign In'}</span>
            </button>

            <button
              type="button"
              className="ns-icon-btn"
              onClick={() => setActiveDrawer('wishlist')}
              id="nav-wishlist-btn"
            >
              <Heart size={18} />
              <span>Wishlist</span>
              {wishlist.length > 0 && <span className="ns-badge-count">{wishlist.length}</span>}
            </button>

            <button
              type="button"
              className="ns-icon-btn"
              onClick={() => setActiveDrawer('bag')}
              id="nav-bag-btn"
            >
              <ShoppingBag size={18} />
              <span>Bag</span>
              {bagCount > 0 && <span className="ns-badge-count">{bagCount}</span>}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
