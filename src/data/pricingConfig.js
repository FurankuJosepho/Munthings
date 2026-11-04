// Central Database-Driven Pricing Engine for Munthings Studio
// Stores tiered quantity pricing and add-on structures for Button Pins, Stickers, Magnets, Bookmarks, and Custom items.

export const DEFAULT_PRICING_CONFIG = {
  version: 2,
  updatedAt: new Date().toISOString(),
  products: [
    {
      id: 'pins',
      name: 'Button Pins',
      category: 'pins',
      aliases: ['button-pin', 'pins', 'button-pins', 'button pins'],
      description: 'Tinplate steel handcrafted round button pins with safety lock backs',
      sizes: [
        {
          id: 'size-25mm',
          name: '25mm',
          basePrice: 15.0,
          tiers: [
            { id: 't-25-1', minQty: 50, maxQty: 100, label: '50-100 pcs', unitPrice: 15.0 },
            { id: 't-25-2', minQty: 200, maxQty: 299, label: '200 pcs', unitPrice: 13.0 },
            { id: 't-25-3', minQty: 300, maxQty: 499, label: '300 pcs', unitPrice: 10.0 },
            { id: 't-25-4', minQty: 500, maxQty: null, label: '500+ pcs', unitPrice: 8.0 },
          ],
        },
        {
          id: 'size-32mm',
          name: '32mm',
          basePrice: 18.0,
          tiers: [
            { id: 't-32-1', minQty: 50, maxQty: 100, label: '50-100 pcs', unitPrice: 18.0 },
            { id: 't-32-2', minQty: 200, maxQty: 299, label: '200 pcs', unitPrice: 15.0 },
            { id: 't-32-3', minQty: 300, maxQty: 499, label: '300 pcs', unitPrice: 13.0 },
            { id: 't-32-4', minQty: 500, maxQty: null, label: '500+ pcs', unitPrice: 10.0 },
          ],
        },
        {
          id: 'size-44mm',
          name: '44mm',
          basePrice: 23.0,
          tiers: [
            { id: 't-44-1', minQty: 50, maxQty: 100, label: '50-100 pcs', unitPrice: 23.0 },
            { id: 't-44-2', minQty: 200, maxQty: 299, label: '200 pcs', unitPrice: 20.0 },
            { id: 't-44-3', minQty: 300, maxQty: 499, label: '300 pcs', unitPrice: 18.0 },
            { id: 't-44-4', minQty: 500, maxQty: null, label: '500+ pcs', unitPrice: 15.0 },
          ],
        },
        {
          id: 'size-58mm',
          name: '58mm',
          basePrice: 25.0,
          tiers: [
            { id: 't-58-1', minQty: 50, maxQty: 100, label: '50-100 pcs', unitPrice: 25.0 },
            { id: 't-58-2', minQty: 200, maxQty: 299, label: '200 pcs', unitPrice: 23.0 },
            { id: 't-58-3', minQty: 300, maxQty: 499, label: '300 pcs', unitPrice: 20.0 },
            { id: 't-58-4', minQty: 500, maxQty: null, label: '500+ pcs', unitPrice: 18.0 },
          ],
        },
        {
          id: 'size-75mm',
          name: '75mm',
          basePrice: 38.0,
          tiers: [
            { id: 't-75-1', minQty: 50, maxQty: 100, label: '50-100 pcs', unitPrice: 38.0 },
            { id: 't-75-2', minQty: 200, maxQty: 299, label: '200 pcs', unitPrice: 35.0 },
            { id: 't-75-3', minQty: 300, maxQty: 499, label: '300 pcs', unitPrice: 32.0 },
            { id: 't-75-4', minQty: 500, maxQty: null, label: '500+ pcs', unitPrice: 30.0 },
          ],
        },
      ],
      addons: [
        {
          id: 'addon-pkg',
          name: 'Individual Packaging',
          price: 5.0,
          description: 'Sealed clear sleeve & custom Munthings backing card',
        },
      ],
    },
    {
      id: 'stickers',
      name: 'Stickers',
      category: 'stickers',
      aliases: ['sticker', 'vinyl stickers', 'vinyl-stickers', 'die-cut stickers'],
      description: 'Waterproof scratch-resistant vinyl decals with satin UV shield',
      sizes: [
        {
          id: 'size-stk-1.5',
          name: '1.5 x 1.5 in',
          basePrice: 10.0,
          tiers: [
            { id: 't-stk-15-1', minQty: 50, maxQty: 100, label: '50-100 pcs', unitPrice: 10.0 },
            { id: 't-stk-15-2', minQty: 200, maxQty: 299, label: '200 pcs', unitPrice: 8.0 },
            { id: 't-stk-15-3', minQty: 300, maxQty: 499, label: '300 pcs', unitPrice: 7.0 },
            { id: 't-stk-15-4', minQty: 500, maxQty: null, label: '500+ pcs', unitPrice: 5.0 },
          ],
        },
        {
          id: 'size-stk-2',
          name: '2 x 2 in',
          basePrice: 15.0,
          tiers: [
            { id: 't-stk-2-1', minQty: 50, maxQty: 100, label: '50-100 pcs', unitPrice: 15.0 },
            { id: 't-stk-2-2', minQty: 200, maxQty: 299, label: '200 pcs', unitPrice: 12.0 },
            { id: 't-stk-2-3', minQty: 300, maxQty: 499, label: '300 pcs', unitPrice: 10.0 },
            { id: 't-stk-2-4', minQty: 500, maxQty: null, label: '500+ pcs', unitPrice: 8.0 },
          ],
        },
        {
          id: 'size-stk-2.5',
          name: '2.5 x 2.5 in',
          basePrice: 20.0,
          tiers: [
            { id: 't-stk-25-1', minQty: 50, maxQty: 100, label: '50-100 pcs', unitPrice: 20.0 },
            { id: 't-stk-25-2', minQty: 200, maxQty: 299, label: '200 pcs', unitPrice: 17.0 },
            { id: 't-stk-25-3', minQty: 300, maxQty: 499, label: '300 pcs', unitPrice: 15.0 },
            { id: 't-stk-25-4', minQty: 500, maxQty: null, label: '500+ pcs', unitPrice: 12.0 },
          ],
        },
        {
          id: 'size-stk-3',
          name: '3 x 3 in',
          basePrice: 25.0,
          tiers: [
            { id: 't-stk-3-1', minQty: 50, maxQty: 100, label: '50-100 pcs', unitPrice: 25.0 },
            { id: 't-stk-3-2', minQty: 200, maxQty: 299, label: '200 pcs', unitPrice: 22.0 },
            { id: 't-stk-3-3', minQty: 300, maxQty: 499, label: '300 pcs', unitPrice: 19.0 },
            { id: 't-stk-3-4', minQty: 500, maxQty: null, label: '500+ pcs', unitPrice: 16.0 },
          ],
        },
      ],
      addons: [
        {
          id: 'addon-holo',
          name: 'Holographic Laminate',
          price: 3.0,
          description: 'Rainbow prism refractive finish',
        },
        {
          id: 'addon-header',
          name: 'Header Card Packaging',
          price: 4.0,
          description: 'Custom retail card topper with hang-hole',
        },
      ],
    },
    {
      id: 'magnets',
      name: 'Magnets',
      category: 'magnets',
      aliases: ['ref magnets', 'magnet', 'ref-magnets', 'refrigerator magnets'],
      description: 'Strong full-back magnetic sheet with vibrant gloss print',
      sizes: [
        {
          id: 'size-mag-2',
          name: '2 x 2 in',
          basePrice: 25.0,
          tiers: [
            { id: 't-mag-2-1', minQty: 50, maxQty: 100, label: '50-100 pcs', unitPrice: 25.0 },
            { id: 't-mag-2-2', minQty: 200, maxQty: 299, label: '200 pcs', unitPrice: 22.0 },
            { id: 't-mag-2-3', minQty: 300, maxQty: 499, label: '300 pcs', unitPrice: 19.0 },
            { id: 't-mag-2-4', minQty: 500, maxQty: null, label: '500+ pcs', unitPrice: 16.0 },
          ],
        },
        {
          id: 'size-mag-2.5',
          name: '2.5 x 2.5 in',
          basePrice: 30.0,
          tiers: [
            { id: 't-mag-25-1', minQty: 50, maxQty: 100, label: '50-100 pcs', unitPrice: 30.0 },
            { id: 't-mag-25-2', minQty: 200, maxQty: 299, label: '200 pcs', unitPrice: 26.0 },
            { id: 't-mag-25-3', minQty: 300, maxQty: 499, label: '300 pcs', unitPrice: 23.0 },
            { id: 't-mag-25-4', minQty: 500, maxQty: null, label: '500+ pcs', unitPrice: 20.0 },
          ],
        },
        {
          id: 'size-mag-3',
          name: '3 x 3 in',
          basePrice: 35.0,
          tiers: [
            { id: 't-mag-3-1', minQty: 50, maxQty: 100, label: '50-100 pcs', unitPrice: 35.0 },
            { id: 't-mag-3-2', minQty: 200, maxQty: 299, label: '200 pcs', unitPrice: 31.0 },
            { id: 't-mag-3-3', minQty: 300, maxQty: 499, label: '300 pcs', unitPrice: 28.0 },
            { id: 't-mag-3-4', minQty: 500, maxQty: null, label: '500+ pcs', unitPrice: 24.0 },
          ],
        },
      ],
      addons: [
        {
          id: 'addon-mag-sleeve',
          name: 'Protective Sleeve Packaging',
          price: 5.0,
          description: 'Individual crystal-clear protective sleeve with backing',
        },
      ],
    },
    {
      id: 'bookmarks',
      name: 'Bookmarks',
      category: 'bookmarks',
      aliases: ['bookmark', 'paper bookmarks', 'laminated bookmarks'],
      description: 'Heavy 350gsm art cardstock with rounded corners and double-sided print',
      sizes: [
        {
          id: 'size-bm-2x6',
          name: '2 x 6 in',
          basePrice: 20.0,
          tiers: [
            { id: 't-bm-26-1', minQty: 50, maxQty: 100, label: '50-100 pcs', unitPrice: 20.0 },
            { id: 't-bm-26-2', minQty: 200, maxQty: 299, label: '200 pcs', unitPrice: 17.0 },
            { id: 't-bm-26-3', minQty: 300, maxQty: 499, label: '300 pcs', unitPrice: 14.0 },
            { id: 't-bm-26-4', minQty: 500, maxQty: null, label: '500+ pcs', unitPrice: 11.0 },
          ],
        },
        {
          id: 'size-bm-25x7',
          name: '2.5 x 7 in',
          basePrice: 25.0,
          tiers: [
            { id: 't-bm-257-1', minQty: 50, maxQty: 100, label: '50-100 pcs', unitPrice: 25.0 },
            { id: 't-bm-257-2', minQty: 200, maxQty: 299, label: '200 pcs', unitPrice: 21.0 },
            { id: 't-bm-257-3', minQty: 300, maxQty: 499, label: '300 pcs', unitPrice: 18.0 },
            { id: 't-bm-257-4', minQty: 500, maxQty: null, label: '500+ pcs', unitPrice: 15.0 },
          ],
        },
      ],
      addons: [
        {
          id: 'addon-tassel',
          name: 'Silk Tassel Ribbon',
          price: 6.0,
          description: 'Braided silky tassel with reinforced metal eyelet',
        },
        {
          id: 'addon-bm-sleeve',
          name: 'Plastic Sleeving',
          price: 4.0,
          description: 'Individual protective acetate sleeve',
        },
      ],
    },
  ],
};

