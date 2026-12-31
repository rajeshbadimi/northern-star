import type { Metadata } from 'next';
import { Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { StoreProvider } from '@/context/StoreContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Drawers } from '@/components/Drawers';
import { FloatingSocialBar } from '@/components/FloatingSocialBar';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-playfair',
});

export const metadata: Metadata = {
  title: 'Northern Star — Exclusive Men’s Fashion, Outerwear, Ethnic & Footwear',
  description:
    'Shop curated Men’s Wear at Northern Star (TSR Complex, Dwaraka Nagar, Visakhapatnam) — tailored wool overcoats, suede bombers, silk Nehru jackets, linen shirts, and footwear.',
  manifest: '/manifest.webmanifest',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${playfair.variable}`}>
      <body>
        <StoreProvider>
          <Navbar />
          <main style={{ minHeight: '72vh' }}>{children}</main>
          <Footer />
          <Drawers />
          <FloatingSocialBar />
        </StoreProvider>
      </body>
    </html>
  );
}
