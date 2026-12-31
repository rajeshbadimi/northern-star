'use client';

import { Instagram, MessageCircle } from 'lucide-react';

export function FloatingSocialBar() {
  return (
    <div
      style={{
        position: 'fixed',
        right: 18,
        bottom: 18,
        zIndex: 45,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <a
        href="https://instagram.com/northerntarh"
        target="_blank"
        rel="noopener noreferrer"
        title="Follow @northerntarh on Instagram"
        aria-label="Follow Northern Star on Instagram"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 7,
          padding: '10px 14px',
          borderRadius: 999,
          background: '#111521',
          color: '#f5c97a',
          border: '1px solid rgba(245,201,122,0.45)',
          boxShadow: '0 8px 24px rgba(17,21,33,0.22)',
          fontSize: 12,
          fontWeight: 800,
        }}
      >
        <Instagram size={16} /> @northerntarh
      </a>
      <a
        href="https://wa.me/918896888862?text=Hi%20Northern%20Star%2C%20I%20saw%20your%20Men%27s%20Wear%20store%20online."
        target="_blank"
        rel="noopener noreferrer"
        title="Chat on WhatsApp (+91 88968 88862)"
        aria-label="Chat with Northern Star on WhatsApp"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 7,
          padding: '10px 14px',
          borderRadius: 999,
          background: '#16a34a',
          color: '#ffffff',
          boxShadow: '0 8px 24px rgba(22,163,74,0.32)',
          fontSize: 12,
          fontWeight: 800,
        }}
      >
        <MessageCircle size={16} /> WhatsApp Order
      </a>
    </div>
  );
}
