// Central Database-Driven Pricing Engine for Munthings Studio
// Starts empty by default so the studio admin can manually configure all products, sizes, quantity tiers, and add-ons.

export const DEFAULT_PRICING_CONFIG = {
  version: 3,
  updatedAt: new Date().toISOString(),
  isAdminConfigured: false,
  products: [],
};

// Detect legacy auto-seeded v2 default data that was not explicitly created/saved by the admin
export const isUntouchedLegacySeed = (cfg) => {
  if (!cfg || !Array.isArray(cfg.products)) return false;
  if (cfg.isAdminConfigured === true) return false;
  if (cfg.version !== 2 && cfg.version !== undefined) return false;
  const ids = cfg.products.map((p) => p?.id);
  return (
    ids.length === 4 &&
    ids[0] === 'pins' &&
    ids[1] === 'stickers' &&
    ids[2] === 'magnets' &&
    ids[3] === 'bookmarks'
  );
};

// Validate and clean pricing configuration structure (allowing empty products array)
export const sanitizePricingConfig = (cfg) => {
  if (!cfg || !Array.isArray(cfg.products)) {
    return DEFAULT_PRICING_CONFIG;
  }

  if (cfg.products.length === 0) {
    return {
      version: cfg.version || 3,
      updatedAt: cfg.updatedAt || new Date().toISOString(),
      isAdminConfigured: Boolean(cfg.isAdminConfigured),
      products: [],
    };
  }

  const cleanProducts = cfg.products.map((p, pIdx) => {
    const pId = String(p.id || `prod-${pIdx}`).trim();
    const pName = String(p.name || 'Custom Product').trim();
    const pCat = String(p.category || pId).trim().toLowerCase();

    const cleanSizes = (Array.isArray(p.sizes) ? p.sizes : []).map((s, sIdx) => {
      const sId = String(s.id || `size-${sIdx}`).trim();
      const sName = String(s.name || `Size ${sIdx + 1}`).trim();
      const basePrice = Number(s.basePrice) > 0 ? Number(s.basePrice) : 15.0;

      const cleanTiers = (Array.isArray(s.tiers) ? s.tiers : [])
        .map((t, tIdx) => {
          const tId = String(t.id || `tier-${tIdx}`).trim();
          const minQty = Math.max(1, parseInt(t.minQty, 10) || 50);
          const maxQty = t.maxQty !== null && t.maxQty !== undefined && t.maxQty !== ''
            ? Math.max(minQty, parseInt(t.maxQty, 10))
            : null;
          const unitPrice = Number(t.unitPrice) >= 0 ? Number(t.unitPrice) : basePrice;
          const label = String(t.label || (maxQty ? `${minQty}-${maxQty} pcs` : `${minQty}+ pcs`)).trim();

          return {
            id: tId,
            minQty,
            maxQty,
            label,
            unitPrice,
          };
        })
        .sort((a, b) => a.minQty - b.minQty);

      return {
        id: sId,
        name: sName,
        basePrice,
        tiers: cleanTiers,
      };
    });

    const cleanAddons = (Array.isArray(p.addons) ? p.addons : []).map((a, aIdx) => {
      const aId = String(a.id || `addon-${aIdx}`).trim();
      const aName = String(a.name || 'Add-on Option').trim();
      const aPrice = Number(a.price) >= 0 ? Number(a.price) : 5.0;
      const aDesc = String(a.description || '').trim();

      return {
        id: aId,
        name: aName,
        price: aPrice,
        description: aDesc,
      };
    });

    return {
      id: pId,
      name: pName,
      category: pCat,
      aliases: Array.isArray(p.aliases) ? p.aliases : [pCat],
      description: String(p.description || '').trim(),
      sizes: cleanSizes,
      addons: cleanAddons,
    };
  });

  return {
    version: cfg.version || 3,
    updatedAt: cfg.updatedAt || new Date().toISOString(),
    isAdminConfigured: Boolean(cfg.isAdminConfigured),
    products: cleanProducts,
  };
};

