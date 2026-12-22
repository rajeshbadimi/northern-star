'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { BagItem, Product, User } from '@/lib/types';

type DrawerType = 'bag' | 'wishlist' | 'auth' | null;

interface StoreContextValue {
  bag: BagItem[];
  wishlist: Product[];
  user: User | null;
  activeDrawer: DrawerType;
  couponCode: string;
  couponDiscount: number;
  searchQuery: string;
  toast: string | null;
  setSearchQuery: (q: string) => void;
  setActiveDrawer: (d: DrawerType) => void;
  addToBag: (product: Product, size: string, color?: string) => void;
  updateBagQty: (productId: string, size: string, color: string, delta: number) => void;
  removeFromBag: (productId: string, size: string, color: string) => void;
  clearBag: () => void;
  toggleWishlist: (product: Product) => void;
  isWishlisted: (productId: string) => boolean;
  applyCoupon: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
  setAuthSession: (token: string, user: User) => void;
  logout: () => void;
  showToast: (msg: string) => void;
  bagCount: number;
  bagSubtotal: number;
  bagTotalMrp: number;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [bag, setBag] = useState<BagItem[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [activeDrawer, setActiveDrawer] = useState<DrawerType>(null);
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  useEffect(() => {
    try {
      const savedBag = localStorage.getItem('ns_bag');
      const savedWish = localStorage.getItem('ns_wishlist');
      const savedUser = localStorage.getItem('ns_user');
      if (savedBag) setBag(JSON.parse(savedBag));
      if (savedWish) setWishlist(JSON.parse(savedWish));
      if (savedUser) setUser(JSON.parse(savedUser));
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem('ns_bag', JSON.stringify(bag));
  }, [bag, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem('ns_wishlist', JSON.stringify(wishlist));
  }, [wishlist, hydrated]);

  const bagSubtotal = bag.reduce((sum, item) => sum + item.product.price * item.qty, 0);
  const bagTotalMrp = bag.reduce((sum, item) => sum + item.product.mrp * item.qty, 0);
  const bagCount = bag.reduce((sum, item) => sum + item.qty, 0);

  const addToBag = useCallback(
    (product: Product, size: string, color?: string) => {
      const chosenColor = color || product.colors[0]?.name || 'Standard';
      setBag((prev) => {
        const idx = prev.findIndex(
          (i) => i.product.id === product.id && i.size === size && i.color === chosenColor
        );
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], qty: Math.min(10, copy[idx].qty + 1) };
          return copy;
        }
        return [...prev, { product, size, color: chosenColor, qty: 1 }];
      });
      showToast(`Added ${product.brand} (${size}) to Bag`);
    },
    [showToast]
  );

  const updateBagQty = useCallback(
    (productId: string, size: string, color: string, delta: number) => {
      setBag((prev) =>
        prev
          .map((item) =>
            item.product.id === productId && item.size === size && item.color === color
              ? { ...item, qty: item.qty + delta }
              : item
          )
          .filter((item) => item.qty > 0)
      );
    },
    []
  );

  const removeFromBag = useCallback((productId: string, size: string, color: string) => {
    setBag((prev) =>
      prev.filter(
        (item) => !(item.product.id === productId && item.size === size && item.color === color)
      )
    );
  }, []);

  const clearBag = useCallback(() => {
    setBag([]);
    setCouponCode('');
    setCouponDiscount(0);
  }, []);

  const toggleWishlist = useCallback(
    (product: Product) => {
      setWishlist((prev) => {
        const exists = prev.some((p) => p.id === product.id);
        if (exists) {
          showToast('Removed from Wishlist');
          return prev.filter((p) => p.id !== product.id);
        }
        showToast('Saved to Wishlist');
        return [product, ...prev];
      });
    },
    [showToast]
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlist.some((p) => p.id === productId),
    [wishlist]
  );

  const applyCoupon = useCallback(
    async (code: string) => {
      try {
        const res = await api.validateCoupon(code, bagSubtotal);
        setCouponCode(res.coupon.code);
        setCouponDiscount(res.discount);
        showToast(res.message);
        return { ok: true, message: res.message };
      } catch (err) {
        setCouponCode('');
        setCouponDiscount(0);
        const msg = (err as Error).message;
        showToast(msg);
        return { ok: false, message: msg };
      }
    },
    [bagSubtotal, showToast]
  );

  const removeCoupon = useCallback(() => {
    setCouponCode('');
    setCouponDiscount(0);
    showToast('Coupon removed');
  }, [showToast]);

  const setAuthSession = useCallback(
    (token: string, u: User) => {
      localStorage.setItem('ns_token', token);
      localStorage.setItem('ns_user', JSON.stringify(u));
      setUser(u);
      setActiveDrawer(null);
      showToast(`Welcome back, ${u.name}`);
    },
    [showToast]
  );

  const logout = useCallback(() => {
    localStorage.removeItem('ns_token');
    localStorage.removeItem('ns_user');
    setUser(null);
    showToast('Signed out');
  }, [showToast]);

  return (
    <StoreContext.Provider
      value={{
        bag,
        wishlist,
        user,
        activeDrawer,
        couponCode,
        couponDiscount,
        searchQuery,
        toast,
        setSearchQuery,
        setActiveDrawer,
        addToBag,
        updateBagQty,
        removeFromBag,
        clearBag,
        toggleWishlist,
        isWishlisted,
        applyCoupon,
        removeCoupon,
        setAuthSession,
        logout,
        showToast,
        bagCount,
        bagSubtotal,
        bagTotalMrp,
      }}
    >
      {children}
      {toast && <div className="ns-toast">{toast}</div>}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
