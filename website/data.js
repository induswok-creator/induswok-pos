/* Indus Wok public website — restaurant config & price-free editorial layer.
 *
 * Menu items, categories, subcategories, full/half prices, veg/non-veg marks,
 * half-portion eligibility and sold-out flags come from POS rows:
 *   1. website/menu-snapshot.js (static fallback for instant first paint), then
 *   2. website/pos-menu.js (read-only live POS menu from the same Firestore doc
 *      used by customer-order.html — only j.menu is read).
 *
 * Editorial notes below add copy/photo choices for photographed dishes ONLY.
 * They never set or override a price, stock flag, category or portion rule.
 */
(function () {
  'use strict';

  const MODEL = window.IW_MENU_MODEL;
  if (!MODEL) return;

  const restaurant = {
    name: 'Indus Wok',
    tagline: 'Desi fire. Pan-Asian soul.',
    // Override before data.js with window.INDUSWOK_ORDER_URL when a custom domain is ready.
    orderUrl: window.INDUSWOK_ORDER_URL || 'https://induswok-pos.induswok.workers.dev/customer-order.html',
    phoneDisplay: '+91 88502 41377',
    phoneTel: '+918850241377',
    whatsappNumber: '918850241377',
    area: window.INDUSWOK_AREA || 'Shivar Garden, Mira Road',
    addressLine: 'Shivar Garden, Mira Road East, Mira Bhayandar, Maharashtra 401107',
    bookArea: 'Shivar Garden · Mira Road',
    // Area search until the exact storefront Google Maps pin / Plus Code is supplied (never reuse Andheri coords).
    mapsUrl: window.INDUSWOK_MAPS_URL || 'https://www.google.com/maps/search/?api=1&query=Shivar%20Garden%2C%20Mira%20Road%20East%2C%20Mira%20Bhayandar%2C%20Maharashtra%20401107',
    prepTime: '25–35 min',
    gstRate: 0.05 // matches customer-order.html: Math.round(subtotal * 0.05)
  };

  const editorial = {
    featuredNames: [
      'Dragon Chicken',
      'Paneer Chilli (Dry)',
      'Triple Schezwan Rice',
      'California Roll',
      'Tantanmen',
      'BBQ Chicken Bao',
      'Chicken Burnt Garlic Noodles',
      'Paneer Tikka Fusion'
    ],

    dishes: {
      'Dragon Chicken': {
        aliases: ['Dragon Chicken Dry'],
        titleLines: ['Dragon', 'Chicken'],
        chapter: 'Full-flame favourite',
        spice: 3,
        imageKey: 'dragon-chicken',
        desc: 'Crisp chicken tossed over high flame with dried red chillies, toasted cashews, sesame and spring onion.',
        longDesc: 'A Mumbai wok-night essential: shatter-crisp chicken coated in a glossy sweet-heat chilli glaze, finished with roasted cashews and fresh scallion greens.',
        tags: ['High-flame wok', 'Cashew crunch', 'Sweet heat']
      },
      'Paneer Chilli (Dry)': {
        aliases: ['Paneer Chilli Dry', 'Chilli Paneer Dry'],
        titleLines: ['Paneer', 'Chilli'],
        chapter: 'Vegetarian wok classic',
        spice: 2,
        imageKey: 'paneer-chilli',
        desc: 'Golden paneer, blistered peppers and onion petals glazed in soy, garlic and green chilli.',
        longDesc: 'Soft-centred paneer with seared edges meets smoky peppers, sweet onion petals and a punchy soy-chilli glaze. Built for sharing — or keeping to yourself.',
        tags: ['Vegetarian', 'Blistered peppers', 'Soy & garlic']
      },
      'Triple Schezwan Rice': {
        aliases: ['Veg Triple Schezwan', 'Veg Triple Schezwan Rice'],
        titleLines: ['Triple', 'Schezwan'],
        chapter: 'Mumbai comfort icon',
        spice: 3,
        imageKey: 'triple-schezwan',
        desc: 'Wok-tossed rice, fiery Schezwan sauce and a crown of crisp noodles — three textures, one proper Mumbai classic.',
        longDesc: 'Smoky wok rice layered with punchy red Schezwan sauce and piled high with crunchy fried noodles. Every spoonful moves from crisp to saucy to smoky.',
        tags: ['Mumbai favourite', 'Crisp noodles', 'Fiery sauce']
      },
      'California Roll': {
        titleLines: ['California', 'Roll'],
        chapter: 'From the sushi board',
        spice: 0,
        imageKey: 'sushi-platter',
        desc: 'Delicate seasoned rice, creamy avocado, crisp cucumber and savoury filling rolled with sesame and roe.',
        longDesc: 'A clean, cool counterpoint to the wok: seasoned sushi rice, avocado and cucumber wrapped inside-out and sliced with care. Served with ginger, wasabi and soy.',
        tags: ['Knife & rice', 'Cool & creamy', 'With ginger & soy']
      },
      Tantanmen: {
        titleLines: ['Tantan', 'men'],
        chapter: 'Broth bowl',
        spice: 2,
        imageKey: 'tantanmen-ramen',
        desc: 'Sesame-rich chicken broth, springy noodles, seasoned mince, jammy egg, greens and a streak of chilli oil.',
        longDesc: 'Nutty sesame depth meets a slow-building chilli warmth. Springy noodles, savoury minced chicken, greens and soft egg make this a full meal in one bowl.',
        tags: ['Sesame broth', 'Jammy egg', 'Chilli oil']
      },
      'BBQ Chicken Bao': {
        titleLines: ['BBQ', 'Chicken Bao'],
        chapter: 'Steamed & stuffed',
        spice: 1,
        imageKey: 'bbq-bao',
        desc: 'Cloud-soft folded buns packed with sticky BBQ chicken, pickled onion, cucumber and herbs.',
        longDesc: 'Pillowy steamed buns folded around lacquered BBQ chicken with crisp cucumber, bright pickled onion and coriander. Easy to pass around the table.',
        tags: ['Cloud-soft bun', 'Sticky BBQ', 'Made for sharing']
      },
      'Chicken Burnt Garlic Noodles': {
        aliases: ['Burnt Garlic Chicken Noodles'],
        titleLines: ['Burnt Garlic', 'Noodles'],
        chapter: 'Smoky noodle bowl',
        spice: 2,
        imageKey: 'burnt-garlic-noodles',
        desc: 'Springy Hakka noodles, chicken and crunchy vegetables tossed with deeply toasted golden garlic.',
        longDesc: 'Toasted garlic brings nutty depth to smoky soy-tossed noodles, julienned carrots and peppers, and tender chicken — familiar, aromatic and unmistakably wok-fired.',
        tags: ['Toasted garlic', 'Wok hei', 'Crunchy veg']
      },
      'Paneer Tikka Fusion': {
        aliases: ['Paneer Tikka Sizzler', 'Paneer Sizzler'],
        titleLines: ['Paneer Tikka', 'Fusion'],
        chapter: 'Arrives sizzling',
        spice: 2,
        imageKey: 'paneer-sizzler',
        desc: 'Charred paneer tikka, peppers, baby corn and wok rice brought together on a hot fusion platter.',
        longDesc: 'Tandoori-style char meets Pan-Asian glaze: smoky paneer tikka, grilled peppers, baby corn and seasoned rice served bubbling hot.',
        tags: ['Vegetarian', 'Char & smoke', 'Hot platter']
      }
    },

    /* v1 shortlist keys → normalized POS dish names (prices always re-read from POS). */
    legacyShortlistAliases: {
      'dragon-chicken': 'Dragon Chicken',
      'paneer-chilli': 'Paneer Chilli (Dry)',
      'triple-schezwan': 'Triple Schezwan Rice',
      'california-roll': 'California Roll',
      tantanmen: 'Tantanmen',
      'bbq-chicken-bao': 'BBQ Chicken Bao',
      'burnt-garlic-noodles': 'Chicken Burnt Garlic Noodles',
      'paneer-sizzler': 'Paneer Tikka Fusion',
      'chicken-lollipop': 'Chicken Lollipop Masala',
      'chicken-kung-pao': 'Chicken Kung Pao',
      'mushroom-chilli': 'Mushroom Chilli',
      'veg-crispy': 'Veg Crispy',
      'gobi-manchurian': 'Gobi Manchurian',
      'chicken-burnt-garlic-rice': 'Chicken Burnt Garlic Rice',
      'chicken-triple-noodles': 'Chicken Triple Noodles',
      'chicken-hakka-noodles': 'Chicken Hakka Noodles',
      'schezwan-hakka-noodles': 'Schezwan Hakka Noodles',
      'veg-singapore-noodles': 'Veg Singapore Noodles',
      'prawn-tempura-roll': 'Prawn Tempura',
      'teriyaki-chicken-roll': 'Teriyaki Chicken Roll',
      'spicy-fish-roll': 'Spicy Fish Roll',
      'crispy-tofu-roll': 'Crispy Tofu Roll',
      'asparagus-tempura': 'Asparagus Tempura',
      'chicken-paitan': 'Chicken Paitan',
      'miso-ramen': 'Miso Ramen',
      'spicy-korean-ramen': 'Spicy Korean Ramen',
      'shoyu-chicken': 'Shoyu Chicken',
      'kimchi-veg-ramen': 'Kimchi Veg Ramen',
      'prawns-dynamite-bao': 'Prawns Dynamite',
      'spicy-paneer-bao': 'Spicy Paneer Bao',
      'mushroom-melt-bao': 'Mushroom Melt',
      'triple-fusion': 'Triple Fusion',
      'prawns-garlic-sizzler': 'Prawns Garlic',
      'chicken-pepper-sizzler': 'Chicken Pepper',
      'exotic-veg-sizzler': 'Exotic Veg Sizzler',
      'mushroom-sizzler': 'Mushroom Sizzler',
      'chicken-manchow': 'Chicken Manchow',
      'veg-manchow': 'Veg Manchow',
      'hot-sour-chicken': 'Chicken Hot & Sour',
      'lemon-coriander-veg': 'Veg Lemon Coriander'
    }
  };

  const snapshot = window.IW_POS_MENU_SNAPSHOT || { source: 'missing', menu: [] };
  const buildView = (rawMenu) => MODEL.buildMenuView(rawMenu, editorial);
  const initialView = buildView(snapshot.menu);

  window.IW_MENU_EDITORIAL = editorial;
  window.IW_BUILD_MENU_VIEW = buildView;
  window.IW_SITE_DATA = {
    restaurant,
    editorial,
    snapshot: { source: snapshot.source, generatedAt: snapshot.generatedAt || null },
    ...initialView
  };
})();
