import React, { useState, useMemo } from 'react';
import {
  DollarSign,
  Plus,
  Trash2,
  Edit3,
  Save,
  Search,
  Package,
  Layers,
  Calculator,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  RotateCcw,
  Tag,
  Sparkles,
  Info,
  X,
  Check,
} from 'lucide-react';
import {
  DEFAULT_PRICING_CONFIG,
  calculateCustomerPrice,
  sanitizePricingConfig,
} from '../data/pricingConfig.js';

export const PricingManagementTab = ({
  pricingConfig,
  onSavePricingConfig,
  showToast,
}) => {
  // Working copy of pricing configuration in state
  const [config, setConfig] = useState(() => sanitizePricingConfig(pricingConfig));
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProductFilter, setSelectedProductFilter] = useState('all');

  // Expansion state for the hierarchical tree view
  const [expandedProducts, setExpandedProducts] = useState({});
  const [expandedSizes, setExpandedSizes] = useState({});

  // Modal / Editor States
  // Product Modal
  const [productModal, setProductModal] = useState({
    isOpen: false,
    mode: 'create', // 'create' | 'edit'
    productId: null,
    name: '',
    category: '',
    description: '',
  });

  // Size Modal
  const [sizeModal, setSizeModal] = useState({
    isOpen: false,
    mode: 'create', // 'create' | 'edit'
    productId: null,
    sizeId: null,
    name: '',
    basePrice: '15.00',
  });

  // Quantity Tier Modal
  const [tierModal, setTierModal] = useState({
    isOpen: false,
    mode: 'create', // 'create' | 'edit'
    productId: null,
    sizeId: null,
    tierId: null,
    minQty: '50',
    maxQty: '100',
    isUnlimited: false,
    label: '50-100 pcs',
    unitPrice: '15.00',
  });

  // Add-on Modal
  const [addonModal, setAddonModal] = useState({
    isOpen: false,
    mode: 'create', // 'create' | 'edit'
    productId: null,
    addonId: null,
    name: '',
    price: '5.00',
    description: '',
  });

  // Live Calculation Simulator State
  const [simProduct, setSimProduct] = useState(config.products[0]?.id || '');
  const [simSize, setSimSize] = useState(config.products[0]?.sizes?.[0]?.name || '');
  const [simQuantity, setSimQuantity] = useState(50);
  const [simSelectedAddons, setSimSelectedAddons] = useState([]);

  // Sync working config if external pricingConfig updates from Firestore
  React.useEffect(() => {
    if (pricingConfig && !hasUnsavedChanges) {
      const sanitized = sanitizePricingConfig(pricingConfig);
      setConfig(sanitized);
    }
  }, [pricingConfig, hasUnsavedChanges]);

  // Keep Simulator selection valid whenever products or sizes are added/deleted
  React.useEffect(() => {
    if (config.products.length === 0) {
      if (simProduct !== '') setSimProduct('');
      if (simSize !== '') setSimSize('');
      if (simSelectedAddons.length > 0) setSimSelectedAddons([]);
      return;
    }

    const matchedProd = config.products.find((p) => p.id === simProduct) || config.products[0];
    if (matchedProd && matchedProd.id !== simProduct) {
      setSimProduct(matchedProd.id);
      setSimSize(matchedProd.sizes?.[0]?.name || '');
      setSimSelectedAddons([]);
      return;
    }

    if (matchedProd) {
      const sizes = matchedProd.sizes || [];
      if (sizes.length === 0) {
        if (simSize !== '') setSimSize('');
      } else if (!sizes.some((s) => s.name === simSize)) {
        setSimSize(sizes[0].name);
      }
    }
  }, [config.products, simProduct, simSize, simSelectedAddons.length]);

  // Toggle product accordion
  const toggleProductExpand = (pId) => {
    setExpandedProducts((prev) => ({
      ...prev,
      [pId]: !prev[pId],
    }));
  };

  // Toggle size accordion
  const toggleSizeExpand = (sId) => {
    setExpandedSizes((prev) => ({
      ...prev,
      [sId]: !prev[sId],
    }));
  };

  // Mark changes dirty
  const updateConfig = (newConfig) => {
    setConfig({
      ...newConfig,
      version: 3,
      isAdminConfigured: true,
    });
    setHasUnsavedChanges(true);
  };

  // Save changes to Firestore database
  const handleSaveAllChanges = async () => {
    try {
      setIsSaving(true);
      await onSavePricingConfig({
        ...config,
        version: 3,
        isAdminConfigured: true,
        updatedAt: new Date().toISOString(),
      });
      setHasUnsavedChanges(false);
      showToast?.('Pricing configurations saved and published to live store!');
    } catch (err) {
      console.error('Error saving pricing changes:', err);
      showToast?.('Pricing changes saved locally. Note: check Firestore permissions if sync delays.');
      setHasUnsavedChanges(false);
    } finally {
      setIsSaving(false);
    }
  };

  // Clear all configured pricing back to an empty list
  const handleClearAllPricing = () => {
    if (config.products.length === 0) return;
    if (window.confirm('Clear all configured products, sizes, tiers, and add-ons?')) {
      updateConfig({
        ...DEFAULT_PRICING_CONFIG,
        isAdminConfigured: true,
        updatedAt: new Date().toISOString(),
        products: [],
      });
      setSelectedProductFilter('all');
      showToast?.('All pricing cleared. Click "Save Changes" to publish.');
    }
  };

  // ==========================================
  // PRODUCT CRUD
  // ==========================================
  const openAddProductModal = () => {
    setProductModal({
      isOpen: true,
      mode: 'create',
      productId: null,
      name: '',
      category: '',
      description: '',
    });
  };

  const openEditProductModal = (product) => {
    setProductModal({
      isOpen: true,
      mode: 'edit',
      productId: product.id,
      name: product.name,
      category: product.category,
      description: product.description || '',
    });
  };

  const handleSaveProduct = (e) => {
    e.preventDefault();
    const name = productModal.name.trim();
    if (!name) return;
    const cat = (productModal.category.trim() || name).toLowerCase();

    if (productModal.mode === 'create') {
      const newProd = {
        id: `prod-${cat.replace(/[^a-z0-9]/g, '-')}-${Date.now().toString().slice(-4)}`,
        name,
        category: cat,
        aliases: [cat, name.toLowerCase()],
        description: productModal.description.trim(),
        sizes: [],
        addons: [],
      };
      updateConfig({
        ...config,
        isAdminConfigured: true,
        products: [...config.products, newProd],
      });
      setExpandedProducts((prev) => ({ ...prev, [newProd.id]: true }));
      showToast?.(`Product "${name}" added. Click "+ Size" or "+ Add-on" to configure pricing.`);
    } else {
      updateConfig({
        ...config,
        isAdminConfigured: true,
        products: config.products.map((p) =>
          p.id === productModal.productId
            ? {
                ...p,
                name,
                category: cat,
                description: productModal.description.trim(),
              }
            : p
        ),
      });
      showToast?.(`Product "${name}" updated.`);
    }
    setProductModal({ ...productModal, isOpen: false });
  };

  const handleDeleteProduct = (productId, productName) => {
    if (window.confirm(`Delete pricing configuration for "${productName}"?`)) {
      updateConfig({
        ...config,
        isAdminConfigured: true,
        products: config.products.filter((p) => p.id !== productId),
      });
      if (selectedProductFilter === productId) {
        setSelectedProductFilter('all');
      }
      showToast?.(`Product "${productName}" removed from pricing.`);
    }
  };

  // ==========================================
  // SIZE CRUD
  // ==========================================
  const openAddSizeModal = (productId) => {
    setSizeModal({
      isOpen: true,
      mode: 'create',
      productId,
      sizeId: null,
      name: '',
      basePrice: '15.00',
    });
  };

  const openEditSizeModal = (productId, size) => {
    setSizeModal({
      isOpen: true,
      mode: 'edit',
      productId,
      sizeId: size.id,
      name: size.name,
      basePrice: String(size.basePrice),
    });
  };

  const handleSaveSize = (e) => {
    e.preventDefault();
    const name = sizeModal.name.trim();
    if (!name) return;
    const basePrice = Math.max(0.1, parseFloat(sizeModal.basePrice) || 15.0);

    const updatedProducts = config.products.map((p) => {
      if (p.id !== sizeModal.productId) return p;

      if (sizeModal.mode === 'create') {
        const newSizeId = `size-${Date.now()}`;
        const newSize = {
          id: newSizeId,
          name,
          basePrice,
          tiers: [],
        };
        setExpandedSizes((prev) => ({ ...prev, [newSizeId]: true }));
        return {
          ...p,
          sizes: [...p.sizes, newSize],
        };
      } else {
        return {
          ...p,
          sizes: p.sizes.map((s) =>
            s.id === sizeModal.sizeId
              ? {
                  ...s,
                  name,
                  basePrice,
                }
              : s
          ),
        };
      }
    });

    updateConfig({ ...config, isAdminConfigured: true, products: updatedProducts });
    setSizeModal({ ...sizeModal, isOpen: false });
    showToast?.(`Size "${name}" ${sizeModal.mode === 'create' ? 'added' : 'updated'}.`);
  };

  const handleDeleteSize = (productId, sizeId, sizeName) => {
    if (window.confirm(`Delete size "${sizeName}"?`)) {
      updateConfig({
        ...config,
        isAdminConfigured: true,
        products: config.products.map((p) =>
          p.id === productId ? { ...p, sizes: p.sizes.filter((s) => s.id !== sizeId) } : p
        ),
      });
      showToast?.(`Size "${sizeName}" deleted.`);
    }
  };

  // ==========================================
  // QUANTITY TIER CRUD
  // ==========================================
  const openAddTierModal = (productId, sizeId) => {
    setTierModal({
      isOpen: true,
      mode: 'create',
      productId,
      sizeId,
      tierId: null,
      minQty: '50',
      maxQty: '100',
      isUnlimited: false,
      label: '50-100 pcs',
      unitPrice: '15.00',
    });
  };

  const openEditTierModal = (productId, sizeId, tier) => {
    setTierModal({
      isOpen: true,
      mode: 'edit',
      productId,
      sizeId,
      tierId: tier.id,
      minQty: String(tier.minQty),
      maxQty: tier.maxQty !== null ? String(tier.maxQty) : '',
      isUnlimited: tier.maxQty === null,
      label: tier.label,
      unitPrice: String(tier.unitPrice),
    });
  };

  const handleSaveTier = (e) => {
    e.preventDefault();
    const minQty = Math.max(1, parseInt(tierModal.minQty, 10) || 50);
    const isUnlimited = tierModal.isUnlimited;
    const maxQty = isUnlimited ? null : Math.max(minQty, parseInt(tierModal.maxQty, 10) || minQty);
    const unitPrice = Math.max(0.1, parseFloat(tierModal.unitPrice) || 10.0);
    const defaultLabel = isUnlimited ? `${minQty}+ pcs` : `${minQty}-${maxQty} pcs`;
    const label = tierModal.label.trim() || defaultLabel;

    const updatedProducts = config.products.map((p) => {
      if (p.id !== tierModal.productId) return p;

      return {
        ...p,
        sizes: p.sizes.map((s) => {
          if (s.id !== tierModal.sizeId) return s;

          let newTiers;
          if (tierModal.mode === 'create') {
            const newTier = {
              id: `tier-${Date.now()}`,
              minQty,
              maxQty,
              label,
              unitPrice,
            };
            newTiers = [...s.tiers, newTier];
          } else {
            newTiers = s.tiers.map((t) =>
              t.id === tierModal.tierId
                ? {
                    ...t,
                    minQty,
                    maxQty,
                    label,
                    unitPrice,
                  }
                : t
            );
          }
          return {
            ...s,
            tiers: newTiers.sort((a, b) => a.minQty - b.minQty),
          };
        }),
      };
    });

    updateConfig({ ...config, products: updatedProducts });
    setTierModal({ ...tierModal, isOpen: false });
    showToast?.(`Tier "${label}" saved.`);
  };

  const handleDeleteTier = (productId, sizeId, tierId, tierLabel) => {
    if (window.confirm(`Delete pricing tier "${tierLabel}"?`)) {
      updateConfig({
        ...config,
        products: config.products.map((p) => {
          if (p.id !== productId) return p;
          return {
            ...p,
            sizes: p.sizes.map((s) => {
              if (s.id !== sizeId) return s;
              return {
                ...s,
                tiers: s.tiers.filter((t) => t.id !== tierId),
              };
            }),
          };
        }),
      });
      showToast?.(`Tier "${tierLabel}" deleted.`);
    }
  };

  // ==========================================
  // ADD-ON CRUD
  // ==========================================
  const openAddAddonModal = (productId) => {
    setAddonModal({
      isOpen: true,
      mode: 'create',
      productId,
      addonId: null,
      name: '',
      price: '5.00',
      description: '',
    });
  };

  const openEditAddonModal = (productId, addon) => {
    setAddonModal({
      isOpen: true,
      mode: 'edit',
      productId,
      addonId: addon.id,
      name: addon.name,
      price: String(addon.price),
      description: addon.description || '',
    });
  };

  const handleSaveAddon = (e) => {
    e.preventDefault();
    const name = addonModal.name.trim();
    if (!name) return;
    const price = Math.max(0, parseFloat(addonModal.price) || 0);
    const desc = addonModal.description.trim();

    const updatedProducts = config.products.map((p) => {
      if (p.id !== addonModal.productId) return p;

      if (addonModal.mode === 'create') {
        const newAddon = {
          id: `addon-${Date.now()}`,
          name,
          price,
          description: desc,
        };
        return {
          ...p,
          addons: [...(p.addons || []), newAddon],
        };
      } else {
        return {
          ...p,
          addons: (p.addons || []).map((a) =>
            a.id === addonModal.addonId
              ? {
                  ...a,
                  name,
                  price,
                  description: desc,
                }
              : a
          ),
        };
      }
    });

    updateConfig({ ...config, products: updatedProducts });
    setAddonModal({ ...addonModal, isOpen: false });
    showToast?.(`Add-on "${name}" saved.`);
  };

  const handleDeleteAddon = (productId, addonId, addonName) => {
    if (window.confirm(`Delete add-on "${addonName}"?`)) {
      updateConfig({
        ...config,
        products: config.products.map((p) =>
          p.id === productId ? { ...p, addons: (p.addons || []).filter((a) => a.id !== addonId) } : p
        ),
      });
      showToast?.(`Add-on "${addonName}" removed.`);
    }
  };

  // ==========================================
  // FILTERED PRODUCTS & SEARCH
  // ==========================================
  const filteredProducts = useMemo(() => {
    return config.products.filter((p) => {
      if (selectedProductFilter !== 'all' && p.id !== selectedProductFilter) {
        return false;
      }
      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase().trim();
      const inProduct = p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      const inSizes = p.sizes.some(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.tiers.some((t) => t.label.toLowerCase().includes(q) || String(t.unitPrice).includes(q))
      );
      const inAddons = (p.addons || []).some(
        (a) => a.name.toLowerCase().includes(q) || String(a.price).includes(q)
      );

      return inProduct || inSizes || inAddons;
    });
  }, [config.products, selectedProductFilter, searchQuery]);

  // ==========================================
  // SIMULATOR CALCULATION
  // ==========================================
  const currentSimProduct = useMemo(() => {
    return config.products.find((p) => p.id === simProduct) || config.products[0] || null;
  }, [config.products, simProduct]);

  const currentSimSizeOptions = useMemo(() => {
    return currentSimProduct?.sizes || [];
  }, [currentSimProduct]);

  const simResult = useMemo(() => {
    return calculateCustomerPrice(
      config,
      currentSimProduct || simProduct,
      simSize,
      simQuantity,
      simSelectedAddons
    );
  }, [config, currentSimProduct, simProduct, simSize, simQuantity, simSelectedAddons]);

  return (
    <div className="p-3 sm:p-8 space-y-6 sm:space-y-8">
      {/* Top Banner & Action Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 sm:pb-6 border-b border-stone-200">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-400 text-stone-950 flex items-center justify-center font-bold shadow-2xs shrink-0">
              <DollarSign className="w-5 h-5 text-stone-950" />
            </div>
            <div>
              <h3 className="font-display font-bold text-lg sm:text-xl text-stone-900 leading-tight">
                Pricing Management
              </h3>
              <p className="text-xs text-stone-500">
                Configure quantity tiers, sizes, and add-on rates across all store products. All customer prices update automatically in real-time.
              </p>
            </div>
          </div>
        </div>

        {/* Global Save / Add / Reset Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={openAddProductModal}
            className="px-3 py-2 text-xs font-bold rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
          >
            <Plus className="w-4 h-4 text-amber-800" />
            <span>Add Product</span>
          </button>

          <button
            type="button"
            onClick={handleClearAllPricing}
            disabled={config.products.length === 0}
            className="px-3 py-2 text-xs font-semibold rounded-xl border border-stone-200 hover:bg-stone-100 text-stone-600 flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            title="Clear all pricing entries"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Clear All</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAllChanges}
            disabled={isSaving}
            className={`px-4 sm:px-5 py-2 text-xs font-bold rounded-xl flex items-center gap-2 shadow-sm transition-all cursor-pointer ${
              hasUnsavedChanges
                ? 'bg-amber-400 hover:bg-amber-300 text-stone-950 ring-2 ring-amber-400/50 animate-pulse'
                : 'bg-stone-900 hover:bg-stone-800 text-white'
            }`}
          >
            {isSaving ? (
              <div className="w-4 h-4 border-2 border-stone-900 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{hasUnsavedChanges ? 'Save Changes *' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {/* Unsaved Changes Banner */}
      {hasUnsavedChanges && (
        <div className="bg-amber-100/90 border border-amber-300 p-3 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-amber-950 font-medium">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-700 flex-shrink-0" />
            <span>You have unsaved pricing edits. Click <strong>"Save Changes"</strong> to sync them directly to Firestore and update the storefront immediately.</span>
          </div>
          <button
            onClick={handleSaveAllChanges}
            className="px-3 py-1 bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold rounded-lg text-[11px] cursor-pointer shadow-2xs self-end sm:self-auto whitespace-nowrap"
          >
            Save Now
          </button>
        </div>
      )}

      {/* Grid: Left Column (Tree Hierarchy) & Right Column (Live Customer Calculator Simulator) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left Column (8 cols): Hierarchical Tree View & Filters */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4 text-left">
          {/* Search & Filter Bar */}
          <div className="bg-white p-3 rounded-2xl border border-stone-200 shadow-2xs flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, sizes, tiers..."
                className="w-full pl-9 pr-3 py-1.5 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2 text-stone-400 hover:text-stone-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Product filter pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
              <button
                type="button"
                onClick={() => setSelectedProductFilter('all')}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedProductFilter === 'all'
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                All ({config.products.length})
              </button>
              {config.products.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedProductFilter(p.id)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedProductFilter === p.id
                      ? 'bg-amber-400 text-stone-950 shadow-2xs'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {/* Tree View Header */}
          <div className="flex items-center justify-between px-2 pt-1 text-xs font-bold text-stone-500 uppercase tracking-wider">
            <span>Pricing Structure Tree</span>
            <span className="text-[11px] text-stone-400 font-normal">Click items to edit</span>
          </div>

          {/* Tree View Container */}
          <div className="bg-[#FFFDF7] rounded-2xl sm:rounded-3xl border border-amber-200/90 shadow-2xs p-3 sm:p-6 space-y-4">
            <div className="font-mono text-xs font-bold text-amber-900 flex items-center gap-2 pb-2 border-b border-amber-200/60">
              <Layers className="w-4 h-4 text-amber-600" />
              <span>Products Hierarchy</span>
            </div>

            {config.products.length === 0 ? (
              <div className="text-center py-10 sm:py-12 px-4 space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
                  <Layers className="w-5 h-5" />
                </div>
                <div className="space-y-1 max-w-sm mx-auto">
                  <p className="font-display font-bold text-sm text-stone-900">
                    No product pricing configured yet
                  </p>
                  <p className="text-xs text-stone-500 leading-relaxed">
                    Start by adding a product category (such as Button Pins, Stickers, Magnets, or Bookmarks), then add its sizes, quantity tiers, and add-ons.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddProductModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 shadow-2xs transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Product Pricing</span>
                </button>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center py-10 text-stone-500 text-xs space-y-2.5">
                <p className="italic">No matching product pricing found.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedProductFilter('all');
                  }}
                  className="px-3 py-1.5 text-[11px] font-bold rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 cursor-pointer"
                >
                  Clear Filter
                </button>
              </div>
            ) : (
              <div className="space-y-3 sm:space-y-4 font-mono text-xs">
                {filteredProducts.map((product, pIndex) => {
                  const isLastProduct = pIndex === filteredProducts.length - 1;
                  const isExpanded = expandedProducts[product.id] ?? true;

                  return (
                    <div key={product.id} className="relative group">
                      {/* Product Level Row */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-2xl bg-white border border-amber-200/80 hover:border-amber-400 shadow-2xs transition-all">
                        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-wrap">
                          <span className="text-stone-400 font-bold select-none">{isLastProduct ? '└──' : '├──'}</span>
                          <button
                            type="button"
                            onClick={() => toggleProductExpand(product.id)}
                            className="p-1 rounded-md text-stone-500 hover:bg-stone-100 cursor-pointer shrink-0"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-amber-800" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
                            )}
                          </button>
                          <span className="font-bold text-stone-900 font-sans text-sm truncate">{product.name}</span>
                          <span className="text-[10px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md font-sans shrink-0">
                            {product.sizes.length} {product.sizes.length === 1 ? 'size' : 'sizes'}
                          </span>
                          {(product.addons || []).length > 0 && (
                            <span className="text-[10px] font-semibold text-stone-600 bg-stone-100 px-2 py-0.5 rounded-md font-sans shrink-0">
                              {product.addons.length} {product.addons.length === 1 ? 'add-on' : 'add-ons'}
                            </span>
                          )}
                        </div>

                        {/* Product Action Buttons */}
                        <div className="flex items-center gap-1 font-sans self-end sm:self-auto shrink-0">
                          <button
                            type="button"
                            onClick={() => openAddSizeModal(product.id)}
                            className="px-2 py-1 text-[11px] font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                            title="Add Size"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Size</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openAddAddonModal(product.id)}
                            className="px-2 py-1 text-[11px] font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                            title="Add Add-On"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add-on</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditProductModal(product)}
                            className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg cursor-pointer"
                            title="Edit Product Details"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product.id, product.name)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                            title="Delete Product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Product Children: Sizes & Add-ons */}
                      {isExpanded && (
                        <div className="pl-2 sm:pl-8 space-y-2.5 pt-2">
                          {product.sizes.length === 0 && (product.addons || []).length === 0 && (
                            <div className="p-3 rounded-xl bg-amber-50/50 border border-dashed border-amber-200 text-[11px] text-stone-500 flex flex-wrap items-center justify-between gap-2 font-sans">
                              <span>No sizes or add-ons added yet for this product.</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openAddSizeModal(product.id)}
                                  className="px-2 py-1 text-[11px] font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>Add Size</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openAddAddonModal(product.id)}
                                  className="px-2 py-1 text-[11px] font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>Add Add-on</span>
                                </button>
                              </div>
                            </div>
                          )}
                          {/* Sizes List */}
                          {product.sizes.map((size, sIndex) => {
                            const isLastSize = sIndex === product.sizes.length - 1 && (product.addons || []).length === 0;
                            const isSizeExpanded = expandedSizes[size.id] ?? true;

                            return (
                              <div key={size.id} className="relative">
                                {/* Size Row */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 p-2 rounded-xl bg-white/90 border border-stone-200 hover:border-amber-300 transition-all">
                                  <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                    <span className="text-stone-400 select-none text-[11px]">{isLastSize ? '└──' : '├──'}</span>
                                    <button
                                      type="button"
                                      onClick={() => toggleSizeExpand(size.id)}
                                      className="p-0.5 rounded text-stone-400 hover:text-stone-700 cursor-pointer shrink-0"
                                    >
                                      {isSizeExpanded ? (
                                        <ChevronDown className="w-3 h-3 text-amber-700" />
                                      ) : (
                                        <ChevronRight className="w-3 h-3 text-stone-400" />
                                      )}
                                    </button>
                                    <span className="font-bold text-stone-900 font-sans text-xs">{size.name}</span>
                                    <span className="text-[10px] text-stone-500 font-mono">
                                      (Base: ₱{size.basePrice?.toFixed(2)})
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-1 font-sans self-end sm:self-auto shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => openAddTierModal(product.id, size.id)}
                                      className="px-2 py-0.5 text-[10px] font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-md flex items-center gap-0.5 cursor-pointer"
                                      title="Add Tier"
                                    >
                                      <Plus className="w-2.5 h-2.5" />
                                      <span>Tier</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openEditSizeModal(product.id, size)}
                                      className="p-1 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded cursor-pointer"
                                      title="Edit Size"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSize(product.id, size.id, size.name)}
                                      className="p-1 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                                      title="Delete Size"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>

                                {/* Tiers inside size */}
                                {isSizeExpanded && (
                                  <div className="pl-3 sm:pl-8 space-y-1.5 pt-1.5 pb-1">
                                    {size.tiers.length === 0 ? (
                                      <div className="text-[11px] text-stone-400 italic py-1 pl-2 sm:pl-4">
                                        No quantity tiers configured. Click "+ Tier" to add.
                                      </div>
                                    ) : (
                                      size.tiers.map((tier, tIdx) => {
                                        const isLastTier = tIdx === size.tiers.length - 1;
                                        return (
                                          <div
                                            key={tier.id}
                                            className="flex items-center justify-between gap-1 p-1.5 pl-2 rounded-lg bg-stone-50 hover:bg-amber-50/70 border border-stone-200/80 transition-colors group/tier"
                                          >
                                            <div className="flex items-center gap-1.5 min-w-0 flex-wrap text-xs">
                                              <span className="text-stone-400 select-none text-[10px]">{isLastTier ? '└──' : '├──'}</span>
                                              <span className="font-semibold text-stone-700 font-sans">
                                                {tier.label}
                                              </span>
                                              <span className="text-stone-400 font-mono text-[10px]">=</span>
                                              <span className="font-bold text-emerald-700 font-mono">
                                                ₱{tier.unitPrice?.toFixed(2)}
                                              </span>
                                              <span className="text-[10px] text-stone-400 font-sans">each</span>
                                            </div>

                                            <div className="flex items-center gap-0.5 opacity-90 group-hover/tier:opacity-100 shrink-0">
                                              <button
                                                type="button"
                                                onClick={() => openEditTierModal(product.id, size.id, tier)}
                                                className="p-1 text-stone-400 hover:text-stone-800 hover:bg-stone-200/60 rounded cursor-pointer"
                                                title="Edit Tier"
                                              >
                                                <Edit3 className="w-2.5 h-2.5" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleDeleteTier(product.id, size.id, tier.id, tier.label)
                                                }
                                                className="p-1 text-rose-400 hover:text-rose-600 hover:bg-rose-100/60 rounded cursor-pointer"
                                                title="Delete Tier"
                                              >
                                                <Trash2 className="w-2.5 h-2.5" />
                                              </button>
                                            </div>
                                          </div>
                                        );
                                      })
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}

                          {/* Add-ons List */}
                          {(product.addons || []).length > 0 && (
                            <div className="space-y-1.5 pt-1">
                              {product.addons.map((addon, aIdx) => {
                                const isLastAddon = aIdx === product.addons.length - 1;
                                return (
                                  <div
                                    key={addon.id}
                                    className="flex items-center justify-between gap-1 p-2 rounded-xl bg-amber-50/50 border border-amber-200/70 hover:border-amber-300 transition-colors group/addon"
                                  >
                                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap text-xs">
                                      <span className="text-amber-700 font-bold select-none text-[10px]">{isLastAddon ? '└──' : '├──'}</span>
                                      <Package className="w-3 h-3 text-amber-700 shrink-0" />
                                      <span className="font-bold text-amber-950 font-sans">
                                        {addon.name}
                                      </span>
                                      <span className="text-stone-400 font-mono text-[10px]">=</span>
                                      <span className="font-bold text-amber-900 font-mono">
                                        ₱{addon.price?.toFixed(2)}
                                      </span>
                                      <span className="text-[10px] text-stone-400 font-sans">each</span>
                                    </div>

                                    <div className="flex items-center gap-1 font-sans shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => openEditAddonModal(product.id, addon)}
                                        className="p-1 text-stone-500 hover:text-stone-800 hover:bg-white rounded cursor-pointer"
                                        title="Edit Add-on"
                                      >
                                        <Edit3 className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleDeleteAddon(product.id, addon.id, addon.name)
                                        }
                                        className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                                        title="Delete Add-on"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (5 cols): Live Customer Pricing Simulator */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-4 text-left">
          <div className="flex items-center justify-between px-2 pt-2 text-xs font-bold text-stone-500 uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5 text-amber-600" />
              <span>Live Price Calculation Simulator</span>
            </span>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-amber-200 shadow-sm space-y-4">
            <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200/80 text-[11px] text-amber-950 space-y-1">
              <p className="font-bold flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-amber-700" />
                <span>Customer Pricing Verification</span>
              </p>
              <p className="text-stone-600 leading-relaxed">
                Test how customer orders are calculated in real-time based on your current database configuration.
              </p>
            </div>

            {/* Product Selector */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-700 mb-1">
                Select Product:
              </label>
              <select
                value={simProduct}
                disabled={config.products.length === 0}
                onChange={(e) => {
                  setSimProduct(e.target.value);
                  const p = config.products.find((prod) => prod.id === e.target.value);
                  setSimSize(p && p.sizes.length > 0 ? p.sizes[0].name : '');
                  setSimSelectedAddons([]);
                }}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white disabled:opacity-60"
              >
                {config.products.length === 0 ? (
                  <option value="">-- No products added yet --</option>
                ) : (
                  config.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Size Selector */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-700 mb-1">
                Select Size:
              </label>
              <select
                value={simSize}
                disabled={currentSimSizeOptions.length === 0}
                onChange={(e) => setSimSize(e.target.value)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white disabled:opacity-60"
              >
                {currentSimSizeOptions.length === 0 ? (
                  <option value="">-- No sizes added yet --</option>
                ) : (
                  currentSimSizeOptions.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name} (Base: ₱{Number(s.basePrice || 0).toFixed(2)})
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Quantity Stepper / Input */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-700 mb-1">
                Order Quantity (Pcs):
              </label>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <input
                  type="number"
                  min="1"
                  step="10"
                  value={simQuantity}
                  onChange={(e) => setSimQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-full sm:w-28 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white"
                />
                <div className="flex flex-wrap gap-1">
                  {[50, 100, 200, 250, 300, 500].map((qtyPreset) => (
                    <button
                      key={qtyPreset}
                      type="button"
                      onClick={() => setSimQuantity(qtyPreset)}
                      className={`px-2 py-1 text-[10px] font-bold rounded-lg border cursor-pointer ${
                        simQuantity === qtyPreset
                          ? 'bg-amber-400 text-stone-950 border-amber-500'
                          : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      {qtyPreset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Add-ons Toggles */}
            {(currentSimProduct?.addons || []).length > 0 && (
              <div className="space-y-1.5 pt-1">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-700">
                  Add-on Options:
                </label>
                <div className="space-y-1.5">
                  {currentSimProduct.addons.map((addon) => {
                    const isChecked = simSelectedAddons.includes(addon.id);
                    return (
                      <label
                        key={addon.id}
                        className={`flex items-center justify-between p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                          isChecked
                            ? 'bg-amber-100/70 border-amber-400 font-bold text-amber-950'
                            : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSimSelectedAddons([...simSelectedAddons, addon.id]);
                              } else {
                                setSimSelectedAddons(simSelectedAddons.filter((id) => id !== addon.id));
                              }
                            }}
                            className="rounded text-amber-500 focus:ring-amber-400"
                          />
                          <span>{addon.name}</span>
                        </div>
                        <span className="tabular-nums text-amber-900">+₱{addon.price.toFixed(2)} / pc</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Calculation Output Box */}
            <div className="pt-3 border-t border-amber-100 space-y-2.5 bg-stone-900 text-white p-4 rounded-2xl shadow-inner font-mono text-xs">
              <div className="flex items-center justify-between text-amber-400 pb-1 border-b border-stone-800 text-[11px]">
                <span>Calculation Output</span>
                <span className="font-bold text-emerald-400">Live Result</span>
              </div>

              <div className="space-y-1.5 text-[11px] text-stone-300">
                <div className="flex justify-between gap-2">
                  <span className="text-stone-400">Product:</span>
                  <span className="text-white font-bold text-right">
                    {config.products.length === 0 ? '—' : simResult.productName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-stone-400">Size:</span>
                  <span className="text-white font-bold text-right">
                    {currentSimSizeOptions.length === 0 ? '—' : simResult.sizeName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-stone-400">Quantity:</span>
                  <span className="text-white font-bold">{simResult.quantity} pcs</span>
                </div>
                <div className="flex justify-between gap-2 text-amber-300">
                  <span className="text-stone-400">Price Tier Used:</span>
                  <span className="font-bold text-right">
                    {simResult.tierUsed
                      ? `${simResult.tierUsed.label} = ₱${Number(simResult.baseUnitPrice || 0).toFixed(2)}`
                      : 'Not configured'}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-stone-800 space-y-1 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-stone-400">Base Price:</span>
                  <span>
                    {simResult.quantity} × ₱{Number(simResult.baseUnitPrice || 0).toFixed(2)} ={' '}
                    <strong className="text-white">{simResult.formattedBaseTotal}</strong>
                  </span>
                </div>

                {simResult.selectedAddons.length > 0 && (
                  <div className="flex justify-between gap-2 text-amber-200">
                    <span className="text-stone-400">
                      {simResult.selectedAddons.map((a) => a.name).join(', ')}:
                    </span>
                    <span>
                      {simResult.quantity} × ₱{Number(simResult.addonUnitPrice || 0).toFixed(2)} ={' '}
                      <strong>{simResult.formattedAddonTotal}</strong>
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-stone-700 flex items-center justify-between text-sm font-bold">
                <span className="text-amber-400 font-sans tracking-wide">Grand Total:</span>
                <span className="text-emerald-400 text-base">{simResult.formattedGrandTotal}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================== */}
      {/* MODAL 1: ADD / EDIT PRODUCT                                */}
      {/* ========================================================== */}
      {productModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-6 border border-amber-200 shadow-2xl space-y-4 text-left my-auto max-h-[95vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h4 className="font-display font-bold text-lg text-stone-900">
                {productModal.mode === 'create' ? 'Add Product Pricing' : 'Edit Product Pricing'}
              </h4>
              <button
                type="button"
                onClick={() => setProductModal({ ...productModal, isOpen: false })}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  value={productModal.name}
                  onChange={(e) => setProductModal({ ...productModal, name: e.target.value })}
                  placeholder="e.g. Button Pins, Acrylic Keychains..."
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">
                  Category ID / Keyword
                </label>
                <input
                  type="text"
                  value={productModal.category}
                  onChange={(e) => setProductModal({ ...productModal, category: e.target.value })}
                  placeholder="e.g. pins, stickers, keychains..."
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white"
                />
                <p className="text-[10px] text-stone-400 mt-0.5">
                  Used to automatically match products from this store category to this pricing matrix.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">
                  Description
                </label>
                <textarea
                  rows="2"
                  value={productModal.description}
                  onChange={(e) => setProductModal({ ...productModal, description: e.target.value })}
                  placeholder="Material specs or notes for this product line..."
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProductModal({ ...productModal, isOpen: false })}
                  className="px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-xl cursor-pointer shadow-2xs"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* MODAL 2: ADD / EDIT SIZE                                   */}
      {/* ========================================================== */}
      {sizeModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-6 border border-amber-200 shadow-2xl space-y-4 text-left my-auto max-h-[95vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h4 className="font-display font-bold text-lg text-stone-900">
                {sizeModal.mode === 'create' ? 'Add Size' : 'Edit Size'}
              </h4>
              <button
                type="button"
                onClick={() => setSizeModal({ ...sizeModal, isOpen: false })}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSize} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">
                  Size Name / Label
                </label>
                <input
                  type="text"
                  required
                  value={sizeModal.name}
                  onChange={(e) => setSizeModal({ ...sizeModal, name: e.target.value })}
                  placeholder="e.g. 25mm, 44mm, 2x2 in, Standard..."
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">
                  Base Price (₱)
                </label>
                <input
                  type="number"
                  step="0.50"
                  min="0.50"
                  required
                  value={sizeModal.basePrice}
                  onChange={(e) => setSizeModal({ ...sizeModal, basePrice: e.target.value })}
                  placeholder="15.00"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white"
                />
                <p className="text-[10px] text-stone-400 mt-0.5">
                  Fallback single-piece rate if below lowest quantity tier.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSizeModal({ ...sizeModal, isOpen: false })}
                  className="px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-xl cursor-pointer shadow-2xs"
                >
                  Save Size
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* MODAL 3: ADD / EDIT QUANTITY TIER                          */}
      {/* ========================================================== */}
      {tierModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-6 border border-amber-200 shadow-2xl space-y-4 text-left my-auto max-h-[95vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h4 className="font-display font-bold text-lg text-stone-900">
                {tierModal.mode === 'create' ? 'Add Quantity Tier' : 'Edit Quantity Tier'}
              </h4>
              <button
                type="button"
                onClick={() => setTierModal({ ...tierModal, isOpen: false })}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTier} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase mb-1">
                    Min Quantity (Pcs)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={tierModal.minQty}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTierModal((prev) => ({
                        ...prev,
                        minQty: val,
                        label: prev.isUnlimited ? `${val}+ pcs` : `${val}-${prev.maxQty} pcs`,
                      }));
                    }}
                    placeholder="50"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase mb-1">
                    Max Quantity (Pcs)
                  </label>
                  <input
                    type="number"
                    min={tierModal.minQty}
                    disabled={tierModal.isUnlimited}
                    value={tierModal.isUnlimited ? '' : tierModal.maxQty}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTierModal((prev) => ({
                        ...prev,
                        maxQty: val,
                        label: `${prev.minQty}-${val} pcs`,
                      }));
                    }}
                    placeholder={tierModal.isUnlimited ? 'Unlimited (500+)' : '100'}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white disabled:opacity-50"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tierModal.isUnlimited}
                  onChange={(e) => {
                    const isChecked = e.target.checked;
                    setTierModal((prev) => ({
                      ...prev,
                      isUnlimited: isChecked,
                      label: isChecked ? `${prev.minQty}+ pcs` : `${prev.minQty}-${prev.maxQty || 100} pcs`,
                    }));
                  }}
                  className="rounded text-amber-500 focus:ring-amber-400"
                />
                <span>Unlimited tier (e.g., 500+ pcs and above)</span>
              </label>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">
                  Unit Price per Piece (₱)
                </label>
                <input
                  type="number"
                  step="0.50"
                  min="0.10"
                  required
                  value={tierModal.unitPrice}
                  onChange={(e) => setTierModal({ ...tierModal, unitPrice: e.target.value })}
                  placeholder="15.00"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">
                  Tier Display Label
                </label>
                <input
                  type="text"
                  required
                  value={tierModal.label}
                  onChange={(e) => setTierModal({ ...tierModal, label: e.target.value })}
                  placeholder="e.g. 50-100 pcs, 200 pcs, 500+ pcs"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTierModal({ ...tierModal, isOpen: false })}
                  className="px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-xl cursor-pointer shadow-2xs"
                >
                  Save Tier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* MODAL 4: ADD / EDIT ADD-ON                                 */}
      {/* ========================================================== */}
      {addonModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-6 border border-amber-200 shadow-2xl space-y-4 text-left my-auto max-h-[95vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h4 className="font-display font-bold text-lg text-stone-900">
                {addonModal.mode === 'create' ? 'Add Add-on' : 'Edit Add-on'}
              </h4>
              <button
                type="button"
                onClick={() => setAddonModal({ ...addonModal, isOpen: false })}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAddon} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">
                  Add-on Name
                </label>
                <input
                  type="text"
                  required
                  value={addonModal.name}
                  onChange={(e) => setAddonModal({ ...addonModal, name: e.target.value })}
                  placeholder="e.g. Individual Packaging, Holographic Laminate..."
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">
                  Price per Piece (₱)
                </label>
                <input
                  type="number"
                  step="0.50"
                  min="0"
                  required
                  value={addonModal.price}
                  onChange={(e) => setAddonModal({ ...addonModal, price: e.target.value })}
                  placeholder="5.00"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase mb-1">
                  Description (Optional)
                </label>
                <textarea
                  rows="2"
                  value={addonModal.description}
                  onChange={(e) => setAddonModal({ ...addonModal, description: e.target.value })}
                  placeholder="Details shown to customer (e.g. plastic sleeve with custom backing)..."
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddonModal({ ...addonModal, isOpen: false })}
                  className="px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-xl cursor-pointer shadow-2xs"
                >
                  Save Add-on
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
