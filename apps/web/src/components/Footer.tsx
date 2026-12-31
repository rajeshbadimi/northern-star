import Link from 'next/link';
import { Instagram, MapPin, MessageCircle, Phone, RefreshCw, ShieldCheck, Truck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="ns-footer">
      <div className="ns-container">
        <div className="ns-footer-grid">
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, letterSpacing: '0.2em', color: '#fff' }}>
              ★ NORTHERN STAR
            </div>
            <p style={{ fontSize: 13, lineHeight: 1.7, color: 'rgba(230,226,216,0.78)', marginTop: 12 }}>
              Dedicated Men’s Wear fashion destination — curated outerwear, European linen topwear,
              festive ethnic silhouettes, and handcrafted footwear from our flagship store in Visakhapatnam.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
              <a
                href="https://instagram.com/northerntarh"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 13px',
                  borderRadius: 8,
                  background: 'rgba(255,255,255,0.1)',
                  border: '1px solid rgba(245,201,122,0.35)',
                  color: '#f5c97a',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                <Instagram size={14} /> @northerntarh
              </a>
              <a
                href="https://wa.me/918896888862?text=Hi%20Northern%20Star%2C%20I%20would%20like%20to%20enquire%20about%20Men%27s%20Wear."
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 13px',
                  borderRadius: 8,
                  background: '#16a34a',
                  color: '#fff',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                <MessageCircle size={14} /> WhatsApp Us
              </a>
            </div>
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
            <div className="ns-footer-title">Visit &amp; Contact Us</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 11, fontSize: 13, color: 'rgba(230,226,216,0.84)' }}>
              <div style={{ display: 'flex', gap: 9, alignItems: 'flex-start', lineHeight: 1.55 }}>
                <MapPin size={16} color="#f5c97a" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  TSR Complex, Shop No. 47,<br />
                  Dwaraka Nagar, Visakhapatnam,<br />
                  Andhra Pradesh — 530004
                </span>
              </div>
              <div style={{ display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                <Phone size={15} color="#f5c97a" style={{ flexShrink: 0, marginTop: 3 }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <a href="tel:+918896888862" style={{ color: '#fff', fontWeight: 700 }}>+91 88968 88862</a>
                  <a href="tel:+917981524111" style={{ color: '#fff', fontWeight: 700 }}>+91 79815 24111</a>
                </div>
              </div>
              <a
                href="https://instagram.com/northerntarh"
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'flex', gap: 9, alignItems: 'center', color: '#f5c97a', fontWeight: 700 }}
              >
                <Instagram size={15} /> instagram.com/northerntarh
              </a>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 13 }}>
            <div className="ns-footer-title" style={{ marginBottom: 0 }}>Northern Star Promise</div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <ShieldCheck size={18} color="#f5c97a" style={{ flexShrink: 0 }} />
              <span><strong>100% Original</strong> quality-assured menswear labels.</span>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <RefreshCw size={18} color="#f5c97a" style={{ flexShrink: 0 }} />
              <span><strong>14-Day Easy Exchange</strong> &amp; in-store exchange in Vizag.</span>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <Truck size={18} color="#f5c97a" style={{ flexShrink: 0 }} />
              <span><strong>Express Delivery</strong> in Visakhapatnam &amp; Pan-India with COD &amp; UPI.</span>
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
            color: 'rgba(230,226,216,0.65)',
          }}
        >
          <span>© 2026 Northern Star Men’s Wear • Dwaraka Nagar, Visakhapatnam (530004)</span>
          <span>Instagram: @northerntarh • Call/WhatsApp: +91 88968 88862 / +91 79815 24111</span>
        </div>
      </div>
    </footer>
  );
}
