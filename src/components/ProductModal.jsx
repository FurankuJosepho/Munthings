// ProductModal Component:
// A pop-up dialog that displays deep product details, high-resolution photography,
// material specifications, dynamic database-driven bulk pricing calculator,
// and live studio pricing matrix. Fully optimized for mobile and desktop screens.

import React, { useState, useEffect, useMemo } from 'react';
import { X, Star, Check, ShoppingBag, Sparkles, Package, Layers, Info } from 'lucide-react';
import {
  DEFAULT_PRICING_CONFIG,
  findProductPricing,
  findSizePricing,
  calculateCustomerPrice,
} from '../data/pricingConfig.js';

export const ProductModal = ({
  product,
  onClose,
  onAddToCart,
  pricingConfig = DEFAULT_PRICING_CONFIG,
}) => {
  // Return early if no product is selected
  if (!product) return null;

  // Locate the product's database-configured pricing block
  const productPricing = useMemo(() => {
    return findProductPricing(
      pricingConfig,
      product.category || product.name || 'pins'
    );
  }, [pricingConfig, product]);

  // Determine available sizes either from product definition or database pricing configuration
  const availableSizes = useMemo(() => {
    if (product.availableSizes && product.availableSizes.length > 0) {
      return product.availableSizes;
    }
    if (productPricing.sizes && productPricing.sizes.length > 0) {
      return productPricing.sizes.map((s) => s.name);
    }
    return ['25mm', '32mm', '44mm', '58mm', '75mm'];
  }, [product, productPricing]);

  // Quantity state for buying items (defaults to 50 pcs or first tier minQty)
  const defaultMinQty = productPricing.sizes?.[0]?.tiers?.[0]?.minQty || 50;
  const [quantity, setQuantity] = useState(defaultMinQty);
  const [selectedSize, setSelectedSize] = useState(availableSizes[0] || '25mm');
  const [selectedSurface, setSelectedSurface] = useState(product?.availableSurfaces?.[0] || 'Glossy');
  const [selectedAddonIds, setSelectedAddonIds] = useState([]);
  const [showFullTable, setShowFullTable] = useState(false);
  const [addedNotice, setAddedNotice] = useState(false);

  // Sync selected size & surface whenever product or availableSizes changes
  useEffect(() => {
    setSelectedSize(availableSizes[0] || '25mm');
    setSelectedSurface(product?.availableSurfaces?.[0] || 'Glossy');
    const firstTierQty = productPricing.sizes?.[0]?.tiers?.[0]?.minQty || 50;
    setQuantity(firstTierQty);
    setSelectedAddonIds([]);
  }, [product, availableSizes, productPricing]);

  // Current active size configuration
  const currentSizeConfig = useMemo(() => {
    return findSizePricing(productPricing, selectedSize);
  }, [productPricing, selectedSize]);

  // Dynamic customer price calculated strictly from database-driven pricing config
  const pricing = useMemo(() => {
    return calculateCustomerPrice(
      pricingConfig,
      product.category || product.name || 'pins',
      selectedSize,
      quantity,
      selectedAddonIds
    );
  }, [pricingConfig, product, selectedSize, quantity, selectedAddonIds]);

  // Add the item with selected quantity & options to cart and close modal
  const handleAdd = () => {
    const hasPackaging = selectedAddonIds.some(
      (id) => String(id).toLowerCase().includes('pkg') || String(id).toLowerCase().includes('packag')
    );

    onAddToCart(product, {
      quantity,
      selectedSize,
      surface: selectedSurface,
      includePackaging: hasPackaging,
      selectedAddons: selectedAddonIds,
      unitPrice: pricing.totalUnitPrice,
      packagingPrice: pricing.addonUnitPrice,
    });

    setAddedNotice(true);
    setTimeout(() => {
      setAddedNotice(false);
      onClose();
    }, 900);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-2xl sm:rounded-3xl max-w-4xl w-full border border-amber-200 shadow-2xl overflow-hidden my-auto max-h-[96vh] sm:max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close product view"
          className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 p-2 sm:p-2.5 rounded-full bg-white/95 hover:bg-white text-stone-600 hover:text-stone-900 shadow-sm transition-colors cursor-pointer"
        >
          <X className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <div className="overflow-y-auto flex-1 grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Product Photo & Studio Badge */}
          <div className="lg:col-span-5 bg-[#FAF5EA] p-4 sm:p-6 flex flex-col items-center justify-center border-b lg:border-b-0 lg:border-r border-amber-200/70">
            <div className="w-full flex flex-col items-center">
              <img
                src={product.image}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="max-h-[170px] sm:max-h-[250px] lg:max-h-[300px] w-full object-contain rounded-2xl shadow-xs"
              />

              <div className="mt-2.5 sm:mt-4 flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold text-amber-900 bg-amber-200/70 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full">
                <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-700" />
                <span>Handcrafted by Barth’s Studio</span>
              </div>
            </div>
          </div>

          {/* Right Column: Information, Selectors & Purchase Section */}
          <div className="lg:col-span-7 p-4 sm:p-7 flex flex-col justify-between space-y-4 sm:space-y-5 text-left">
            <div className="space-y-3.5 sm:space-y-4">
              {/* Category & Star Rating */}
              <div className="flex items-center gap-2 text-xs text-stone-500">
                <span className="text-amber-800 uppercase font-bold tracking-wider text-[10px] sm:text-[11px]">
                  {productPricing.name || product.category || 'Custom Product'}
                </span>
                <span aria-hidden="true">·</span>
                <div className="flex items-center gap-1">
                  <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-amber-400 text-amber-400" />
                  <span className="font-bold text-stone-800 text-xs">
                    {typeof product.rating === 'number' ? product.rating.toFixed(1) : '5.0'}
                  </span>
                  <span className="text-stone-400 text-[11px]">({product.reviewsCount || 1})</span>
                </div>
              </div>

              {/* Product Title */}
              <div>
                <h2 className="font-display font-bold text-xl sm:text-2xl lg:text-3xl text-stone-900 leading-snug">
                  {product.name}
                </h2>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                  {product.description}
                </p>
              </div>

              {/* Dynamic Price Display */}
              <div className="bg-[#FAF5EA] p-3 sm:p-4 rounded-2xl border border-amber-200/80 flex items-center justify-between gap-2 sm:gap-4">
                <div>
                  <div className="text-[10px] sm:text-[11px] text-stone-500 font-semibold uppercase tracking-wider">
                    Total ({quantity} {quantity === 1 ? 'pc' : 'pcs'})
                  </div>
                  <div className="font-display font-bold text-xl sm:text-3xl text-stone-950 tabular-nums">
                    ₱{pricing.grandTotal.toFixed(2)}
                  </div>
                  {pricing.addonTotal > 0 && (
                    <div className="text-[9px] sm:text-[10px] text-stone-500 mt-0.5">
                      Base: ₱{pricing.baseTotal.toFixed(2)} + Add-ons: ₱{pricing.addonTotal.toFixed(2)}
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <div className="text-[11px] sm:text-xs font-bold text-amber-900 bg-amber-200/70 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md inline-block tabular-nums">
                    ₱{pricing.totalUnitPrice.toFixed(2)} / pc
                  </div>
                  {pricing.tierUsed && (
                    <div className="text-[9px] sm:text-[10px] text-emerald-800 font-semibold mt-0.5">
                      {pricing.tierUsed.label} (₱{pricing.baseUnitPrice.toFixed(2)}/pc)
                    </div>
                  )}
                  {pricing.addonUnitPrice > 0 && (
                    <div className="text-[9px] sm:text-[10px] text-stone-500 mt-0.5">
                      (+₱{pricing.addonUnitPrice.toFixed(2)} add-on)
                    </div>
                  )}
                </div>
              </div>

              {/* 1. Size Selection: Optimized for mobile (3 cols on mobile, 5 cols on desktop) */}
              {availableSizes && availableSizes.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-xs font-bold text-stone-900 uppercase tracking-wider">
                      Select Size:
                    </span>
                    <span className="text-[11px] sm:text-xs font-bold text-amber-900 bg-amber-100/90 px-2 py-0.5 rounded-md">
                      Selected: {selectedSize} (₱{pricing.baseUnitPrice.toFixed(2)}/pc)
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {availableSizes.map((size, idx) => {
                      const sConf = findSizePricing(productPricing, size);
                      const isSelected = selectedSize === size;
                      const sizeRate = sConf?.tiers?.[0]?.unitPrice ?? sConf?.basePrice ?? null;
                      return (
                        <button
                          key={`modal-sz-${size}-${idx}`}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          className={`py-2 px-1.5 rounded-xl border text-center transition-all cursor-pointer min-h-[46px] flex flex-col justify-center items-center ${
                            isSelected
                              ? 'bg-amber-400 border-amber-500 text-stone-950 shadow-xs ring-2 ring-amber-400/50'
                              : 'bg-white hover:bg-stone-50 border-stone-200 text-stone-700'
                          }`}
                        >
                          <div className="font-bold text-xs leading-tight truncate w-full">{size}</div>
                          {sizeRate !== null ? (
                            <div className="text-[10px] text-stone-700 font-semibold mt-0.5 tabular-nums">
                              ₱{Number(sizeRate).toFixed(0)}/pc
                            </div>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 2. Surface Finish */}
              {product.availableSurfaces && product.availableSurfaces.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-amber-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-900 uppercase tracking-wider">
                      Surface Finish:
                    </span>
                    <span className="text-xs font-semibold text-stone-500">
                      Select finish
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.availableSurfaces.map((surface, idx) => (
                      <button
                        key={`modal-surf-${surface}-${idx}`}
                        type="button"
                        onClick={() => setSelectedSurface(surface)}
                        className={`py-2 px-3 sm:px-3.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 min-h-[38px] ${
                          selectedSurface === surface
                            ? 'bg-amber-300 border-amber-500 text-stone-950 shadow-xs ring-2 ring-amber-400/40'
                            : 'bg-white hover:bg-stone-50 border-stone-200 text-stone-700'
                        }`}
                      >
                        <span>{surface}</span>
                        {selectedSurface === surface && (
                          <Check className="w-3.5 h-3.5 text-stone-950 stroke-[3]" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. Bulk Quantity Picker / Stepper with Dynamic Tiers: 2 cols on mobile, 4 cols on desktop */}
              <div className="space-y-1.5 pt-2 border-t border-amber-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-900 uppercase tracking-wider">
                    Quantity / Bulk Tiers:
                  </span>
                  <span className="text-[11px] text-emerald-700 font-semibold">
                    {pricing.tierUsed ? `${pricing.tierUsed.label} Applied` : 'Standard Rate'}
                  </span>
                </div>

                {/* Dynamic Tier Quick-Select Buttons from Database Pricing Config */}
                {currentSizeConfig?.tiers && currentSizeConfig.tiers.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-2">
                    {currentSizeConfig.tiers.map((tier) => (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setQuantity(tier.minQty)}
                        className={`py-1.5 px-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer text-center min-h-[38px] flex flex-col justify-center items-center ${
                          quantity === tier.minQty
                            ? 'bg-amber-400 border-amber-500 text-stone-950 font-bold'
                            : 'bg-stone-50 border-stone-200 text-stone-600 hover:bg-white'
                        }`}
                        title={`${tier.label} = ₱${tier.unitPrice.toFixed(2)} each`}
                      >
                        <div className="font-bold text-xs truncate w-full">{tier.label}</div>
                        <div className="text-[10px] opacity-80 tabular-nums">
                          ₱{tier.unitPrice.toFixed(0)}/pc
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <div className="flex items-center border border-stone-200 rounded-xl bg-stone-50 p-1">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      aria-label="Decrease quantity"
                      className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-stone-700 hover:bg-white active:scale-95 cursor-pointer text-base"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-16 text-center text-sm font-bold tabular-nums text-stone-900 bg-transparent outline-none"
                    />
                    <button
                      onClick={() => setQuantity(quantity + 1)}
                      aria-label="Increase quantity"
                      className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-stone-700 hover:bg-white active:scale-95 cursor-pointer text-base"
                    >
                      +
                    </button>
                  </div>
                  <span className="text-[11px] sm:text-xs text-stone-500">
                    Piece count (bulk rate applies)
                  </span>
                </div>
              </div>

              {/* 4. Add-ons Configured by Admin for this Product */}
              {productPricing.addons && productPricing.addons.length > 0 && (
                <div className="pt-2 border-t border-amber-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-900 uppercase tracking-wider">
                      Add-Ons:
                    </span>
                    <span className="text-[11px] font-semibold text-stone-500">
                      Optional customization
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {productPricing.addons.map((addon) => {
                      const isChecked = selectedAddonIds.includes(addon.id) || selectedAddonIds.includes(addon.name);
                      return (
                        <label
                          key={addon.id}
                          className={`flex items-start gap-2.5 p-2.5 sm:p-3 rounded-xl border transition-all cursor-pointer select-none ${
                            isChecked
                              ? 'bg-amber-100/60 border-amber-400 ring-1 ring-amber-400/40'
                              : 'bg-amber-50/40 border-amber-200/80 hover:bg-amber-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedAddonIds((prev) => [...prev, addon.id]);
                              } else {
                                setSelectedAddonIds((prev) =>
                                  prev.filter((id) => id !== addon.id && id !== addon.name)
                                );
                              }
                            }}
                            className="mt-0.5 rounded text-amber-500 focus:ring-amber-400 shrink-0"
                          />
                          <div className="flex-1 text-xs min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-1 font-bold text-stone-900">
                              <span className="flex items-center gap-1.5 truncate">
                                <Package className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                                <span className="truncate">{addon.name}</span>
                              </span>
                              <span className="text-amber-900 bg-amber-200/70 px-2 py-0.5 rounded tabular-nums font-bold shrink-0">
                                +₱{Number(addon.price).toFixed(2)}/pc
                              </span>
                            </div>
                            {addon.description && (
                              <p className="text-stone-500 text-[11px] mt-0.5 leading-relaxed">
                                {addon.description}
                              </p>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 5. Complete Database-Driven Price Sheet Table */}
              {productPricing.sizes && productPricing.sizes.length > 0 && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowFullTable(!showFullTable)}
                    className="text-xs font-bold text-amber-900 hover:text-amber-950 flex items-center gap-1.5 underline decoration-amber-400 underline-offset-4 cursor-pointer"
                  >
                    <Info className="w-3.5 h-3.5 text-amber-600" />
                    <span>{showFullTable ? 'Hide' : 'View'} Complete {productPricing.name} Price Sheet</span>
                  </button>

                  {showFullTable && (
                    <div className="mt-3 overflow-x-auto rounded-xl border border-amber-300 shadow-xs bg-white p-2">
                      <table className="w-full min-w-[360px] text-left text-[11px] border-collapse">
                        <thead>
                          <tr className="bg-amber-100 text-stone-900 font-bold border-b border-amber-200">
                            <th className="p-2">Size</th>
                            {productPricing.sizes[0]?.tiers?.map((t) => (
                              <th key={t.id} className="p-2 whitespace-nowrap">{t.label}</th>
                            ))}
                            {productPricing.addons && productPricing.addons.length > 0 && (
                              <th className="p-2 whitespace-nowrap">Add-Ons</th>
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {productPricing.sizes.map((sData) => {
                            const isRowActive = selectedSize === sData.name;
                            return (
                              <tr
                                key={sData.id}
                                className={`border-b border-stone-100 transition-colors ${
                                  isRowActive ? 'bg-amber-200/50 font-bold' : 'hover:bg-amber-50/40'
                                }`}
                              >
                                <td className="p-2 font-bold text-stone-900 whitespace-nowrap">{sData.name}</td>
                                {sData.tiers?.map((tier) => (
                                  <td key={tier.id} className="p-2 tabular-nums whitespace-nowrap">
                                    ₱{Number(tier.unitPrice).toFixed(2)}
                                  </td>
                                ))}
                                {productPricing.addons && productPricing.addons.length > 0 && (
                                  <td className="p-2 tabular-nums text-stone-600 whitespace-nowrap">
                                    {productPricing.addons.map((a) => `+₱${Number(a.price).toFixed(0)}`).join(', ')}
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Add to Cart Action */}
            <div className="pt-3 sm:pt-4 border-t border-stone-200">
              <button
                onClick={handleAdd}
                disabled={addedNotice}
                className={`w-full py-3 sm:py-3.5 px-4 sm:px-6 rounded-xl font-display font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer ${
                  addedNotice
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-400 hover:bg-amber-300 active:scale-95 text-stone-950'
                }`}
              >
                {addedNotice ? (
                  <>
                    <Check className="w-5 h-5 stroke-[3]" />
                    <span>Added to Cart!</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-5 h-5" />
                    <span>
                      Add to Cart · ₱{pricing.grandTotal.toFixed(2)} ({quantity} {quantity === 1 ? 'pc' : 'pcs'})
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
