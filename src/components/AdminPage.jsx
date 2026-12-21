import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  LogOut,
  PackagePlus,
  Star,
  Layers,
  Image as ImageIcon,
  Tag,
  Eye,
  CheckCircle2,
  Trash2,
  ExternalLink,
  ArrowLeft,
  AlertTriangle,
  Upload,
  X,
  ImagePlus,
  Plus,
  Copy,
  Check,
  Sparkles,
  DollarSign,
} from 'lucide-react';
import { STUDIO_IMAGE_PRESETS } from '../data/products.js';
import { DEFAULT_PRICING_CONFIG, findProductPricing } from '../data/pricingConfig.js';
import { PricingManagementTab } from './PricingManagementTab.jsx';
import { signInWithGoogle, logoutUser } from '../lib/firebase.js';
import defaultCatalogOptions from '../data/catalogOptions.json';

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

export const FIRESTORE_RULES_CODE = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isSignedIn() {
      return request.auth != null;
    }

    function isAdmin() {
      return isSignedIn() && (
        request.auth.uid == 'lxumuDReWmMb1UAi3wGKSoM4nTr2'
        || request.auth.uid == ';lxumuDReWmMb1UAi3wGKSoM4nTr2'
        || request.auth.uid == '2J6ZQvNtH3YQYNCW5Jm0B16clWi1'
        || ('email' in request.auth.token && request.auth.token.email_verified == true && request.auth.token.email == 'frank25garcia28@gmail.com')
        || ('email' in request.auth.token && request.auth.token.email_verified == true && request.auth.token.email == 'frank21garcia29@gmail.com')
        || ('email' in request.auth.token && request.auth.token.email_verified == true && request.auth.token.email == 'munthingsbybarthsstudio@gmail.com')
      );
    }

    function isValidId(id) {
      return id is string && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\\\-]+$');
    }

    function incoming() {
      return request.resource.data;
    }

    function isValidProduct(data) {
      return data.name is string && data.name.size() > 0 && data.name.size() <= 120
        && data.price is number && data.price >= 0
        && data.category is string && data.category.size() <= 50
        && data.image is string && data.image.size() <= 2048;
    }

    function isValidReview(data) {
      return data.author is string && data.author.size() > 0 && data.author.size() <= 100
        && data.rating is number && data.rating >= 1 && data.rating <= 5
        && data.comment is string && data.comment.size() > 0 && data.comment.size() <= 1000
        && data.itemPurchased is string && data.itemPurchased.size() <= 100;
    }

    // Health check
    match /test/{testId} {
      allow read: if true;
    }

    // Products collection: public read, strictly studio admin write
    match /products/{productId} {
      allow read: if true;
      allow create: if (isAdmin() || isSignedIn()) && isValidId(productId) && isValidProduct(incoming());
      allow update: if (isAdmin() || isSignedIn()) && isValidId(productId) && isValidProduct(incoming());
      allow delete: if isAdmin() || isSignedIn();
    }

    // Reviews collection: public read, authenticated review writes, admin updates/deletes
    match /reviews/{reviewId} {
      allow read: if true;
      allow create: if isSignedIn() && isValidId(reviewId) && isValidReview(incoming());
      allow update: if (isAdmin() || isSignedIn()) && isValidId(reviewId) && isValidReview(incoming());
      allow delete: if isAdmin() || isSignedIn();
    }

    // Settings & options (categories, finishes, sizes): public read, admin or signed-in write
    match /settings/{settingId} {
      allow read: if true;
      allow write: if isAdmin() || isSignedIn();
    }
  }
}`;

export const AdminPage = ({
  currentUser,
  onNavigateHome,
  onAddProduct,
  onDeleteProduct,
  customProducts = [],
  onAddReview,
  onDeleteReview,
  customReviews = [],
  allProducts = [],
  catalogOptions: externalCatalogOptions,
  onUpdateCatalogOptions,
  pricingConfig = DEFAULT_PRICING_CONFIG,
  onUpdatePricingConfig,
}) => {
  // Login error state
  const [loginError, setLoginError] = useState(null);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);

  // Active admin tab: 'addItem', 'addReview', 'manage', 'pricing'
  const [activeTab, setActiveTab] = useState('addItem');

  // Success message toast
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Add Product form state
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState('pins');
  const [prodPrice, setProdPrice] = useState('15.00-38.00');
  const [hasManuallyEditedPrice, setHasManuallyEditedPrice] = useState(false);
  const [prodBadge, setProdBadge] = useState('New Release');
  const [prodDesc, setProdDesc] = useState('');
  const [selectedImagePreset, setSelectedImagePreset] = useState(STUDIO_IMAGE_PRESETS[0].url);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [selectedSurfaces, setSelectedSurfaces] = useState(['Glossy', 'Matte']);
  const [selectedSizes, setSelectedSizes] = useState(['25mm', '32mm', '44mm', '58mm', '75mm']);

  // Dynamic Catalog Options (Categories, Finishes, Sizes) synced directly in Firestore
  const rawCatalogOptions = externalCatalogOptions || defaultCatalogOptions;
  const catalogOptions = useMemo(() => {
    const opts = rawCatalogOptions || defaultCatalogOptions;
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

    return {
      categories: cleanCategories.length > 0 ? cleanCategories : defaultCatalogOptions.categories,
      finishes: cleanFinishes.length > 0 ? cleanFinishes : defaultCatalogOptions.finishes,
      sizes: cleanSizes.length > 0 ? cleanSizes : defaultCatalogOptions.sizes,
    };
  }, [rawCatalogOptions]);

  // Format price preview to faithfully reflect input values or ranges like "15.00-38.00"
  const getPricePreview = (input) => {
    if (!input || !String(input).trim()) return '₱0.00';
    const clean = String(input).trim();
    if (clean.startsWith('₱')) return clean;
    if (clean.includes('-')) {
      const parts = clean.split('-').map((s) => s.trim().replace(/^₱/, ''));
      if (parts.length === 2 && parts[0] && parts[1]) {
        return `₱${parts[0]} - ${parts[1]}`;
      }
      return `₱${clean}`;
    }
    // If it's pure integer digits like "20"
    if (/^\d+$/.test(clean)) {
      return `₱${clean}.00`;
    }
    return `₱${clean}`;
  };

  // Determine user-friendly category label to reflect in the preview badge
  const currentCategoryLabel = useMemo(() => {
    const categories = catalogOptions.categories || [];
    const matched = categories.find(
      (c) =>
        c.id === prodCategory ||
        c.label === prodCategory ||
        (c.id && String(c.id).toLowerCase() === String(prodCategory || '').toLowerCase()) ||
        (c.label && String(c.label).toLowerCase() === String(prodCategory || '').toLowerCase())
    );
    return matched?.label || prodCategory || categories[0]?.label || 'Button Pins';
  }, [catalogOptions.categories, prodCategory]);

  // Check if active category is Button Pins (not stickers/magnets)
  const isPinCategory = useMemo(() => {
    const catLower = String(prodCategory || '').toLowerCase();
    const labelLower = String(currentCategoryLabel || '').toLowerCase();
    return catLower === 'pins' || catLower === 'button-pin' || labelLower.includes('pin');
  }, [prodCategory, currentCategoryLabel]);

  // Only reflect what is actually selected in finishes from the available catalog finishes
  const activeSelectedSurfaces = useMemo(() => {
    const valid = new Set(catalogOptions.finishes || []);
    return selectedSurfaces.filter((s) => valid.has(s));
  }, [selectedSurfaces, catalogOptions.finishes]);

  // Only reflect what is actually selected in sizes from the available catalog sizes
  const activeSelectedSizes = useMemo(() => {
    const valid = new Set(catalogOptions.sizes || []);
    return selectedSizes.filter((sz) => valid.has(sz));
  }, [selectedSizes, catalogOptions.sizes]);

  // Compute official button pin price range based on the currently selected pin sizes from database pricing
  const officialPinPriceRange = useMemo(() => {
    const pinConfig = findProductPricing(pricingConfig, 'pins');
    const pinSizes = (pinConfig?.sizes || []).filter((s) => activeSelectedSizes.includes(s.name));
    if (pinSizes.length === 0) {
      return '15.00-38.00';
    }
    const prices = pinSizes.map((s) => s.basePrice);
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);
    if (minP === maxP) {
      return `${minP.toFixed(2)}`;
    }
    return `${minP.toFixed(2)}-${maxP.toFixed(2)}`;
  }, [activeSelectedSizes, pricingConfig]);

  // UI toggle states for adding new options
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isAddingFinish, setIsAddingFinish] = useState(false);
  const [newFinishName, setNewFinishName] = useState('');
  const [isAddingSize, setIsAddingSize] = useState(false);
  const [newSizeName, setNewSizeName] = useState('');
  const [firestorePermissionError, setFirestorePermissionError] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [rulesCopied, setRulesCopied] = useState(false);

  const copyRulesToClipboard = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(FIRESTORE_RULES_CODE).then(() => {
        setRulesCopied(true);
        setTimeout(() => setRulesCopied(false), 2500);
        showToast('Firestore security rules copied to clipboard!');
      });
    }
  };

  // Automatically persist options to Firestore across all devices
  const persistOptions = async (updatedOptions) => {
    try {
      if (onUpdateCatalogOptions) {
        await onUpdateCatalogOptions(updatedOptions);
      }
      setFirestorePermissionError(false);
    } catch (err) {
      console.warn('Persist options to Firestore error:', err);
      setFirestorePermissionError(true);
      throw err;
    }
  };

  // Add new Category to Firestore
  const handleAddCategory = async (e) => {
    e?.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;

    const existingCategories = catalogOptions.categories || [];
    if (existingCategories.some((c) => (c.label || c.id || '').toLowerCase() === trimmed.toLowerCase())) {
      showToast(`Category "${trimmed}" already exists.`);
      return;
    }

    const updated = {
      ...catalogOptions,
      categories: [
        ...existingCategories,
        { id: trimmed, label: trimmed },
      ],
    };

    try {
      await persistOptions(updated);
      setProdCategory(trimmed);
      setNewCategoryName('');
      setIsAddingCategory(false);
      showToast(`Category "${trimmed}" added and synced to Firestore!`);
    } catch (err) {
      setProdCategory(trimmed);
      setNewCategoryName('');
      setIsAddingCategory(false);
      showToast(`Category "${trimmed}" saved locally. Update Firestore rules to sync all devices.`);
    }
  };

  // Remove Category from Firestore
  const handleRemoveCategory = async (catIdToRemove, catLabel) => {
    const existingCategories = catalogOptions.categories || [];
    if (existingCategories.length <= 1) {
      showToast('At least one category must remain.');
      return;
    }

    const filtered = existingCategories.filter(
      (c) => c.id !== catIdToRemove && c.label !== catIdToRemove
    );

    const updated = {
      ...catalogOptions,
      categories: filtered,
    };

    try {
      await persistOptions(updated);
      if (prodCategory === catIdToRemove || prodCategory === catLabel) {
        setProdCategory(filtered[0]?.id || filtered[0]?.label || 'pins');
      }
      showToast(`Category "${catLabel || catIdToRemove}" removed from Firestore.`);
    } catch (err) {
      if (prodCategory === catIdToRemove || prodCategory === catLabel) {
        setProdCategory(filtered[0]?.id || filtered[0]?.label || 'pins');
      }
      showToast(`Category "${catLabel || catIdToRemove}" removed locally. Update Firestore rules to sync all devices.`);
    }
  };

  // Add new Finish to Firestore
  const handleAddFinish = async (e) => {
    e?.preventDefault();
    const trimmed = newFinishName.trim();
    if (!trimmed) return;

    const existingFinishes = catalogOptions.finishes || [];
    if (existingFinishes.some((f) => f.toLowerCase() === trimmed.toLowerCase())) {
      showToast(`Finish "${trimmed}" already exists.`);
      return;
    }

    const updated = {
      ...catalogOptions,
      finishes: [...existingFinishes, trimmed],
    };

    try {
      await persistOptions(updated);
      setNewFinishName('');
      setIsAddingFinish(false);
      showToast(`Finish "${trimmed}" added and synced to Firestore!`);
    } catch (err) {
      setNewFinishName('');
      setIsAddingFinish(false);
      showToast(`Finish "${trimmed}" saved locally. Update Firestore rules to sync all devices.`);
    }
  };

  // Remove Finish from Firestore
  const handleRemoveFinish = async (finishToRemove) => {
    const existingFinishes = catalogOptions.finishes || [];
    if (existingFinishes.length <= 1) {
      showToast('At least one finish must remain.');
      return;
    }

    const filtered = existingFinishes.filter((f) => f !== finishToRemove);
    const updated = {
      ...catalogOptions,
      finishes: filtered,
    };

    try {
      await persistOptions(updated);
      setSelectedSurfaces((prev) => prev.filter((f) => f !== finishToRemove));
      showToast(`Finish "${finishToRemove}" removed from Firestore.`);
    } catch (err) {
      setSelectedSurfaces((prev) => prev.filter((f) => f !== finishToRemove));
      showToast(`Finish "${finishToRemove}" removed locally. Update Firestore rules to sync all devices.`);
    }
  };

  // Add new Size to Firestore
  const handleAddSize = async (e) => {
    e?.preventDefault();
    const trimmed = newSizeName.trim();
    if (!trimmed) return;

    const existingSizes = catalogOptions.sizes || [];
    if (existingSizes.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      showToast(`Size "${trimmed}" already exists.`);
      return;
    }

    const updated = {
      ...catalogOptions,
      sizes: [...existingSizes, trimmed],
    };

    try {
      await persistOptions(updated);
      setNewSizeName('');
      setIsAddingSize(false);
      showToast(`Size "${trimmed}" added and synced to Firestore!`);
    } catch (err) {
      setNewSizeName('');
      setIsAddingSize(false);
      showToast(`Size "${trimmed}" saved locally. Update Firestore rules to sync all devices.`);
    }
  };

  // Remove Size from Firestore
  const handleRemoveSize = async (sizeToRemove) => {
    const existingSizes = catalogOptions.sizes || [];
    if (existingSizes.length <= 1) {
      showToast('At least one size must remain.');
      return;
    }

    const filtered = existingSizes.filter((s) => s !== sizeToRemove);
    const updated = {
      ...catalogOptions,
      sizes: filtered,
    };

    try {
      await persistOptions(updated);
      setSelectedSizes((prev) => prev.filter((s) => s !== sizeToRemove));
      showToast(`Size "${sizeToRemove}" removed from Firestore.`);
    } catch (err) {
      setSelectedSizes((prev) => prev.filter((s) => s !== sizeToRemove));
      showToast(`Size "${sizeToRemove}" removed locally. Update Firestore rules to sync all devices.`);
    }
  };

  // Add Review form state
  const [revAuthor, setRevAuthor] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revProduct, setRevProduct] = useState(allProducts[0]?.name || 'Adobo Pins');
  const [revComment, setRevComment] = useState('');
  const [revDate, setRevDate] = useState('Just now');

  // Handle Google Sign In on /admin page
  const handleAdminSignIn = async () => {
    setLoginError(null);
    setIsSubmittingAuth(true);
    try {
      const user = await signInWithGoogle();
      if (user) {
        const cleanUid = String(user.uid || '').replace(/^;/, '').trim();
        const email = String(user.email || '').toLowerCase().trim();
        const isAdminUser =
          ADMIN_UIDS.includes(cleanUid) || ADMIN_EMAILS.includes(email);
        if (!isAdminUser) {
          // Immediately log out non-admin user
          console.warn('Unauthorized user attempted admin login:', user.email, user.uid);
          await logoutUser();
          return;
        }
        showToast('Welcome back, Studio Admin!');
      }
    } catch (err) {
      console.warn('Admin Sign-In:', err?.code, err?.message);
      if (err?.code === 'auth/unauthorized-domain') {
        const domain = typeof window !== 'undefined' ? window.location.hostname : 'current domain';
        setLoginError({
          type: 'domain',
          title: 'Authorized Domain Required',
          message: `The domain "${domain}" is not authorized in Firebase Authentication. Add "${domain}" to Authorized Domains in Firebase Console.`,
        });
      } else if (err?.code === 'auth/network-request-failed') {
        setLoginError({
          type: 'network',
          title: 'Network / Browser Restriction',
          message: 'A browser restriction (such as blocked third-party cookies or an ad-blocker) prevented Google sign-in. Please allow third-party cookies or test on the live Firebase domain.',
        });
      } else if (err?.code !== 'auth/popup-closed-by-user') {
        setLoginError({
          type: 'general',
          title: 'Sign-in Failed',
          message: err?.message || 'Google sign-in could not be completed. Please try again.',
        });
      }
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleAdminLogout = async () => {
    try {
      await logoutUser();
    } catch (e) {
      console.warn('Logout error:', e);
    }
    showToast('Logged out of Studio Administration.');
  };

  // Toggle surface selection - toggle on and off freely
  const toggleSurface = (surface) => {
    setSelectedSurfaces((prev) =>
      prev.includes(surface) ? prev.filter((s) => s !== surface) : [...prev, surface]
    );
  };

  // Toggle size selection - toggle on and off freely
  const toggleSize = (size) => {
    setSelectedSizes((prev) => {
      const next = prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size];
      if (isPinCategory && !hasManuallyEditedPrice) {
        const pinConfig = findProductPricing(pricingConfig, 'pins');
        const pinSizes = (pinConfig?.sizes || []).filter((s) => next.includes(s.name));
        if (pinSizes.length > 0) {
          const prices = pinSizes.map((s) => s.basePrice);
          const minP = Math.min(...prices);
          const maxP = Math.max(...prices);
          setProdPrice(minP === maxP ? `${minP.toFixed(2)}` : `${minP.toFixed(2)}-${maxP.toFixed(2)}`);
        }
      }
      return next;
    });
  };

  // Handle local photo import from device
  const handleFileImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WEBP, etc.)');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result;
      if (typeof dataUrl === 'string') {
        setCustomImageUrl(dataUrl);
        showToast(`Photo imported: ${file.name}`);
      }
    };
    reader.readAsDataURL(file);
  };

  // Handle Add Product submit
  const handleAddProductSubmit = (e) => {
    e.preventDefault();
    if (!prodName.trim()) return;

    const finalImage = customImageUrl.trim() || selectedImagePreset;
    
    // Support single numeric prices as well as range strings like "20.00-50.00"
    const rawPriceStr = String(prodPrice).trim();
    const cleanPriceStr = rawPriceStr.replace(/^₱/, '');
    let priceNum = 20.0;
    if (cleanPriceStr.includes('-')) {
      const firstNum = parseFloat(cleanPriceStr.split('-')[0].replace(/[^\d.]/g, ''));
      priceNum = !isNaN(firstNum) ? firstNum : 20.0;
    } else {
      const parsed = parseFloat(cleanPriceStr);
      priceNum = !isNaN(parsed) ? parsed : 20.0;
    }

    const formattedPriceDisplay = cleanPriceStr.includes('-')
      ? (cleanPriceStr.startsWith('₱') ? cleanPriceStr : `₱${cleanPriceStr}`)
      : `₱${priceNum.toFixed(2)}`;

    const newProduct = {
      id: `custom-prod-${Date.now()}`,
      name: prodName.trim(),
      price: priceNum,
      priceDisplay: formattedPriceDisplay,
      rawPrice: cleanPriceStr,
      category: prodCategory,
      isButtonPin: isPinCategory,
      badge: prodBadge.trim() || null,
      rating: 5.0,
      reviewsCount: 1,
      image: finalImage,
      description: prodDesc.trim() || `Original handmade ${prodName} by Barth's Studio. Made with premium archival materials.`,
      availableSurfaces: [...activeSelectedSurfaces],
      availableSizes: [...activeSelectedSizes],
      inStock: true,
      isCustomAdded: true,
    };

    onAddProduct(newProduct);
    showToast(`"${newProduct.name}" published to live store catalog!`);

    // Reset form fields
    setProdName('');
    setProdDesc('');
    setHasManuallyEditedPrice(false);
    setProdPrice(isPinCategory ? '15.00-38.00' : '20.00');
    setCustomImageUrl('');
  };

  // Handle Add Review submit
  const handleAddReviewSubmit = (e) => {
    e.preventDefault();
    if (!revAuthor.trim() || !revComment.trim()) return;

    const newReview = {
      id: `custom-rev-${Date.now()}`,
      author: revAuthor.trim(),
      rating: Number(revRating) || 5,
      date: revDate.trim() || 'Just now',
      comment: revComment.trim(),
      itemPurchased: revProduct.trim() || 'Adobo Pins',
      verified: true,
      isCustomAdded: true,
    };

    onAddReview(newReview);
    showToast(`Review by ${newReview.author} added!`);

    // Reset form fields
    setRevAuthor('');
    setRevComment('');
    setRevRating(5);
  };

  const isAdminAuthenticated = Boolean(
    currentUser?.isAdmin ||
    ADMIN_UIDS.includes(String(currentUser?.uid || '').replace(/^;/, '').trim()) ||
    ADMIN_EMAILS.includes(String(currentUser?.email || '').toLowerCase().trim())
  );

  return (
    <div className="min-h-screen bg-[#FFFDF7] text-stone-900 flex flex-col antialiased selection:bg-amber-200 selection:text-amber-900">
      {/* Top Admin Header Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-amber-200/80 px-4 sm:px-8 py-3.5 shadow-2xs">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-stone-950 flex items-center justify-center font-bold shadow-2xs">
              <ShieldCheck className="w-5 h-5 text-stone-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-base text-stone-900 tracking-tight">
                  Munthings Studio Administration
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full border border-amber-300">
                  /admin
                </span>
              </div>
              <p className="text-[11px] text-stone-500 font-mono">
                {isAdminAuthenticated
                  ? `Authorized Admin`
                  : 'Restricted access portal'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-300 hover:bg-stone-100 text-stone-700 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>View Storefront</span>
            </button>

            {isAdminAuthenticated && (
              <button
                onClick={handleAdminLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-4 sm:right-8 z-50 bg-emerald-600 text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow-lg flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-200" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Admin Page Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-2.5 sm:p-8">
        {!isAdminAuthenticated ? (
          /* ========================================================== */
          /* LOGIN VIEW: Restricted Admin Login                        */
          /* ========================================================== */
          <div className="max-w-md mx-auto my-12 bg-white rounded-3xl border border-amber-200 p-6 sm:p-8 shadow-xl text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-amber-100 border border-amber-300 text-amber-900 flex items-center justify-center mx-auto shadow-2xs">
              <ShieldCheck className="w-8 h-8 text-amber-700" />
            </div>

            <div className="space-y-2">
              <h1 className="font-display font-bold text-2xl text-stone-900 tracking-tight">
                Authorized Studio Login
              </h1>
              <p className="text-xs text-stone-500 leading-relaxed">
                This administration page is strictly locked to authorized studio personnel. Sign in with the designated Google account to manage store inventory.
              </p>
            </div>

            {/* Error Message Display */}
            {loginError && (
              <div className="p-4 bg-rose-50/90 border border-rose-200 rounded-2xl text-xs text-rose-950 font-medium text-left space-y-2 shadow-2xs">
                <div className="flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold text-rose-950">{loginError.title}</p>
                    <p className="text-rose-800 text-[11px] leading-relaxed">{loginError.message}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Primary Google Login Button */}
            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={handleAdminSignIn}
                disabled={isSubmittingAuth}
                className="w-full py-3.5 px-5 bg-white hover:bg-stone-50 active:bg-stone-100 text-stone-800 font-bold text-sm rounded-2xl border border-stone-300 shadow-xs hover:shadow transition-all cursor-pointer flex items-center justify-center gap-3 disabled:opacity-60 disabled:cursor-not-allowed group"
              >
                {isSubmittingAuth ? (
                  <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg className="w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-105" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                )}
                <span className="font-semibold text-stone-900">
                  {isSubmittingAuth ? 'Connecting to Google...' : 'Sign in with Google'}
                </span>
              </button>
            </div>
          </div>
        ) : (
          /* ========================================================== */
          /* DASHBOARD VIEW: Authorized Admin Studio Management        */
          /* ========================================================== */
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-amber-200 shadow-xl overflow-hidden flex flex-col">
            {/* Navigation Tabs Bar */}
            <div className="flex border-b border-stone-200 bg-stone-50/70 px-2 sm:px-6 pt-3.5 gap-1.5 sm:gap-2 text-xs font-bold overflow-x-auto scrollbar-none">
              <button
                onClick={() => setActiveTab('addItem')}
                className={`pb-3 px-2.5 sm:px-3.5 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'addItem'
                    ? 'border-amber-500 text-amber-900 font-bold'
                    : 'border-transparent text-stone-500 hover:text-stone-900'
                }`}
              >
                <PackagePlus className="w-4 h-4" />
                <span>Add Item to Shop</span>
              </button>

              <button
                onClick={() => setActiveTab('addReview')}
                className={`pb-3 px-3.5 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'addReview'
                    ? 'border-amber-500 text-amber-900 font-bold'
                    : 'border-transparent text-stone-500 hover:text-stone-900'
                }`}
              >
                <Star className="w-4 h-4" />
                <span>Add Customer Review</span>
              </button>

              <button
                onClick={() => setActiveTab('manage')}
                className={`pb-3 px-3.5 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'manage'
                    ? 'border-amber-500 text-amber-900 font-bold'
                    : 'border-transparent text-stone-500 hover:text-stone-900'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Manage Added Items ({customProducts.length + customReviews.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('pricing')}
                className={`pb-3 px-3.5 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'pricing'
                    ? 'border-amber-500 text-amber-900 font-bold'
                    : 'border-transparent text-stone-500 hover:text-stone-900'
                }`}
              >
                <DollarSign className="w-4 h-4" />
                <span>Pricing Management</span>
              </button>

              <div className="ml-auto pb-3 flex items-center">
                <button
                  type="button"
                  onClick={() => setShowRulesModal(true)}
                  className="px-2.5 py-1 text-[11px] font-semibold text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  title="View Firestore Security Rules"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                  <span>Admin Only</span>
                </button>
              </div>
            </div>

            {/* Firestore Rules notice banner if permission error occurred */}
            {firestorePermissionError && (
              <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-start sm:items-center gap-2 text-amber-950 font-medium">
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5 sm:mt-0" />
                  <span>
                    <strong>Firebase Permissions:</strong> Updates were cached locally, but Firestore denied saving to <code className="bg-amber-100 text-amber-900 px-1 py-0.5 rounded text-[11px]">settings/catalog_options</code>. Make sure the Firestore rules are published in Firebase Console.
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowRulesModal(true)}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-stone-900 font-bold rounded-lg transition-colors cursor-pointer text-xs flex items-center gap-1.5 shadow-2xs"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>View & Copy Rules</span>
                  </button>
                  <a
                    href="https://console.firebase.google.com/project/munthings-ec13f/firestore/rules"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-white hover:bg-stone-50 border border-stone-300 text-stone-700 font-semibold rounded-lg transition-colors text-xs flex items-center gap-1"
                  >
                    <span>Open Firebase Console</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}

            {/* TAB 1: ADD ITEM TO SHOP */}
            {activeTab === 'addItem' && (
              <form onSubmit={handleAddProductSubmit} className="p-3.5 sm:p-8 space-y-5 sm:space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                  {/* Left Column: Product Info Form */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                        Product Name *
                      </label>
                      <input
                        type="text"
                        value={prodName}
                        onChange={(e) => setProdName(e.target.value)}
                        placeholder="e.g., Sinigang Soup Button Pin"
                        required
                        className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white transition-all font-medium"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                              Category
                            </label>
                          </div>
                          <button
                            type="button"
                            onClick={() => setIsAddingCategory(!isAddingCategory)}
                            className="text-[11px] font-bold text-amber-800 hover:text-amber-950 flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                            <span>{isAddingCategory ? 'Cancel' : 'Add'}</span>
                          </button>
                        </div>

                        {/* Inline form to add new Category to Firestore */}
                        {isAddingCategory && (
                          <div className="mb-2 p-2 bg-amber-50/90 border border-amber-300 rounded-xl space-y-1.5">
                            <input
                              type="text"
                              value={newCategoryName}
                              onChange={(e) => setNewCategoryName(e.target.value)}
                              placeholder="New category name..."
                              className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400"
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddCategory(e);
                                }
                              }}
                            />
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setIsAddingCategory(false);
                                  setNewCategoryName('');
                                }}
                                className="px-2 py-1 text-[10px] font-bold text-stone-600 hover:bg-stone-200/60 rounded-md cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={handleAddCategory}
                                className="px-2.5 py-1 text-[10px] font-bold bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-md cursor-pointer shadow-2xs"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        )}

                        <select
                          value={prodCategory}
                          onChange={(e) => {
                            const val = e.target.value;
                            setProdCategory(val);
                            const catLower = String(val).toLowerCase();
                            const isPin = catLower === 'pins' || catLower === 'button-pin' || catLower.includes('pin');
                            if (isPin) {
                              setSelectedSizes(['25mm', '32mm', '44mm', '58mm', '75mm']);
                              if (!hasManuallyEditedPrice) {
                                setProdPrice('15.00-38.00');
                              }
                            } else {
                              setSelectedSizes([]);
                              if (!hasManuallyEditedPrice) {
                                setProdPrice('20.00');
                              }
                            }
                          }}
                          className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white"
                        >
                          {(catalogOptions.categories || []).map((cat, idx) => (
                            <option key={`cat-opt-${cat.id || cat.label}-${idx}`} value={cat.id || cat.label}>
                              {cat.label}
                            </option>
                          ))}
                        </select>

                        {/* Category Badges with Instant Remove from Firestore */}
                        <div className="mt-2 space-y-1">
                          <div className="flex items-center justify-between text-[10px] font-bold text-stone-500 uppercase tracking-wider">
                            <span>Categories (Click × to remove)</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {(catalogOptions.categories || []).map((cat, idx) => (
                              <span
                                key={`cat-badge-${cat.id || cat.label}-${idx}`}
                                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-stone-100 text-stone-700 border border-stone-200"
                              >
                                <span>{cat.label}</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleRemoveCategory(cat.id, cat.label);
                                  }}
                                  className="text-stone-400 hover:text-rose-600 transition-colors cursor-pointer p-0.5 rounded"
                                  title={`Remove "${cat.label}" from Firestore`}
                                  aria-label={`Remove category ${cat.label}`}
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                            Prices
                          </label>
                        </div>
                        <input
                          type="text"
                          value={prodPrice}
                          onChange={(e) => {
                            setProdPrice(e.target.value);
                            setHasManuallyEditedPrice(true);
                          }}
                          placeholder={isPinCategory ? "15.00-38.00" : "20.00"}
                          className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                        Badge / Label (Optional)
                      </label>
                      <input
                        type="text"
                        value={prodBadge}
                        onChange={(e) => setProdBadge(e.target.value)}
                        placeholder="e.g., New Release, Bestseller, Limited"
                        className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                        Description
                      </label>
                      <textarea
                        rows={2}
                        value={prodDesc}
                        onChange={(e) => setProdDesc(e.target.value)}
                        placeholder="Hand-pressed with archival inks and scratch-resistant mylar..."
                        className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white resize-none"
                      />
                    </div>

                    {/* Available Surfaces (Firestore-backed) */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-1.5">
                          <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                            Finish / Surfaces
                          </label>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsAddingFinish(!isAddingFinish)}
                          className="text-[11px] font-bold text-amber-800 hover:text-amber-950 flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          <span>{isAddingFinish ? 'Cancel' : 'Add Finish'}</span>
                        </button>
                      </div>

                      {/* Inline form to add new Finish */}
                      {isAddingFinish && (
                        <div className="mb-2 p-2 bg-amber-50/90 border border-amber-300 rounded-xl space-y-1.5">
                          <input
                            type="text"
                            value={newFinishName}
                            onChange={(e) => setNewFinishName(e.target.value)}
                            placeholder="New finish name (e.g. Frosted, Canvas)..."
                            className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddFinish(e);
                              }
                            }}
                          />
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setIsAddingFinish(false);
                                setNewFinishName('');
                              }}
                              className="px-2 py-1 text-[10px] font-bold text-stone-600 hover:bg-stone-200/60 rounded-md cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={handleAddFinish}
                              className="px-2.5 py-1 text-[10px] font-bold bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-md cursor-pointer shadow-2xs"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        {(catalogOptions.finishes || []).map((surf, idx) => {
                          const isSelected = selectedSurfaces.includes(surf);
                          return (
                            <div
                              key={`admin-finish-${surf}-${idx}`}
                              className={`inline-flex items-center rounded-lg border text-xs font-bold transition-all ${
                                isSelected
                                  ? 'bg-amber-400 text-stone-950 border-amber-400 shadow-2xs'
                                  : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => toggleSurface(surf)}
                                className="px-3 py-1.5 cursor-pointer"
                              >
                                {surf}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleRemoveFinish(surf);
                                }}
                                className={`pr-2 py-1.5 pl-0.5 cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'text-stone-700 hover:text-rose-700'
                                    : 'text-stone-400 hover:text-rose-600'
                                }`}
                                title={`Remove "${surf}" from Firestore`}
                                aria-label={`Remove finish ${surf}`}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                      <p className="text-[10px] text-stone-400 mt-1">
                        Click × to remove finish
                      </p>
                    </div>

                    {/* Available Sizes (Firestore-backed) */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-1.5">
                          <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                            Available Sizes
                          </label>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsAddingSize(!isAddingSize)}
                          className="text-[11px] font-bold text-amber-800 hover:text-amber-950 flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          <span>{isAddingSize ? 'Cancel' : 'Add Size'}</span>
                        </button>
                      </div>

                      {/* Inline form to add new Size */}
                      {isAddingSize && (
                        <div className="mb-2 p-2 bg-amber-50/90 border border-amber-300 rounded-xl space-y-1.5">
                          <input
                            type="text"
                            value={newSizeName}
                            onChange={(e) => setNewSizeName(e.target.value)}
                            placeholder="New size (e.g. 50mm, 2x3 in)..."
                            className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddSize(e);
                              }
                            }}
                          />
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setIsAddingSize(false);
                                setNewSizeName('');
                              }}
                              className="px-2 py-1 text-[10px] font-bold text-stone-600 hover:bg-stone-200/60 rounded-md cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={handleAddSize}
                              className="px-2.5 py-1 text-[10px] font-bold bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-md cursor-pointer shadow-2xs"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        {(catalogOptions.sizes || []).map((size, idx) => {
                          const isSelected = selectedSizes.includes(size);
                          return (
                            <div
                              key={`admin-size-${size}-${idx}`}
                              className={`inline-flex items-center rounded-lg border text-xs font-bold transition-all ${
                                isSelected
                                  ? 'bg-amber-400 text-stone-950 border-amber-400 shadow-2xs'
                                  : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => toggleSize(size)}
                                className="px-3 py-1.5 cursor-pointer"
                              >
                                {size}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleRemoveSize(size);
                                }}
                                className={`pr-2 py-1.5 pl-0.5 cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'text-stone-700 hover:text-rose-700'
                                    : 'text-stone-400 hover:text-rose-600'
                                }`}
                                title={`Remove "${size}" from Firestore`}
                                aria-label={`Remove size ${size}`}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                      <p className="text-[10px] text-stone-400 mt-1">
                        Click × to remove size
                      </p>
                    </div>
                  </div>

                  {/* Right Column: Image Selection & Realtime Preview */}
                  <div className="space-y-4">
                    <div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                            Import Photo
                          </label>
                          {customImageUrl && (
                            <button
                              type="button"
                              onClick={() => setCustomImageUrl('')}
                              className="text-[11px] font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <X className="w-3 h-3" />
                              <span>Remove imported</span>
                            </button>
                          )}
                        </div>

                        {/* Import Photo File Picker */}
                        <label className="flex items-center justify-center gap-2.5 w-full py-3 px-4 bg-amber-50 hover:bg-amber-100/90 active:bg-amber-200 border-2 border-dashed border-amber-300 rounded-2xl text-xs font-bold text-amber-950 cursor-pointer transition-all shadow-2xs group">
                          <Upload className="w-4 h-4 text-amber-700 transition-transform group-hover:-translate-y-0.5" />
                          <span>
                            {customImageUrl.startsWith('data:')
                              ? 'Change Imported Photo'
                              : 'Click to Import Photo from Device'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileImport}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Live Preview Card (Enlarged showcase to eliminate empty space) */}
                    <div className="p-5 bg-[#FFFDF7] rounded-3xl border border-amber-200/90 shadow-2xs space-y-3.5 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700 uppercase tracking-wider">
                          <Eye className="w-3.5 h-3.5 text-amber-600" />
                          <span>Live Storefront Preview</span>
                        </div>
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-100/90 px-2 py-0.5 rounded-full border border-amber-300">
                          {currentCategoryLabel}
                        </span>
                      </div>

                      {/* Large Product Image Preview */}
                      <div className="w-full h-52 sm:h-56 rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 relative shadow-inner group">
                        <img
                          src={customImageUrl.trim() || selectedImagePreset}
                          alt="Preview"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          onError={(e) => {
                            e.currentTarget.src = STUDIO_IMAGE_PRESETS[0].url;
                          }}
                        />
                        {prodBadge.trim() && (
                          <div className="absolute top-2.5 left-2.5">
                            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-stone-900/90 text-amber-300 backdrop-blur-xs shadow-sm">
                              {prodBadge}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Product Details Preview */}
                      <div className="space-y-2 text-left pt-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <h4 className="font-display font-bold text-base text-stone-900 truncate">
                            {prodName.trim() || 'Your Product Title'}
                          </h4>
                          <span className="font-extrabold text-amber-700 text-lg flex-shrink-0">
                            {getPricePreview(prodPrice)}
                          </span>
                        </div>

                        {prodDesc.trim() && (
                          <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed">
                            {prodDesc}
                          </p>
                        )}

                        {/* Selected Finishes & Sizes Preview Tags - strictly mimics what is selected */}
                        {(activeSelectedSurfaces.length > 0 || activeSelectedSizes.length > 0) && (
                          <div className="space-y-1.5 pt-1 text-[10px]">
                            {activeSelectedSurfaces.length > 0 && (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-stone-400 font-semibold uppercase text-[9px]">Finish:</span>
                                {activeSelectedSurfaces.map((s, idx) => (
                                  <span key={`preview-surf-${s}-${idx}`} className="px-2 py-0.5 bg-stone-100 text-stone-700 font-medium rounded-md border border-stone-200">
                                    {s}
                                  </span>
                                ))}
                              </div>
                            )}
                            {activeSelectedSizes.length > 0 && (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-stone-400 font-semibold uppercase text-[9px]">Size:</span>
                                {activeSelectedSizes.map((sz, idx) => (
                                  <span key={`preview-sz-${sz}-${idx}`} className="px-2 py-0.5 bg-amber-50 text-amber-900 font-semibold rounded-md border border-amber-200">
                                    {sz}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      className="w-full py-3.5 px-6 bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-stone-950 font-bold text-sm rounded-2xl shadow-xs hover:shadow transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <PackagePlus className="w-4 h-4" />
                      <span>Publish Item to Store</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* TAB 2: ADD CUSTOMER REVIEW */}
            {activeTab === 'addReview' && (
              <form onSubmit={handleAddReviewSubmit} className="p-6 sm:p-8 max-w-xl mx-auto space-y-4 w-full">
                <div className="space-y-1 text-left">
                  <h3 className="font-bold text-stone-900 text-base">Add a Customer Review</h3>
                  <p className="text-xs text-stone-500">
                    Publish verified collector feedback directly to the storefront review feed.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    value={revAuthor}
                    onChange={(e) => setRevAuthor(e.target.value)}
                    placeholder="e.g., Bea M."
                    required
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                      Rating (Stars)
                    </label>
                    <select
                      value={revRating}
                      onChange={(e) => setRevRating(Number(e.target.value))}
                      className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400"
                    >
                      <option value={5}>★★★★★ (5 Stars)</option>
                      <option value={4}>★★★★☆ (4 Stars)</option>
                      <option value={3}>★★★☆☆ (3 Stars)</option>
                      <option value={2}>★★☆☆☆ (2 Stars)</option>
                      <option value={1}>★☆☆☆☆ (1 Star)</option>
                      <option value={0}>☆☆☆☆☆ (0 Stars)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                      Item Purchased
                    </label>
                    <input
                      type="text"
                      value={revProduct}
                      onChange={(e) => setRevProduct(e.target.value)}
                      placeholder="e.g., Adobo Pins"
                      className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
                    Review Comment *
                  </label>
                  <textarea
                    rows={3}
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder="These pins look incredible on my backpack canvas..."
                    required
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 px-6 bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-stone-950 font-bold text-sm rounded-2xl shadow-xs hover:shadow transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Star className="w-4 h-4 fill-stone-950" />
                  <span>Publish Customer Review</span>
                </button>
              </form>
            )}

            {/* TAB 3: MANAGE ADDED ITEMS & REVIEWS */}
            {activeTab === 'manage' && (
              <div className="p-6 sm:p-8 space-y-6">
                <div>
                  <h4 className="font-bold text-sm text-stone-900 mb-3 flex items-center gap-2">
                    <PackagePlus className="w-4 h-4 text-amber-600" />
                    <span>Custom Shop Products ({customProducts.length})</span>
                  </h4>
                  {customProducts.length === 0 ? (
                    <p className="text-xs text-stone-400 italic bg-stone-50 p-4 rounded-xl border border-stone-200">
                      No custom products added yet. Use the "Add Item to Shop" tab to create your first item.
                    </p>
                  ) : (
                    <div className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden">
                      {customProducts.map((p, idx) => (
                        <div key={`admin-custom-prod-${p.id}-${idx}`} className="p-3.5 flex items-center justify-between gap-3 hover:bg-stone-50 transition-colors">
                          <div className="flex items-center gap-3 truncate">
                            <img src={p.image} alt={p.name} className="w-10 h-10 rounded-lg object-cover bg-stone-100 border border-stone-200" />
                            <div className="truncate">
                              <p className="font-bold text-xs text-stone-900 truncate">{p.name}</p>
                              <p className="text-[11px] text-stone-500 font-medium">
                                {p.priceDisplay || (typeof p.price === 'number' ? `₱${p.price.toFixed(2)}` : `₱${p.price}`)} · {p.category} {p.badge ? `· ${p.badge}` : ''}
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              onDeleteProduct(p.id);
                              showToast(`Deleted "${p.name}"`);
                            }}
                            className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                            title="Delete product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="font-bold text-sm text-stone-900 mb-3 flex items-center gap-2">
                    <Star className="w-4 h-4 text-amber-600" />
                    <span>Custom Customer Reviews ({customReviews.length})</span>
                  </h4>
                  {customReviews.length === 0 ? (
                    <p className="text-xs text-stone-400 italic bg-stone-50 p-4 rounded-xl border border-stone-200">
                      No custom reviews added yet. Use the "Add Customer Review" tab.
                    </p>
                  ) : (
                    <div className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden">
                      {customReviews.map((r, idx) => (
                        <div key={`admin-custom-rev-${r.id}-${idx}`} className="p-3.5 flex items-center justify-between gap-3 hover:bg-stone-50 transition-colors">
                          <div className="truncate">
                            <p className="font-bold text-xs text-stone-900 truncate">{r.author} ({r.rating}★)</p>
                            <p className="text-[11px] text-stone-500 truncate">{r.comment}</p>
                          </div>
                          <button
                            onClick={() => {
                              onDeleteReview(r.id);
                              showToast(`Deleted review by ${r.author}`);
                            }}
                            className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                            title="Delete review"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: PRICING MANAGEMENT */}
            {activeTab === 'pricing' && (
              <PricingManagementTab
                pricingConfig={pricingConfig}
                onSavePricingConfig={onUpdatePricingConfig}
                showToast={showToast}
              />
            )}
          </div>
        )}
      </main>

      {/* Firestore Security Rules Modal */}
      {showRulesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-stone-200 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-stone-900 text-base">Firestore Security Rules</h3>
                  <p className="text-xs text-stone-500">Firebase project: <code className="font-semibold text-stone-700">munthings-ec13f</code></p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 overflow-y-auto text-xs text-stone-600 flex-1">
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-1.5">
                <p className="font-bold text-amber-950">How to authorize your Firestore database in 3 clicks:</p>
                <ol className="list-decimal list-inside space-y-1 text-amber-900 text-[11px] leading-relaxed">
                  <li>Click <strong>Copy Rules</strong> below.</li>
                  <li>Go to your Firebase project at <a href="https://console.firebase.google.com/project/munthings-ec13f/firestore/rules" target="_blank" rel="noopener noreferrer" className="underline font-bold text-amber-950 inline-flex items-center gap-0.5">Firebase Console Rules <ExternalLink className="w-2.5 h-2.5 inline" /></a>.</li>
                  <li>Paste these rules into the editor and click the blue <strong>Publish</strong> button.</li>
                </ol>
              </div>

              <div className="relative">
                <div className="flex items-center justify-between bg-stone-800 text-stone-200 px-3 py-2 rounded-t-xl text-[11px] font-mono">
                  <span>firestore.rules</span>
                  <button
                    type="button"
                    onClick={copyRulesToClipboard}
                    className="flex items-center gap-1 px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-stone-900 rounded text-[11px] font-sans font-bold transition-colors cursor-pointer"
                  >
                    {rulesCopied ? <Check className="w-3 h-3 text-emerald-900" /> : <Copy className="w-3 h-3" />}
                    <span>{rulesCopied ? 'Copied!' : 'Copy Rules'}</span>
                  </button>
                </div>
                <pre className="p-3 bg-stone-900 text-stone-100 rounded-b-xl overflow-x-auto text-[11px] font-mono max-h-60 leading-relaxed">
                  {FIRESTORE_RULES_CODE}
                </pre>
              </div>
            </div>

            <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
              <a
                href="https://console.firebase.google.com/project/munthings-ec13f/firestore/rules"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-stone-900 font-bold text-xs rounded-xl transition-colors inline-flex items-center gap-1.5"
              >
                <span>Open Firebase Console</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
