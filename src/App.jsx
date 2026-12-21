// App Component:
// The main root application component for the Munthings website.
// Renders the separate /admin portal when URL is '/admin',
// or the storefront (Home, Shop, Contact, Cart, Wishlist) on all other paths.

import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar.jsx';
import { HomePage } from './components/HomePage.jsx';
import { ShopPage } from './components/ShopPage.jsx';
import { ContactPage } from './components/ContactPage.jsx';
import { Footer } from './components/Footer.jsx';
import { CartDrawer } from './components/CartDrawer.jsx';
import { CheckoutModal } from './components/CheckoutModal.jsx';
import { ProductModal } from './components/ProductModal.jsx';
import { WishlistModal } from './components/WishlistModal.jsx';
import { AdminPage } from './components/AdminPage.jsx';
import { UnauthorizedModal } from './components/UnauthorizedModal.jsx';
import { PRODUCTS, REVIEWS } from './data/products.js';
import defaultCatalogOptions from './data/catalogOptions.json';
import {
  DEFAULT_PRICING_CONFIG,
  isUntouchedLegacySeed,
  sanitizePricingConfig,
  calculateCustomerPrice,
} from './data/pricingConfig.js';
import {
  db,
  auth,
  logoutUser,
  handleFirestoreError,
  OperationType,
} from './lib/firebase.js';
import { collection, doc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

// Storage keys for persisting cart and wishlist across sessions
const CART_STORAGE_KEYS = ['munthings_user_cart', 'munthings_cart', 'cart'];
const WISHLIST_STORAGE_KEYS = ['munthings_user_wishlist', 'munthings_wishlist', 'wishlist'];
const CUSTOM_PRODUCTS_KEY = 'munthings_custom_products';
const CUSTOM_REVIEWS_KEY = 'munthings_custom_reviews';
const PRICING_CONFIG_KEY = 'munthings_pricing_config';

// Designated Studio Administrator UIDs and Emails
export const ADMIN_UID = 'lxumuDReWmMb1UAi3wGKSoM4nTr2';
export const ADMIN_UIDS = [
  'lxumuDReWmMb1UAi3wGKSoM4nTr2',
  '2J6ZQvNtH3YQYNCW5Jm0B16clWi1',
];
export const ADMIN_EMAILS = [
  'frank25garcia28@gmail.com',
  'frank21garcia29@gmail.com',
  'munthingsbybarthsstudio@gmail.com',
];

export const checkIsAdmin = (user) => {
  if (!user) return false;
  const cleanUid = String(user.uid || '').replace(/^;/, '').trim();
  const email = String(user.email || '').toLowerCase().trim();
  return (
    ADMIN_UIDS.includes(cleanUid) ||
    ADMIN_UIDS.some((uid) => user.uid === `;${uid}`) ||
    ADMIN_EMAILS.includes(email)
  );
};

// Deduplicate and sanitize catalog options so identical keys like 'grate' are never duplicated
export const sanitizeCatalogOptions = (opts) => {
  if (!opts) return defaultCatalogOptions;
  const cleanCategories = [];
  const seenCat = new Set();
  (opts.categories || []).forEach((c) => {
    const id = String(c?.id || c?.label || '').trim();
    const lower = id.toLowerCase();
    if (lower && !seenCat.has(lower)) {
      seenCat.add(lower);
      cleanCategories.push(c);
    }
  });

  const cleanFinishes = [];
  const seenFin = new Set();
  (opts.finishes || []).forEach((f) => {
    const str = String(f || '').trim();
    const lower = str.toLowerCase();
    if (lower && !seenFin.has(lower)) {
      seenFin.add(lower);
      cleanFinishes.push(str);
    }
  });

  const cleanSizes = [];
  const seenSizes = new Set();
  (opts.sizes || []).forEach((s) => {
    const str = String(s || '').trim();
    const lower = str.toLowerCase();
    if (lower && !seenSizes.has(lower)) {
      seenSizes.add(lower);
      cleanSizes.push(str);
    }
  });

  if (!cleanSizes.includes('75mm')) {
    cleanSizes.push('75mm');
  }

  return {
    categories: cleanCategories.length > 0 ? cleanCategories : defaultCatalogOptions.categories,
    finishes: cleanFinishes.length > 0 ? cleanFinishes : defaultCatalogOptions.finishes,
    sizes: cleanSizes.length > 0 ? cleanSizes : defaultCatalogOptions.sizes,
  };
};

// Clean cart loader ensuring default cart starts empty
const loadSavedCart = () => {
  if (typeof window === 'undefined') return [];
  // Ensure default cart is empty as requested, purging any legacy demo cart
  try {
    const isReset = localStorage.getItem('munthings_cart_emptied_v1');
    if (!isReset) {
      CART_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
      localStorage.setItem('munthings_cart_emptied_v1', 'true');
      return [];
    }
  } catch (e) {}

  for (const key of CART_STORAGE_KEYS) {
    try {
      const saved = localStorage.getItem(key);
      if (!saved) continue;
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
          .filter(Boolean)
          .map((item) => {
            const prod = item?.product;
            if (!prod) return null;
            return {
              product: prod,
              quantity: typeof item.quantity === 'number' && item.quantity > 0 ? item.quantity : 1,
              selectedSize: item.selectedSize || prod?.availableSizes?.[0] || '25mm',
              surface: item.surface || (prod?.availableSurfaces?.[0] || 'Glossy'),
              includePackaging: Boolean(item.includePackaging),
              unitPrice: typeof item.unitPrice === 'number' && !isNaN(item.unitPrice)
                ? item.unitPrice
                : (typeof prod?.price === 'number'
                  ? prod.price
                  : parseFloat(String(prod?.price || '').replace(/[^\d.]/g, '')) || 15.00),
              packagingPrice: typeof item.packagingPrice === 'number' ? item.packagingPrice : 0,
            };
          })
          .filter(Boolean);
      }
    } catch (err) {
      console.warn('Error reading cart from localStorage key:', key, err);
    }
  }
  return [];
};

