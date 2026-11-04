// Product Catalog Data: Contains all available button pins, waterproof stickers, and sets.
// Each item includes an ID, name, price, rating, reviews count, image, and description.

import heroPinsStickersImg from '../assets/images/hero_pins_stickers_1791030785243.jpg';
import buttonPinsPackImg from '../assets/images/Messenger_creation_4396E64C-7B07-4922-915A-D91A5AC554ED.jpeg';
import stickersCollectionImg from '../assets/images/stickers_collection_1791030809371.jpg';
import stickersMoonImg from '../assets/images/stickers_moon_pack_1791030371201.jpg';
import stickersBobaImg from '../assets/images/stickers_boba_bag_1791030436289.jpg';
import pinMoonImg from '../assets/images/pin_celestial_moon_1791030347504.jpg';
import pinCatImg from '../assets/images/pin_sleepy_cat_1791030358389.jpg';
import pinSunflowerImg from '../assets/images/pin_sunflower_tote_1791030418958.jpg';

export { heroPinsStickersImg };

export const STUDIO_IMAGE_PRESETS = [
  { id: 'pins_pack', label: 'Custom Button Pins Pack', url: buttonPinsPackImg },
  { id: 'stickers_coll', label: 'Stickers Collection', url: stickersCollectionImg },
  { id: 'hero', label: 'Pins & Stickers Ensemble', url: heroPinsStickersImg },
  { id: 'pin_moon', label: 'Celestial Moon Pin', url: pinMoonImg },
  { id: 'pin_cat', label: 'Sleepy Cat Pin', url: pinCatImg },
  { id: 'pin_sunflower', label: 'Sunflower Pin', url: pinSunflowerImg },
  { id: 'stickers_moon', label: 'Moon Sticker Pack', url: stickersMoonImg },
  { id: 'stickers_boba', label: 'Boba Sticker Bag', url: stickersBobaImg },
];

import { DEFAULT_PRICING_CONFIG, calculateButtonPinPrice as calcPinPrice } from './pricingConfig.js';

// Button Pins Pricing Matrix dynamically derived from DEFAULT_PRICING_CONFIG
const pinsConfig = DEFAULT_PRICING_CONFIG.products.find((p) => p.id === 'pins') || DEFAULT_PRICING_CONFIG.products[0];
export const BUTTON_PIN_PRICING = {};
(pinsConfig?.sizes || []).forEach((s) => {
  BUTTON_PIN_PRICING[s.name] = {
    basePrice: s.basePrice,
    tiers: (s.tiers || []).map((t) => ({
      min: t.minQty,
      max: t.maxQty ?? Infinity,
      label: t.label,
      unitPrice: t.unitPrice,
    })),
    packagingAddon: pinsConfig?.addons?.[0]?.price || 5.0,
  };
});

// Calculate unit price based on size, quantity, and packaging add-on
export const calculateButtonPinPrice = (size, quantity = 50, includePackaging = false) => {
  return calcPinPrice(size, quantity, includePackaging, DEFAULT_PRICING_CONFIG);
};

// List of all products sold in the store
export const PRODUCTS = [
  {
    id: 'btn-pin-celestial-set',
    name: 'Adobo Pins',
    category: 'button-pin',
    price: 15.00,
    priceRange: '₱15.00 – ₱38.00',
    rating: 4.95,
    reviewsCount: 84,
    image: buttonPinsPackImg,
    badge: 'Bestseller',
    availableSizes: ['25mm', '32mm', '44mm', '58mm', '75mm'],
    availableSurfaces: ['Glossy', 'Matte'],
    description: '"We Love You More Than All the Versions of Adobo" Button Pin',
    details: [
      'Sizes: 25mm (₱15), 32mm (₱18), 44mm (₱23), 58mm (₱25), 75mm (₱38)',
      'Surface finish: Glossy or Matte',
      'Bulk tiers: 50-100 pcs, 200 pcs, 300 pcs, 500+ pcs (rates down to ₱8.00/pc)',
      'Add-on option: Individual packaging (plastic & label)',
      'Hand-pressed with tinplate steel by Barth’s Studio in small batches'
    ],
    dimensions: '25mm / 32mm / 44mm / 58mm / 75mm',
    pinType: 'Classic steel pinback with safety lock',
    inStock: true,
    material: 'Tinplate steel'
  },
];

// Customer reviews displayed on the Home page
export const REVIEWS = [
  {
    id: 'rev-1',
    author: 'Frank Joseph G.',
    rating: 5,
    date: '3 days ago',
    comment: 'The button pins are so vibrant and the glossy finish is super sturdy! I have two pinned on my backpack strap and the pinbacks hold tight.',
    itemPurchased: 'Adobo Pins',
    verified: true,
  },
];