// Validate and clean pricing configuration structure
export const sanitizePricingConfig = (cfg) => {
  if (!cfg || !Array.isArray(cfg.products) || cfg.products.length === 0) {
    return DEFAULT_PRICING_CONFIG;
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
    version: cfg.version || 2,
    updatedAt: cfg.updatedAt || new Date().toISOString(),
    products: cleanProducts,
  };
};

// Locate a product's pricing configuration by category, id, or name
export const findProductPricing = (pricingConfig, productOrCategory) => {
  const config = sanitizePricingConfig(pricingConfig);
  if (!productOrCategory) return config.products[0];

  const searchTarget = typeof productOrCategory === 'string'
    ? productOrCategory.toLowerCase().trim()
    : String(
        productOrCategory.category ||
        productOrCategory.id ||
        productOrCategory.name ||
        ''
      ).toLowerCase().trim();

  // 1. Direct match on ID or Category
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

  return matched || config.products[0];
};

// Locate a size pricing entry inside a product pricing block
export const findSizePricing = (productPricing, sizeName) => {
  if (!productPricing || !Array.isArray(productPricing.sizes) || productPricing.sizes.length === 0) {
    return {
      id: 'default-size',
      name: sizeName || 'Standard',
      basePrice: 15.0,
      tiers: [
        { id: 'def-1', minQty: 50, maxQty: 100, label: '50-100 pcs', unitPrice: 15.0 },
        { id: 'def-2', minQty: 200, maxQty: 299, label: '200 pcs', unitPrice: 13.0 },
        { id: 'def-3', minQty: 300, maxQty: 499, label: '300 pcs', unitPrice: 10.0 },
        { id: 'def-4', minQty: 500, maxQty: null, label: '500+ pcs', unitPrice: 8.0 },
      ],
    };
  }

  if (!sizeName) return productPricing.sizes[0];

  const cleanTarget = String(sizeName).toLowerCase().trim();
  const found = productPricing.sizes.find(
    (s) =>
      s.name.toLowerCase().trim() === cleanTarget ||
      s.id.toLowerCase().trim() === cleanTarget ||
      s.name.toLowerCase().replace(/\s+/g, '') === cleanTarget.replace(/\s+/g, '')
  );

  return found || productPricing.sizes[0];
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
  const sizeConfig = findSizePricing(prodConfig, sizeName);
  const qty = Math.max(1, parseInt(quantity, 10) || 1);

  // Find the appropriate quantity tier
  const tiers = Array.isArray(sizeConfig.tiers) && sizeConfig.tiers.length > 0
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

  const baseUnitPrice = tierUsed ? tierUsed.unitPrice : sizeConfig.basePrice || 15.0;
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
    productName: prodConfig.name,
    productId: prodConfig.id,
    sizeName: sizeConfig.name,
    sizeId: sizeConfig.id,
    quantity: qty,
    tierUsed: tierUsed || {
      label: 'Standard Rate',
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
    // Formatted strings with peso sign
    formattedBaseTotal: `₱${baseTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    formattedAddonTotal: `₱${addonTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    formattedGrandTotal: `₱${grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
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
  const matrix = {};

  (prodConfig.sizes || []).forEach((size) => {
    matrix[size.name] = {
      basePrice: size.basePrice,
      tiers: size.tiers || [],
      packagingAddon: prodConfig.addons?.[0]?.price || 5.0,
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
  const allPrices = [];

  (prodConfig.sizes || []).forEach((s) => {
    if (typeof s.basePrice === 'number') allPrices.push(s.basePrice);
    (s.tiers || []).forEach((t) => {
      if (typeof t.unitPrice === 'number') allPrices.push(t.unitPrice);
    });
  });

  if (allPrices.length === 0) return '₱15.00 – ₱38.00';

  const minP = Math.min(...allPrices);
  const maxP = Math.max(...allPrices);

  if (minP === maxP) return `₱${minP.toFixed(2)}`;
  return `₱${minP.toFixed(2)} – ₱${maxP.toFixed(2)}`;
};