// Format Peso currency helper
const formatPeso = (amount) =>
  `₱${Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

// Locate a product's pricing configuration by category, id, or name
export const findProductPricing = (pricingConfig, productOrCategory) => {
  const config = sanitizePricingConfig(pricingConfig);
  if (config.products.length === 0) return null;
  if (!productOrCategory) return config.products[0] || null;

  const searchTarget =
    typeof productOrCategory === 'string'
      ? productOrCategory.toLowerCase().trim()
      : String(
          productOrCategory.category ||
            productOrCategory.id ||
            productOrCategory.name ||
            ''
        )
          .toLowerCase()
          .trim();

  if (!searchTarget) return config.products[0] || null;

  // 1. Direct match on ID, Category, Name, or Aliases
  let matched = config.products.find(
    (p) =>
      p.id.toLowerCase() === searchTarget ||
      p.category.toLowerCase() === searchTarget ||
      p.name.toLowerCase() === searchTarget ||
      (p.aliases && p.aliases.some((al) => al.toLowerCase() === searchTarget))
  );

  if (matched) return matched;

  // 2. Fuzzy match keyword check (e.g. "pin" matches "button pins", "sticker" matches "stickers")
  matched = config.products.find((p) => {
    const pId = p.id.toLowerCase();
    const pCat = p.category.toLowerCase();
    const pName = p.name.toLowerCase();
    return (
      (searchTarget.includes('pin') && (pId.includes('pin') || pCat.includes('pin') || pName.includes('pin'))) ||
      (searchTarget.includes('sticker') && (pId.includes('sticker') || pCat.includes('sticker') || pName.includes('sticker'))) ||
      (searchTarget.includes('magnet') && (pId.includes('magnet') || pCat.includes('magnet') || pName.includes('magnet'))) ||
      (searchTarget.includes('bookmark') && (pId.includes('bookmark') || pCat.includes('bookmark') || pName.includes('bookmark')))
    );
  });

  return matched || null;
};

// Locate a size pricing entry inside a product pricing block
export const findSizePricing = (productPricing, sizeName) => {
  if (!productPricing || !Array.isArray(productPricing.sizes) || productPricing.sizes.length === 0) {
    return null;
  }

  if (!sizeName) return productPricing.sizes[0] || null;

  const cleanTarget = String(sizeName).toLowerCase().trim();
  const found = productPricing.sizes.find(
    (s) =>
      s.name.toLowerCase().trim() === cleanTarget ||
      s.id.toLowerCase().trim() === cleanTarget ||
      s.name.toLowerCase().replace(/\s+/g, '') === cleanTarget.replace(/\s+/g, '')
  );

  return found || productPricing.sizes[0] || null;
};

/**
 * Universal Database-Driven Customer Pricing Calculator
 *
 * Example:
 * Product: Button Pin
 * Size: 25mm
 * Quantity: 250
 * Packaging: Yes
 *
 * Tier Used: 200 pcs = ₱13.00 (Since 250 is >= 200 and < 300)
 * Base Price: 250 × ₱13.00 = ₱3,250
 * Packaging: 250 × ₱5.00 = ₱1,250
 * Grand Total: ₱4,500
 */
export const calculateCustomerPrice = (
  pricingConfig,
  productOrCategory,
  sizeName,
  quantity = 50,
  selectedAddonIds = []
) => {
  const prodConfig = findProductPricing(pricingConfig, productOrCategory);
  const qty = Math.max(1, parseInt(quantity, 10) || 1);

  // Extract optional fallback unit price from product object if not configured in Pricing Management yet
  const fallbackUnitPrice =
    typeof productOrCategory === 'object' && productOrCategory !== null
      ? typeof productOrCategory.price === 'number' && !isNaN(productOrCategory.price)
        ? productOrCategory.price
        : parseFloat(String(productOrCategory.price || '').replace(/[^\d.]/g, '')) || 0
      : 0;

  if (!prodConfig) {
    const baseUnitPrice = fallbackUnitPrice;
    const baseTotal = qty * baseUnitPrice;
    return {
      isConfigured: false,
      productName:
        typeof productOrCategory === 'object' && productOrCategory !== null
          ? productOrCategory.name || productOrCategory.category || 'Product'
          : String(productOrCategory || 'No Product Configured'),
      productId: null,
      sizeName: sizeName || 'Standard',
      sizeId: null,
      quantity: qty,
      tierUsed: null,
      baseUnitPrice,
      baseTotal,
      selectedAddons: [],
      addonUnitPrice: 0,
      addonTotal: 0,
      totalUnitPrice: baseUnitPrice,
      grandTotal: baseTotal,
      formattedBaseTotal: formatPeso(baseTotal),
      formattedAddonTotal: formatPeso(0),
      formattedGrandTotal: formatPeso(baseTotal),
    };
  }

  const sizeConfig = findSizePricing(prodConfig, sizeName);

  // Find the appropriate quantity tier
  const tiers =
    sizeConfig && Array.isArray(sizeConfig.tiers) && sizeConfig.tiers.length > 0
      ? [...sizeConfig.tiers].sort((a, b) => a.minQty - b.minQty)
      : [];

  let tierUsed = null;

  if (tiers.length > 0) {
    // Traverse from highest minQty down to find which bracket applies
    for (let i = tiers.length - 1; i >= 0; i--) {
      const t = tiers[i];
      if (qty >= t.minQty) {
        tierUsed = t;
        break;
      }
    }

    // If quantity is below the lowest minQty (e.g. sample of 1 pc), use the base tier
    if (!tierUsed) {
      tierUsed = tiers[0];
    }
  }

  const baseUnitPrice = tierUsed
    ? tierUsed.unitPrice
    : sizeConfig
      ? sizeConfig.basePrice || 0
      : fallbackUnitPrice;
  const baseTotal = qty * baseUnitPrice;

  // Compute add-ons
  const availableAddons = prodConfig.addons || [];
  const selectedAddonsList = [];
  let addonUnitPrice = 0;

  (availableAddons || []).forEach((addon) => {
    const isSelected = Array.isArray(selectedAddonIds)
      ? selectedAddonIds.includes(addon.id) || selectedAddonIds.includes(addon.name)
      : Boolean(selectedAddonIds);

    if (isSelected) {
      selectedAddonsList.push({
        id: addon.id,
        name: addon.name,
        price: addon.price,
        total: qty * addon.price,
      });
      addonUnitPrice += addon.price;
    }
  });

  const addonTotal = qty * addonUnitPrice;
  const totalUnitPrice = baseUnitPrice + addonUnitPrice;
  const grandTotal = baseTotal + addonTotal;

  return {
    isConfigured: Boolean(sizeConfig),
    productName: prodConfig.name,
    productId: prodConfig.id,
    sizeName: sizeConfig ? sizeConfig.name : sizeName || 'No Size Configured',
    sizeId: sizeConfig ? sizeConfig.id : null,
    quantity: qty,
    tierUsed: tierUsed || {
      label: sizeConfig ? 'Base Rate' : 'No Size Configured',
      minQty: 1,
      maxQty: null,
      unitPrice: baseUnitPrice,
    },
    baseUnitPrice,
    baseTotal,
    selectedAddons: selectedAddonsList,
    addonUnitPrice,
    addonTotal,
    totalUnitPrice,
    grandTotal,
    formattedBaseTotal: formatPeso(baseTotal),
    formattedAddonTotal: formatPeso(addonTotal),
    formattedGrandTotal: formatPeso(grandTotal),
  };
};

// Backward-compatibility wrapper for existing button pin calls
export const calculateButtonPinPrice = (size, quantity = 50, includePackaging = false, pricingConfig = null) => {
  const result = calculateCustomerPrice(
    pricingConfig || DEFAULT_PRICING_CONFIG,
    'pins',
    size,
    quantity,
    includePackaging ? ['addon-pkg'] : []
  );

  return {
    unitPrice: result.baseUnitPrice,
    packagingPrice: result.addonUnitPrice,
    totalUnitPrice: result.totalUnitPrice,
    total: result.grandTotal,
    tierUsed: result.tierUsed,
  };
};

// Generate an official price table array from pricing config for display
export const getPricingMatrixForProduct = (pricingConfig, productOrCategory) => {
  const prodConfig = findProductPricing(pricingConfig, productOrCategory);
  if (!prodConfig) {
    return {
      product: null,
      matrix: {},
    };
  }

  const matrix = {};

  (prodConfig.sizes || []).forEach((size) => {
    matrix[size.name] = {
      basePrice: size.basePrice,
      tiers: size.tiers || [],
      packagingAddon: prodConfig.addons?.[0]?.price || 0,
      addons: prodConfig.addons || [],
    };
  });

  return {
    product: prodConfig,
    matrix,
  };
};

// Compute dynamic price range string for product cards (e.g. "₱8.00 – ₱38.00")
export const getPriceRangeFromConfig = (pricingConfig, productOrCategory) => {
  const prodConfig = findProductPricing(pricingConfig, productOrCategory);
  if (!prodConfig) return '';

  const allPrices = [];

  (prodConfig.sizes || []).forEach((s) => {
    if (typeof s.basePrice === 'number') allPrices.push(s.basePrice);
    (s.tiers || []).forEach((t) => {
      if (typeof t.unitPrice === 'number') allPrices.push(t.unitPrice);
    });
  });

  if (allPrices.length === 0) return '';

  const minP = Math.min(...allPrices);
  const maxP = Math.max(...allPrices);

  if (minP === maxP) return `₱${minP.toFixed(2)}`;
  return `₱${minP.toFixed(2)} – ₱${maxP.toFixed(2)}`;
};
