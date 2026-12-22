import Link from 'next/link';
import { ShieldCheck, Truck, RefreshCw } from 'lucide-react';

export function Footer() {
  return (
    <footer className="ns-footer">
      <div className="ns-container">
        <div className="ns-footer-grid">
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, letterSpacing: '0.2em', color: '#fff' }}>
              ★ NORTHERN STAR
            </div>
            <p style={{ fontSize: 13, lineHeight: 1.7, color: 'rgba(230,226,216,0.75)', marginTop: 12 }}>
              India’s dedicated Men’s Wear luxury &amp; contemporary fashion destination — curated
              outerwear, European linen topwear, festive ethnic silhouettes, and handcrafted footwear.
            </p>
          </div>

          <div>
            <div className="ns-footer-title">Men’s Departments</div>
            <ul className="ns-footer-list">
              <li><Link href="/?category=Outerwear#catalog">Outerwear &amp; Coats</Link></li>
              <li><Link href="/?category=Topwear#catalog">Shirts &amp; Overshirts</Link></li>
              <li><Link href="/?category=Ethnic%20%26%20Festive#catalog">Ethnic &amp; Festive</Link></li>
              <li><Link href="/?category=Bottomwear#catalog">Tailored Bottomwear</Link></li>
              <li><Link href="/?category=Footwear#catalog">Footwear &amp; Boots</Link></li>
              <li><Link href="/?category=Accessories#catalog">Watches &amp; Leather</Link></li>
            </ul>
          </div>

          <div>
            <div className="ns-footer-title">Customer Care</div>
            <ul className="ns-footer-list">
              <li><Link href="/studio">Northern Star Studio</Link></li>
              <li><Link href="/orders">Track Your Order</Link></li>
              <li><Link href="/checkout">Bag &amp; Express Checkout</Link></li>
              <li><Link href="/admin">Seller / Admin Portal</Link></li>
            </ul>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 13 }}>
            <div className="ns-footer-title" style={{ marginBottom: 0 }}>Northern Star Promise</div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <ShieldCheck size={18} color="#f5c97a" style={{ flexShrink: 0 }} />
              <span><strong>100% Original</strong> quality-assured menswear labels.</span>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <RefreshCw size={18} color="#f5c97a" style={{ flexShrink: 0 }} />
              <span><strong>14-Day Easy Exchange</strong> &amp; doorstep size swap.</span>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <Truck size={18} color="#f5c97a" style={{ flexShrink: 0 }} />
              <span><strong>Express Pan-India Shipping</strong> with COD &amp; UPI.</span>
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: 36,
            paddingTop: 20,
            borderTop: '1px solid rgba(255,255,255,0.12)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 12,
            fontSize: 12,
            color: 'rgba(230,226,216,0.6)',
          }}
        >
          <span>© 2026 Northern Star Men’s Fashion Pvt. Ltd. All rights reserved.</span>
          <span>Hostname: northernstar.in • Web + Android / iOS App</span>
        </div>
      </div>
    </footer>
  );
}