// Robust wishlist loader from browser localStorage
const loadSavedWishlist = () => {
  if (typeof window === 'undefined') return [];
  for (const key of WISHLIST_STORAGE_KEYS) {
    try {
      const saved = localStorage.getItem(key);
      if (!saved) continue;
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch (err) {
      console.warn('Error reading wishlist from localStorage key:', key, err);
    }
  }
  return [];
};

export default function App() {
  // Current URL path tracking (/admin vs storefront)
  const [currentPath, setCurrentPath] = useState(() => {
    if (typeof window === 'undefined') return '/';
    return (window.location.pathname || '/').toLowerCase();
  });

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath((window.location.pathname || '/').toLowerCase());
    };
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const isAdminRoute =
    currentPath === '/admin' ||
    currentPath === '/admin/' ||
    currentPath.endsWith('/admin') ||
    currentPath.endsWith('/admin/') ||
    (typeof window !== 'undefined' &&
      (window.location.hash.toLowerCase() === '#/admin' ||
        window.location.hash.toLowerCase() === '#admin' ||
        window.location.hash.toLowerCase().startsWith('#/admin')));

  // Active storefront page tab: 'home', 'shop', or 'contact'
  const [activeTab, setActiveTab] = useState('home');

  // Studio Profile & Current User (restored globally via onAuthStateChanged)
  const [currentUser, setCurrentUser] = useState(null);

  // Pop-up alert notice displayed when an unauthorized account attempts to log in
  const [unauthorizedUserNotice, setUnauthorizedUserNotice] = useState(null);

  // Firestore remote data
  const [firestoreProducts, setFirestoreProducts] = useState([]);
  const [firestoreReviews, setFirestoreReviews] = useState([]);

  // Listen to Auth State Globally: Non-admin users are logged out immediately
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        console.log("Logged in user UID:", user.uid);
        console.log("Email:", user.email);
        const isAdmin = checkIsAdmin(user);

        if (!isAdmin) {
          // Immediately log out unauthorized user and trigger pop-up
          console.warn("Unauthorized user attempted login. Logging out immediately:", user.email, user.uid);
          const deniedInfo = {
            email: user.email || 'No email provided',
            uid: user.uid,
          };
          try {
            await logoutUser();
          } catch (e) {
            console.warn("Logout error:", e);
          }
          setCurrentUser(null);
          setUnauthorizedUserNotice(deniedInfo);
          return;
        }

        // Verified Studio Admin
        const userInfo = {
          uid: user.uid,
          email: user.email,
          name: user.displayName || user.email?.split('@')[0] || "Studio Admin",
          role: 'admin',
          isAdmin: true,
        };
        setCurrentUser(userInfo);
      } else {
        // User is signed out
        console.log("No user signed in");
        setCurrentUser(null);
      }
    });
    return () => unsub();
  }, []);

  // Real-time synchronization with Firestore products collection
  useEffect(() => {
    let unsub = () => {};
    try {
      unsub = onSnapshot(
        collection(db, 'products'),
        (snapshot) => {
          const prods = snapshot.docs.map((docSnap) => ({
            id: docSnap.id,
            ...docSnap.data(),
          }));
          setFirestoreProducts(prods);
        },
        (error) => {
          if (error?.code === 'permission-denied') {
            console.warn('Firestore products read restricted or unauthenticated, falling back to local catalog.');
            return;
          }
          handleFirestoreError(error, OperationType.GET, 'products');
        }
      );
    } catch (err) {
      console.warn('Could not initialize products listener:', err);
    }
    return () => unsub();
  }, [currentUser]);

  // Real-time synchronization with Firestore reviews collection
  useEffect(() => {
    let unsub = () => {};
    try {
      unsub = onSnapshot(
        collection(db, 'reviews'),
        (snapshot) => {
          const revs = snapshot.docs.map((docSnap) => ({
            id: docSnap.id,
            ...docSnap.data(),
          }));
          setFirestoreReviews(revs);
        },
        (error) => {
          if (error?.code === 'permission-denied') {
            console.warn('Firestore reviews read restricted or unauthenticated, falling back to local reviews.');
            return;
          }
          handleFirestoreError(error, OperationType.GET, 'reviews');
        }
      );
    } catch (err) {
      console.warn('Could not initialize reviews listener:', err);
    }
    return () => unsub();
  }, [currentUser]);



  // Catalog Options (Categories, Finishes, Sizes) synced in real-time with Firestore
  const [catalogOptions, setCatalogOptions] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('munthings_catalog_options');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && Array.isArray(parsed.categories) && Array.isArray(parsed.finishes) && Array.isArray(parsed.sizes)) {
            return sanitizeCatalogOptions(parsed);
          }
        }
      } catch (e) {}
    }
    return defaultCatalogOptions;
  });

  useEffect(() => {
    let unsub = () => {};
    try {
      unsub = onSnapshot(
        doc(db, 'settings', 'catalog_options'),
        (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (
              data &&
              Array.isArray(data.categories) &&
              Array.isArray(data.finishes) &&
              Array.isArray(data.sizes)
            ) {
              const cleaned = sanitizeCatalogOptions(data);
              setCatalogOptions(cleaned);
              try {
                localStorage.setItem('munthings_catalog_options', JSON.stringify(cleaned));
              } catch (e) {}
            }
          } else {
            // If document does not exist yet in Firestore and admin is logged in, auto-initialize
            if (currentUser?.isAdmin) {
              setDoc(doc(db, 'settings', 'catalog_options'), defaultCatalogOptions).catch((err) => {
                console.warn('Auto-initialize catalog options in Firestore error:', err);
              });
            }
          }
        },
        (error) => {
          if (error?.code !== 'permission-denied') {
            console.warn('Catalog options listener error:', error);
          }
        }
      );
    } catch (err) {
      console.warn('Could not initialize catalog options listener:', err);
    }
    return () => unsub();
  }, [currentUser]);

  // Function for admin to add/remove categories, finishes, or sizes stored directly in Firestore
  const handleUpdateCatalogOptions = async (updatedOptions) => {
    const cleanOptions = sanitizeCatalogOptions(updatedOptions);
    setCatalogOptions(cleanOptions);
    try {
      localStorage.setItem('munthings_catalog_options', JSON.stringify(cleanOptions));
    } catch (e) {}

    try {
      await setDoc(doc(db, 'settings', 'catalog_options'), cleanOptions);
    } catch (err) {
      console.error('Failed to update catalog options in Firestore:', err);
      handleFirestoreError(err, OperationType.WRITE, 'settings/catalog_options');
      throw err;
    }
  };

  // Database-driven pricing configuration synced in real-time with Firestore
  const [pricingConfig, setPricingConfig] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem(PRICING_CONFIG_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (isUntouchedLegacySeed(parsed)) {
            localStorage.setItem(PRICING_CONFIG_KEY, JSON.stringify(DEFAULT_PRICING_CONFIG));
            return DEFAULT_PRICING_CONFIG;
          }
          if (parsed && Array.isArray(parsed.products)) {
            return sanitizePricingConfig(parsed);
          }
        }
      } catch (e) {}
    }
    return DEFAULT_PRICING_CONFIG;
  });

  useEffect(() => {
    let unsub = () => {};
    try {
      unsub = onSnapshot(
        doc(db, 'settings', 'pricing_config'),
        (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (isUntouchedLegacySeed(data)) {
              setPricingConfig(DEFAULT_PRICING_CONFIG);
              try {
                localStorage.setItem(PRICING_CONFIG_KEY, JSON.stringify(DEFAULT_PRICING_CONFIG));
              } catch (e) {}
              if (currentUser?.isAdmin) {
                setDoc(doc(db, 'settings', 'pricing_config'), DEFAULT_PRICING_CONFIG).catch((err) => {
                  console.warn('Migrate untouched legacy pricing config in Firestore error:', err);
                });
              }
            } else if (data && Array.isArray(data.products)) {
              const cleaned = sanitizePricingConfig(data);
              setPricingConfig(cleaned);
              try {
                localStorage.setItem(PRICING_CONFIG_KEY, JSON.stringify(cleaned));
              } catch (e) {}
            }
          } else {
            // Auto-initialize empty pricing config in Firestore if admin is logged in
            if (currentUser?.isAdmin) {
              setDoc(doc(db, 'settings', 'pricing_config'), DEFAULT_PRICING_CONFIG).catch((err) => {
                console.warn('Auto-initialize pricing config in Firestore error:', err);
              });
            }
          }
        },
        (error) => {
          if (error?.code !== 'permission-denied') {
            console.warn('Pricing config listener error:', error);
          }
        }
      );
    } catch (err) {
      console.warn('Could not initialize pricing config listener:', err);
    }
    return () => unsub();
  }, [currentUser]);

  // Handler for admin to save updated pricing structure
  const handleUpdatePricingConfig = async (newConfig) => {
    const cleaned = sanitizePricingConfig(newConfig);
    setPricingConfig(cleaned);
    try {
      localStorage.setItem(PRICING_CONFIG_KEY, JSON.stringify(cleaned));
    } catch (e) {}

    try {
      await setDoc(doc(db, 'settings', 'pricing_config'), cleaned);
    } catch (err) {
      console.error('Failed to update pricing config in Firestore:', err);
      handleFirestoreError(err, OperationType.WRITE, 'settings/pricing_config');
      throw err;
    }
  };

  // Custom products added via Studio Admin
  const [customProducts, setCustomProducts] = useState(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_PRODUCTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Error reading custom products:', e);
    }
    return [];
  });

  // Custom reviews added via Studio Admin
  const [customReviews, setCustomReviews] = useState(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_REVIEWS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Error reading custom reviews:', e);
    }
    return [];
  });

  // Shopping cart items stored permanently in browser localStorage
  const [cart, setCart] = useState(() => loadSavedCart());

  // Wishlisted product IDs stored in browser localStorage
  const [wishlist, setWishlist] = useState(() => loadSavedWishlist());

  // Drawer and Modal visibility states
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Sync custom products with localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_PRODUCTS_KEY, JSON.stringify(customProducts));
    } catch (e) {
      console.error('Error saving custom products:', e);
    }
  }, [customProducts]);

  // Sync custom reviews with localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_REVIEWS_KEY, JSON.stringify(customReviews));
    } catch (e) {
      console.error('Error saving custom reviews:', e);
    }
  }, [customReviews]);

  // Add and Delete Product Handlers with Firestore synchronization
  const handleAddProduct = async (newProduct) => {
    if (!currentUser?.isAdmin) {
      console.warn('Unauthorized: only the designated studio admin can add items');
      return;
    }
    setCustomProducts((prev) => [newProduct, ...prev]);
    try {
      await setDoc(doc(db, 'products', newProduct.id), {
        ...newProduct,
        createdAt: new Date().toISOString(),
        createdBy: auth.currentUser?.uid || 'studio_admin',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `products/${newProduct.id}`);
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!currentUser?.isAdmin) {
      console.warn('Unauthorized: only the designated studio admin can delete items');
      return;
    }
    setCustomProducts((prev) => prev.filter((p) => p.id !== productId));
    try {
      await deleteDoc(doc(db, 'products', productId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
    }
  };

  // Add and Delete Review Handlers with Firestore synchronization
  const handleAddReview = async (newReview) => {
    setCustomReviews((prev) => [newReview, ...prev]);
    try {
      await setDoc(doc(db, 'reviews', newReview.id), {
        ...newReview,
        createdAt: new Date().toISOString(),
        createdBy: auth.currentUser?.uid || 'customer',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `reviews/${newReview.id}`);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    setCustomReviews((prev) => prev.filter((r) => r.id !== reviewId));
    try {
      await deleteDoc(doc(db, 'reviews', reviewId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
    }
  };

  // Keep cart permanently synced with localStorage across both keys
  useEffect(() => {
    try {
      const serialized = JSON.stringify(cart);
      localStorage.setItem('munthings_user_cart', serialized);
      localStorage.setItem('munthings_cart', serialized);
    } catch (e) {
      console.error('Error saving cart to localStorage:', e);
    }
  }, [cart]);

  // Keep wishlist permanently synced with localStorage across both keys
  useEffect(() => {
    try {
      const serialized = JSON.stringify(wishlist);
      localStorage.setItem('munthings_user_wishlist', serialized);
      localStorage.setItem('munthings_wishlist', serialized);
    } catch (e) {
      console.error('Error saving wishlist to localStorage:', e);
    }
  }, [wishlist]);

  // Only reflect products added by the admin (empty if no item added)
  const allProducts = [
    ...customProducts,
    ...firestoreProducts.filter((fp) => !customProducts.some((cp) => cp.id === fp.id)),
  ];

  // Only reflect customer reviews added by the admin (empty if no review added)
  const allReviews = [
    ...customReviews,
    ...firestoreReviews.filter((fr) => !customReviews.some((cr) => cr.id === fr.id)),
  ];

  // Flexible Cart actions supporting both (product, options) and (product, qty, size, opts)
  const handleAddToCart = (product, optionsOrQty = {}, maybeSize, maybeExtra = {}) => {
    let quantityToAdd = 1;
    let selectedSize = product?.availableSizes?.[0] || '25mm';
    let surface = product?.availableSurfaces?.[0] || 'Glossy';
    let includePackaging = false;
    let selectedAddons = [];
    let customUnitPrice = null;
    let customPackagingPrice = null;

    if (typeof optionsOrQty === 'number') {
      quantityToAdd = optionsOrQty;
      if (typeof maybeSize === 'string') selectedSize = maybeSize;
      if (maybeExtra) {
        if (maybeExtra.surface) surface = maybeExtra.surface;
        if (typeof maybeExtra.includePackaging === 'boolean') includePackaging = maybeExtra.includePackaging;
        if (Array.isArray(maybeExtra.selectedAddons)) selectedAddons = maybeExtra.selectedAddons;
        if (typeof maybeExtra.unitPrice === 'number') customUnitPrice = maybeExtra.unitPrice;
        if (typeof maybeExtra.packagingPrice === 'number') customPackagingPrice = maybeExtra.packagingPrice;
      }
    } else if (typeof optionsOrQty === 'object' && optionsOrQty !== null) {
      if (typeof optionsOrQty.quantity === 'number') quantityToAdd = optionsOrQty.quantity;
      if (optionsOrQty.selectedSize) selectedSize = optionsOrQty.selectedSize;
      if (optionsOrQty.surface) surface = optionsOrQty.surface;
      if (typeof optionsOrQty.includePackaging === 'boolean') includePackaging = optionsOrQty.includePackaging;
      if (Array.isArray(optionsOrQty.selectedAddons)) selectedAddons = optionsOrQty.selectedAddons;
      if (typeof optionsOrQty.unitPrice === 'number') customUnitPrice = optionsOrQty.unitPrice;
      if (typeof optionsOrQty.packagingPrice === 'number') customPackagingPrice = optionsOrQty.packagingPrice;
    }

    if (includePackaging && !selectedAddons.includes('addon-pkg')) {
      selectedAddons.push('addon-pkg');
    }

    // Calculate database-driven customer price
    const calculated = calculateCustomerPrice(
      pricingConfig,
      product,
      selectedSize,
      quantityToAdd,
      selectedAddons
    );

    const finalUnitPrice = customUnitPrice !== null ? customUnitPrice : calculated.totalUnitPrice;
    const finalPackagingPrice = customPackagingPrice !== null ? customPackagingPrice : calculated.addonUnitPrice;

    setCart((prevCart) => {
      const existingItemIndex = prevCart.findIndex(
        (item) =>
          item.product?.id === product?.id &&
          item.selectedSize === selectedSize &&
          item.surface === surface &&
          Boolean(item.includePackaging) === Boolean(includePackaging)
      );

      if (existingItemIndex > -1) {
        const updated = [...prevCart];
        const newQty = updated[existingItemIndex].quantity + quantityToAdd;
        // Recalculate tier unit price for new combined quantity
        const recalc = calculateCustomerPrice(
          pricingConfig,
          product,
          selectedSize,
          newQty,
          selectedAddons
        );
        updated[existingItemIndex] = {
          ...updated[existingItemIndex],
          quantity: newQty,
          unitPrice: recalc.totalUnitPrice,
          packagingPrice: recalc.addonUnitPrice,
        };
        return updated;
      }

      return [
        ...prevCart,
        {
          product,
          quantity: quantityToAdd,
          selectedSize,
          surface,
          includePackaging,
          selectedAddons,
          unitPrice: finalUnitPrice,
          packagingPrice: finalPackagingPrice,
        },
      ];
    });

    setIsCartOpen(true);
  };

  const handleUpdateQuantity = (indexOrId, maybeSizeOrQty, maybeQty, maybeSurface, maybePkg) => {
    setCart((prevCart) => {
      let targetIndex = -1;
      let newQty = 1;

      if (typeof indexOrId === 'number' && typeof maybeSizeOrQty === 'number') {
        targetIndex = indexOrId;
        newQty = maybeSizeOrQty;
      } else {
        targetIndex = prevCart.findIndex(
          (it) =>
            it.product?.id === indexOrId &&
            it.selectedSize === maybeSizeOrQty &&
            (maybeSurface ? it.surface === maybeSurface : true) &&
            (typeof maybePkg === 'boolean' ? Boolean(it.includePackaging) === Boolean(maybePkg) : true)
        );
        newQty = maybeQty;
      }

      if (targetIndex < 0 || targetIndex >= prevCart.length) return prevCart;

      if (newQty <= 0) {
        return prevCart.filter((_, i) => i !== targetIndex);
      }

      const updated = [...prevCart];
      const targetItem = updated[targetIndex];
      const addons = targetItem.selectedAddons || (targetItem.includePackaging ? ['addon-pkg'] : []);

      // Dynamically recalculate unit price based on new quantity tier
      const recalc = calculateCustomerPrice(
        pricingConfig,
        targetItem.product,
        targetItem.selectedSize,
        newQty,
        addons
      );

      updated[targetIndex] = {
        ...targetItem,
        quantity: newQty,
        unitPrice: recalc.totalUnitPrice,
        packagingPrice: recalc.addonUnitPrice,
      };

      return updated;
    });
  };

  const handleRemoveFromCart = (indexOrId, selectedSize, surface, includePackaging) => {
    setCart((prevCart) => {
      if (typeof indexOrId === 'number' && selectedSize === undefined) {
        return prevCart.filter((_, i) => i !== indexOrId);
      }
      return prevCart.filter(
        (it) =>
          !(
            it.product?.id === indexOrId &&
            (!selectedSize || it.selectedSize === selectedSize) &&
            (!surface || it.surface === surface) &&
            (includePackaging === undefined || Boolean(it.includePackaging) === Boolean(includePackaging))
          )
      );
    });
  };

  const handleClearCart = () => {
    setCart([]);
    if (typeof window !== 'undefined') {
      CART_STORAGE_KEYS.forEach((k) => {
        try {
          localStorage.removeItem(k);
        } catch (e) {}
      });
    }
  };

  const handleToggleWishlist = (productId) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const totalCartCount = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);

  const navigateToStorefront = () => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/');
    }
    setCurrentPath('/');
  };

  /* ================================================================ */
  /* ROUTE 1: SEPARATE ADMIN PAGE (/admin in URL)                     */
  /* ================================================================ */
  if (isAdminRoute) {
    return (
      <>
        <AdminPage
          currentUser={currentUser}
          onNavigateHome={navigateToStorefront}
          onAddProduct={handleAddProduct}
          onDeleteProduct={handleDeleteProduct}
          customProducts={customProducts}
          onAddReview={handleAddReview}
          onDeleteReview={handleDeleteReview}
          customReviews={customReviews}
          allProducts={allProducts}
          catalogOptions={catalogOptions}
          onUpdateCatalogOptions={handleUpdateCatalogOptions}
          pricingConfig={pricingConfig}
          onUpdatePricingConfig={handleUpdatePricingConfig}
        />

        {/* Pop-up alert for unauthorized login attempts */}
        <UnauthorizedModal
          isOpen={Boolean(unauthorizedUserNotice)}
          userInfo={unauthorizedUserNotice}
          onClose={() => setUnauthorizedUserNotice(null)}
          onRetry={() => setUnauthorizedUserNotice(null)}
        />
      </>
    );
  }

  /* ================================================================ */
  /* ROUTE 2: CLEAN PUBLIC STOREFRONT (No admin button or popup)      */
  /* ================================================================ */
  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7] text-stone-800 font-sans selection:bg-amber-300 selection:text-stone-900">
      {/* Top Navigation Bar: Home, Shop, Contact Me, Liked Items & Cart (Clean Storefront) */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        cartCount={totalCartCount}
        openCart={() => setIsCartOpen(true)}
        wishlistCount={wishlist.length}
        openWishlist={() => setIsWishlistOpen(true)}
      />

      {/* Main Page Content based on activeTab */}
      <main className="flex-1">
        {activeTab === 'home' && (
          <HomePage
            products={allProducts}
            onNavigate={setActiveTab}
            onAddToCart={handleAddToCart}
            onQuickView={(p) => setQuickViewProduct(p)}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            reviews={allReviews}
          />
        )}

        {activeTab === 'shop' && (
          <ShopPage
            products={allProducts}
            onAddToCart={handleAddToCart}
            onQuickView={(p) => setQuickViewProduct(p)}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            catalogOptions={catalogOptions}
          />
        )}

        {activeTab === 'contact' && <ContactPage />}
      </main>

      {/* Footer */}
      <Footer onNavigate={setActiveTab} />

      {/* Shopping Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveFromCart}
        onClearCart={handleClearCart}
        onProceedToCheckout={() => setIsCheckoutOpen(true)}
        onNavigateToShop={() => setActiveTab('shop')}
      />

      {/* Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        items={cart}
        onOrderComplete={() => setCart([])}
      />

      {/* Product Quick-View Dialog */}
      <ProductModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
        pricingConfig={pricingConfig}
      />

      {/* Liked Items (Wishlist) Slide-over Drawer */}
      <WishlistModal
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        wishlistIds={wishlist}
        products={allProducts}
        onAddToCart={handleAddToCart}
        onToggleWishlist={handleToggleWishlist}
        onQuickView={(p) => setQuickViewProduct(p)}
      />

      {/* Pop-up alert for unauthorized login attempts */}
      <UnauthorizedModal
        isOpen={Boolean(unauthorizedUserNotice)}
        userInfo={unauthorizedUserNotice}
        onClose={() => setUnauthorizedUserNotice(null)}
        onRetry={() => {
          setUnauthorizedUserNotice(null);
          if (typeof window !== 'undefined') {
            window.history.pushState({}, '', '/admin');
            setCurrentPath('/admin');
          }
        }}
      />
    </div>
  );
}
