import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'http://3.26.77.22';

type Tab = 'home' | 'categories' | 'studio' | 'wishlist' | 'bag';

interface Product {
  id: string;
  slug: string;
  brand: string;
  title: string;
  category: string;
  price: number;
  mrp: number;
  rating: number;
  sizes: string[];
  image: string;
  description: string;
  fabric: string;
  fit: string;
}

interface BagItem {
  product: Product;
  size: string;
  qty: number;
}

const CATEGORIES = [
  'All',
  'Outerwear',
  'Topwear',
  'Ethnic & Festive',
  'Bottomwear',
  'Footwear',
  'Accessories',
];

function formatINR(v: number) {
  return `₹${Math.round(v).toLocaleString('en-IN')}`;
}

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [bag, setBag] = useState<BagItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState('M');

  const resolveImage = (path: string) =>
    path.startsWith('http') ? path : `${API_BASE.replace(/\/api$/, '')}${path}`;

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (category !== 'All') qs.set('category', category);
    if (search.trim()) qs.set('q', search.trim());
    fetch(`${API_BASE}/api/products?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [category, search]);

  const addToBag = (product: Product, size?: string) => {
    const chosenSize = size || product.sizes[0] || 'M';
    setBag((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id && i.size === chosenSize);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 };
        return copy;
      }
      return [...prev, { product, size: chosenSize, qty: 1 }];
    });
    Alert.alert('Added to Bag', `${product.brand} (${chosenSize}) added to Northern Star Bag.`);
  };

  const toggleWishlist = (product: Product) => {
    setWishlist((prev) =>
      prev.some((p) => p.id === product.id)
        ? prev.filter((p) => p.id !== product.id)
        : [product, ...prev]
    );
  };

  const placeOrder = async () => {
    if (bag.length === 0) return;
    try {
      const res = await fetch(`${API_BASE}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: 'Northern Star App Shopper',
          customerEmail: 'rajesh@northernstar.in',
          customerPhone: '+91 88968 88862',
          shippingAddress: {
            line1: 'TSR Complex, Shop No. 47, Dwaraka Nagar',
            city: 'Visakhapatnam',
            state: 'Andhra Pradesh',
            pincode: '530004',
          },
          items: bag.map((i) => ({
            productId: i.product.id,
            size: i.size,
            color: 'Signature',
            qty: i.qty,
          })),
          paymentMethod: 'UPI',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Checkout failed');
      setBag([]);
      Alert.alert(
        'Order Confirmed ★',
        `Order ${data.order.orderNumber} placed! Est. delivery: ${data.order.estimatedDelivery}`
      );
      setTab('home');
    } catch (err) {
      Alert.alert('Order Error', (err as Error).message);
    }
  };

  const bagSubtotal = bag.reduce((s, i) => s + i.product.price * i.qty, 0);
  const bagCount = bag.reduce((s, i) => s + i.qty, 0);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Top App Bar */}
      <View style={styles.header}>
        <View>
          <Text style={styles.logoTitle}>★ NORTHERN STAR</Text>
          <Text style={styles.logoSub}>MEN’S WEAR • VISAKHAPATNAM</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={() => setTab('wishlist')} style={styles.badgeBtn}>
            <Text style={styles.badgeBtnText}>♡ {wishlist.length}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setTab('bag')} style={[styles.badgeBtn, styles.accentBtn]}>
            <Text style={styles.accentBtnText}>🛍 {bagCount}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 28 }}>
        {tab === 'home' && (
          <>
            <TextInput
              style={styles.searchInput}
              placeholder="Search Men's coats, kurtas, sneakers..."
              placeholderTextColor="#6b7280"
              value={search}
              onChangeText={setSearch}
            />

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRow}>
              {CATEGORIES.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setCategory(c)}
                  style={[styles.catPill, category === c && styles.catPillActive]}
                >
                  <Text style={[styles.catPillText, category === c && styles.catPillTextActive]}>
                    {c}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.heroCard}>
              <Text style={styles.heroKicker}>WINTER LUXE ’26 • MEN’S EXCLUSIVE</Text>
              <Text style={styles.heroTitle}>Tailored Outerwear &amp; Festive Silk</Text>
              <Text style={styles.heroSub}>Extra 20% OFF with code STAR20 • Dwaraka Nagar, Vizag</Text>
            </View>

            {loading ? (
              <ActivityIndicator size="large" color="#d91b42" style={{ marginTop: 32 }} />
            ) : (
              <View style={styles.grid}>
                {products.map((p) => {
                  const disc = Math.round(((p.mrp - p.price) / p.mrp) * 100);
                  const wished = wishlist.some((w) => w.id === p.id);
                  return (
                    <TouchableOpacity
                      key={p.id}
                      style={styles.card}
                      onPress={() => {
                        setSelectedProduct(p);
                        setSelectedSize(p.sizes[0] || 'M');
                      }}
                    >
                      <Image source={{ uri: resolveImage(p.image) }} style={styles.cardImg} />
                      <TouchableOpacity
                        style={styles.wishPill}
                        onPress={() => toggleWishlist(p)}
                      >
                        <Text style={{ color: wished ? '#d91b42' : '#111521', fontWeight: '700' }}>
                          {wished ? '♥' : '♡'}
                        </Text>
                      </TouchableOpacity>
                      <View style={styles.cardBody}>
                        <Text style={styles.brandText} numberOfLines={1}>{p.brand}</Text>
                        <Text style={styles.titleText} numberOfLines={1}>{p.title}</Text>
                        <View style={styles.priceRow}>
                          <Text style={styles.priceText}>{formatINR(p.price)}</Text>
                          <Text style={styles.offText}>{disc}% OFF</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </>
        )}

        {tab === 'categories' && (
          <View style={{ gap: 10 }}>
            <Text style={styles.sectionHeading}>Men’s Departments</Text>
            {CATEGORIES.filter((c) => c !== 'All').map((c) => (
              <TouchableOpacity
                key={c}
                style={styles.listTile}
                onPress={() => {
                  setCategory(c);
                  setTab('home');
                }}
              >
                <Text style={styles.listTileTitle}>{c}</Text>
                <Text style={styles.offText}>Up to 55% OFF ›</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {tab === 'studio' && (
          <View style={{ gap: 14 }}>
            <Text style={styles.sectionHeading}>Northern Star Men’s Studio</Text>
            <View style={styles.heroCard}>
              <Text style={styles.heroKicker}>CURATED LOOKBOOK</Text>
              <Text style={styles.heroTitle}>The Winter Boardroom &amp; Festive Edits</Text>
              <Text style={styles.heroSub}>Tap any product on Home to pair outerwear, ethnic Nehru jackets, and Chelsea boots.</Text>
            </View>
            <View style={styles.summaryBox}>
              <Text style={styles.brandText}>VISIT OUR VISAKHAPATNAM STORE</Text>
              <Text style={styles.metaText}>
                TSR Complex, Shop No. 47, Dwaraka Nagar, Visakhapatnam, Andhra Pradesh — 530004
              </Text>
              <Text style={[styles.metaText, { fontWeight: '700', color: '#111521' }]}>
                Phone / WhatsApp: +91 88968 88862 / +91 79815 24111
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                <TouchableOpacity
                  style={[styles.primaryBtn, { flex: 1, backgroundColor: '#16a34a', paddingVertical: 10 }]}
                  onPress={() => Linking.openURL('https://wa.me/918896888862')}
                >
                  <Text style={styles.primaryBtnText}>WhatsApp</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.primaryBtn, { flex: 1, backgroundColor: '#111521', paddingVertical: 10 }]}
                  onPress={() => Linking.openURL('https://instagram.com/northerntarh')}
                >
                  <Text style={styles.primaryBtnText}>@northerntarh</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {tab === 'wishlist' && (
          <View style={{ gap: 12 }}>
            <Text style={styles.sectionHeading}>Saved Wishlist ({wishlist.length})</Text>
            {wishlist.length === 0 ? (
              <Text style={styles.emptyText}>Tap ♡ on any Men’s style to save it here.</Text>
            ) : (
              wishlist.map((p) => (
                <View key={p.id} style={styles.rowCard}>
                  <Image source={{ uri: resolveImage(p.image) }} style={styles.thumb} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.brandText}>{p.brand}</Text>
                    <Text style={styles.titleText}>{p.title}</Text>
                    <Text style={styles.priceText}>{formatINR(p.price)}</Text>
                    <TouchableOpacity
                      style={[styles.primaryBtn, { marginTop: 8, paddingVertical: 8 }]}
                      onPress={() => addToBag(p)}
                    >
                      <Text style={styles.primaryBtnText}>Move to Bag</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {tab === 'bag' && (
          <View style={{ gap: 12 }}>
            <Text style={styles.sectionHeading}>Shopping Bag ({bagCount})</Text>
            {bag.length === 0 ? (
              <Text style={styles.emptyText}>Your Northern Star Bag is empty.</Text>
            ) : (
              <>
                {bag.map((item) => (
                  <View key={`${item.product.id}-${item.size}`} style={styles.rowCard}>
                    <Image source={{ uri: resolveImage(item.product.image) }} style={styles.thumb} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.brandText}>{item.product.brand}</Text>
                      <Text style={styles.titleText}>{item.product.title}</Text>
                      <Text style={styles.metaText}>
                        Size: {item.size} × {item.qty} • {formatINR(item.product.price * item.qty)}
                      </Text>
                    </View>
                  </View>
                ))}
                <View style={styles.summaryBox}>
                  <Text style={styles.brandText}>Total Payable: {formatINR(bagSubtotal)}</Text>
                  <TouchableOpacity style={[styles.primaryBtn, { marginTop: 12 }]} onPress={placeOrder}>
                    <Text style={styles.primaryBtnText}>Place Express Order (UPI)</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        )}
      </ScrollView>

      {/* Bottom Tab Navigation */}
      <View style={styles.bottomNav}>
        {(
          [
            ['home', '★ Home'],
            ['categories', '⊞ Shop'],
            ['studio', '✦ Studio'],
            ['wishlist', '♡ Saved'],
            ['bag', `🛍 Bag (${bagCount})`],
          ] as Array<[Tab, string]>
        ).map(([key, label]) => (
          <TouchableOpacity key={key} onPress={() => setTab(key)} style={styles.navItem}>
            <Text style={[styles.navText, tab === key && styles.navTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Product Detail Modal */}
      <Modal visible={Boolean(selectedProduct)} animationType="slide" onRequestClose={() => setSelectedProduct(null)}>
        {selectedProduct && (
          <SafeAreaView style={styles.container}>
            <View style={styles.header}>
              <Text style={styles.brandText}>{selectedProduct.brand}</Text>
              <TouchableOpacity onPress={() => setSelectedProduct(null)}>
                <Text style={{ fontWeight: '800', fontSize: 16 }}>✕ Close</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 32 }}>
              <Image
                source={{ uri: resolveImage(selectedProduct.image) }}
                style={{ width: '100%', height: 380, borderRadius: 14, marginBottom: 14 }}
              />
              <Text style={styles.sectionHeading}>{selectedProduct.title}</Text>
              <Text style={[styles.priceText, { fontSize: 22, marginVertical: 6 }]}>
                {formatINR(selectedProduct.price)}
              </Text>
              <Text style={styles.metaText}>{selectedProduct.description}</Text>

              <Text style={[styles.brandText, { marginTop: 16, marginBottom: 8 }]}>SELECT SIZE</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {selectedProduct.sizes.map((sz) => (
                  <TouchableOpacity
                    key={sz}
                    onPress={() => setSelectedSize(sz)}
                    style={[styles.catPill, selectedSize === sz && styles.catPillActive]}
                  >
                    <Text style={[styles.catPillText, selectedSize === sz && styles.catPillTextActive]}>
                      {sz}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={[styles.primaryBtn, { marginTop: 22 }]}
                onPress={() => {
                  addToBag(selectedProduct, selectedSize);
                  setSelectedProduct(null);
                }}
              >
                <Text style={styles.primaryBtnText}>ADD TO NORTHERN STAR BAG</Text>
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#faf9f6' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e6e2d8',
  },
  logoTitle: { fontSize: 15, fontWeight: '800', letterSpacing: 2, color: '#111521' },
  logoSub: { fontSize: 10, fontWeight: '700', letterSpacing: 2, color: '#5a6070' },
  headerActions: { flexDirection: 'row', gap: 8 },
  badgeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e6e2d8',
  },
  badgeBtnText: { fontSize: 12, fontWeight: '700', color: '#111521' },
  accentBtn: { backgroundColor: '#d91b42', borderColor: '#d91b42' },
  accentBtnText: { fontSize: 12, fontWeight: '800', color: '#ffffff' },
  body: { flex: 1, paddingHorizontal: 14, paddingTop: 12 },
  searchInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e6e2d8',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    marginBottom: 12,
  },
  pillRow: { marginBottom: 14 },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d4cfc2',
    marginRight: 8,
  },
  catPillActive: { backgroundColor: '#111521', borderColor: '#111521' },
  catPillText: { fontSize: 12, fontWeight: '700', color: '#111521' },
  catPillTextActive: { color: '#ffffff' },
  heroCard: {
    backgroundColor: '#111521',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
  },
  heroKicker: { fontSize: 10, fontWeight: '800', letterSpacing: 1.8, color: '#f5c97a' },
  heroTitle: { fontSize: 21, fontWeight: '800', color: '#ffffff', marginTop: 6 },
  heroSub: { fontSize: 12, color: '#d6d3cb', marginTop: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  card: {
    width: '48%',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e6e2d8',
    overflow: 'hidden',
  },
  cardImg: { width: '100%', height: 200, resizeMode: 'cover' },
  wishPill: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { padding: 10 },
  brandText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, color: '#111521' },
  titleText: { fontSize: 12, color: '#5a6070', marginTop: 2 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  priceText: { fontSize: 14, fontWeight: '800', color: '#111521' },
  offText: { fontSize: 11, fontWeight: '800', color: '#d91b42' },
  sectionHeading: { fontSize: 18, fontWeight: '800', color: '#111521', marginBottom: 8 },
  listTile: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e6e2d8',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listTileTitle: { fontSize: 14, fontWeight: '700', color: '#111521' },
  rowCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e6e2d8',
    borderRadius: 12,
    padding: 12,
  },
  thumb: { width: 64, height: 82, borderRadius: 8 },
  metaText: { fontSize: 12, color: '#5a6070', marginTop: 4, lineHeight: 18 },
  summaryBox: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e6e2d8',
    borderRadius: 12,
    padding: 16,
    marginTop: 6,
  },
  primaryBtn: {
    backgroundColor: '#d91b42',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 13, letterSpacing: 0.8 },
  emptyText: { textAlign: 'center', color: '#5a6070', marginTop: 32, fontSize: 13 },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e6e2d8',
    paddingVertical: 10,
  },
  navItem: { flex: 1, alignItems: 'center' },
  navText: { fontSize: 11, fontWeight: '700', color: '#5a6070' },
  navTextActive: { color: '#d91b42' },
});
