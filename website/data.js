/* Indus Wok public website concept — content & presentation data.
 * Menu names and base prices mirror the POS seed menu. Live availability,
 * customisations and final checkout remain on the existing ordering page.
 */
(function () {
  const img = (name) => `./assets/img/${name}.webp`;
  const thumb = (name) => `./assets/img/${name}-thumb.webp`;

  const restaurant = {
    name: 'Indus Wok',
    tagline: 'Desi fire. Pan-Asian soul.',
    // Override before app.js with window.INDUSWOK_ORDER_URL when a custom domain is ready.
    orderUrl: window.INDUSWOK_ORDER_URL || 'https://induswok-pos.induswok.workers.dev/customer-order.html',
    phoneDisplay: '+91 88502 41377',
    phoneTel: '+918850241377',
    whatsappNumber: '918850241377',
    area: 'Andheri West, Mumbai',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=19.1363%2C72.8296',
    prepTime: '25–35 min'
  };

  const categoryImages = {
    wok: 'dragon-chicken',
    'rice-noodles': 'burnt-garlic-noodles',
    sushi: 'sushi-platter',
    ramen: 'tantanmen-ramen',
    bao: 'bbq-bao',
    sizzlers: 'paneer-sizzler',
    soups: 'tantanmen-ramen'
  };

  const signatures = [
    {
      id: 'dragon-chicken',
      name: 'Dragon Chicken',
      titleLines: ['Dragon', 'Chicken'],
      cat: 'Starters',
      catKey: 'wok',
      chapter: 'Full-flame favourite',
      price: 290,
      diet: 'nonveg',
      spice: 3,
      imageKey: 'dragon-chicken',
      desc: 'Crisp chicken tossed over high flame with dried red chillies, toasted cashews, sesame and spring onion.',
      longDesc: 'A Mumbai wok-night essential: shatter-crisp chicken coated in a glossy sweet-heat chilli glaze, finished with roasted cashews and fresh scallion greens.',
      tags: ['High-flame wok', 'Cashew crunch', 'Sweet heat']
    },
    {
      id: 'paneer-chilli',
      name: 'Paneer Chilli (Dry)',
      titleLines: ['Paneer', 'Chilli'],
      cat: 'Starters',
      catKey: 'wok',
      chapter: 'Vegetarian wok classic',
      price: 250,
      diet: 'veg',
      spice: 2,
      imageKey: 'paneer-chilli',
      desc: 'Golden paneer, blistered peppers and onion petals glazed in soy, garlic and green chilli.',
      longDesc: 'Soft-centred paneer with seared edges meets smoky peppers, sweet onion petals and a punchy soy-chilli glaze. Built for sharing — or keeping to yourself.',
      tags: ['Vegetarian', 'Blistered peppers', 'Soy & garlic']
    },
    {
      id: 'triple-schezwan',
      name: 'Triple Schezwan Rice',
      titleLines: ['Triple', 'Schezwan'],
      cat: 'Rice',
      catKey: 'rice-noodles',
      chapter: 'Mumbai comfort icon',
      price: 240,
      diet: 'veg',
      spice: 3,
      imageKey: 'triple-schezwan',
      desc: 'Wok-tossed rice, fiery Schezwan sauce and a crown of crisp noodles — three textures, one proper Mumbai classic.',
      longDesc: 'Smoky wok rice layered with punchy red Schezwan sauce and piled high with crunchy fried noodles. Every spoonful moves from crisp to saucy to smoky.',
      tags: ['Mumbai favourite', 'Crisp noodles', 'Fiery sauce']
    },
    {
      id: 'california-roll',
      name: 'California Roll',
      titleLines: ['California', 'Roll'],
      cat: 'Sushi',
      catKey: 'sushi',
      chapter: 'From the sushi board',
      price: 550,
      diet: 'nonveg',
      spice: 0,
      imageKey: 'sushi-platter',
      desc: 'Delicate seasoned rice, creamy avocado, crisp cucumber and savoury filling rolled with sesame and roe.',
      longDesc: 'A clean, cool counterpoint to the wok: seasoned sushi rice, avocado and cucumber wrapped inside-out and sliced with care. Served with ginger, wasabi and soy.',
      tags: ['Knife & rice', 'Cool & creamy', 'With ginger & soy']
    },
    {
      id: 'tantanmen',
      name: 'Tantanmen',
      titleLines: ['Tantan', 'men'],
      cat: 'Ramen',
      catKey: 'ramen',
      chapter: 'Broth bowl',
      price: 440,
      diet: 'nonveg',
      spice: 2,
      imageKey: 'tantanmen-ramen',
      desc: 'Sesame-rich chicken broth, springy noodles, seasoned mince, jammy egg, greens and a streak of chilli oil.',
      longDesc: 'Nutty sesame depth meets a slow-building chilli warmth. Springy noodles, savoury minced chicken, greens and soft egg make this a full meal in one bowl.',
      tags: ['Sesame broth', 'Jammy egg', 'Chilli oil']
    },
    {
      id: 'bbq-chicken-bao',
      name: 'BBQ Chicken Bao',
      titleLines: ['BBQ', 'Chicken Bao'],
      cat: 'Bao (3 Pcs)',
      catKey: 'bao',
      chapter: 'Steamed & stuffed · 3 pcs',
      price: 280,
      diet: 'nonveg',
      spice: 1,
      unit: '3 pcs',
      imageKey: 'bbq-bao',
      desc: 'Three cloud-soft folded buns packed with sticky BBQ chicken, pickled onion, cucumber and herbs.',
      longDesc: 'Pillowy steamed buns folded around lacquered BBQ chicken with crisp cucumber, bright pickled onion and coriander. Three to a plate, easy to pass around.',
      tags: ['3 pieces', 'Cloud-soft bun', 'Sticky BBQ']
    },
    {
      id: 'burnt-garlic-noodles',
      name: 'Chicken Burnt Garlic Noodles',
      titleLines: ['Burnt Garlic', 'Noodles'],
      cat: 'Noodles',
      catKey: 'rice-noodles',
      chapter: 'Smoky noodle bowl',
      price: 210,
      diet: 'nonveg',
      spice: 2,
      imageKey: 'burnt-garlic-noodles',
      desc: 'Springy Hakka noodles, chicken and crunchy vegetables tossed with deeply toasted golden garlic.',
      longDesc: 'Toasted garlic brings nutty depth to smoky soy-tossed noodles, julienned vegetables and tender chicken — familiar, aromatic and unmistakably wok-fired.',
      tags: ['Toasted garlic', 'Wok hei', 'Crunchy veg']
    },
    {
      id: 'paneer-sizzler',
      name: 'Paneer Tikka Fusion',
      titleLines: ['Paneer Tikka', 'Sizzler'],
      cat: 'Sizzlers',
      catKey: 'sizzlers',
      chapter: 'Arrives sizzling',
      price: 450,
      diet: 'veg',
      spice: 2,
      imageKey: 'paneer-sizzler',
      desc: 'Charred paneer tikka, peppers, baby corn and wok rice brought together on a hot fusion platter.',
      longDesc: 'Tandoori-style char meets Pan-Asian glaze: smoky paneer tikka, grilled peppers, baby corn and seasoned rice served bubbling hot.',
      tags: ['Vegetarian', 'Char & smoke', 'Hot platter']
    }
  ];

  const extraDishes = [
    { id: 'chicken-lollipop', name: 'Chicken Lollipop Masala', cat: 'Starters', catKey: 'wok', price: 250, diet: 'nonveg', desc: 'Frenched chicken winglets tossed in a punchy masala glaze.', imageKey: 'dragon-chicken' },
    { id: 'chicken-kung-pao', name: 'Chicken Kung Pao', cat: 'Starters', catKey: 'wok', price: 250, diet: 'nonveg', desc: 'Diced chicken, dried chillies and roasted nuts in savoury sauce.', imageKey: 'dragon-chicken' },
    { id: 'mushroom-chilli', name: 'Mushroom Chilli', cat: 'Starters', catKey: 'wok', price: 240, diet: 'veg', desc: 'Crisp mushrooms wok-tossed with peppers, garlic and chilli.', imageKey: 'paneer-chilli' },
    { id: 'veg-crispy', name: 'Veg Crispy', cat: 'Starters', catKey: 'wok', price: 270, diet: 'veg', desc: 'Crunchy mixed vegetables in a glossy sweet-spicy glaze.', imageKey: 'paneer-chilli' },
    { id: 'gobi-manchurian', name: 'Gobi Manchurian', cat: 'Starters', catKey: 'wok', price: 260, diet: 'veg', desc: 'Golden cauliflower florets in garlic, ginger and soy.', imageKey: 'paneer-chilli' },
    { id: 'chicken-burnt-garlic-rice', name: 'Chicken Burnt Garlic Rice', cat: 'Rice', catKey: 'rice-noodles', price: 220, diet: 'nonveg', desc: 'Smoky wok rice with chicken and toasted garlic.', imageKey: 'burnt-garlic-noodles' },
    { id: 'chicken-triple-noodles', name: 'Chicken Triple Noodles', cat: 'Noodles', catKey: 'rice-noodles', price: 250, diet: 'nonveg', desc: 'Chicken noodles, bold Schezwan sauce and crisp noodle crunch.', imageKey: 'triple-schezwan' },
    { id: 'chicken-hakka-noodles', name: 'Chicken Hakka Noodles', cat: 'Noodles', catKey: 'rice-noodles', price: 170, diet: 'nonveg', desc: 'Classic wok-tossed noodles with chicken and crisp vegetables.', imageKey: 'burnt-garlic-noodles' },
    { id: 'schezwan-hakka-noodles', name: 'Schezwan Hakka Noodles', cat: 'Noodles', catKey: 'rice-noodles', price: 180, diet: 'veg', desc: 'Vegetable Hakka noodles fired with house-style Schezwan heat.', imageKey: 'burnt-garlic-noodles' },
    { id: 'veg-singapore-noodles', name: 'Veg Singapore Noodles', cat: 'Noodles', catKey: 'rice-noodles', price: 210, diet: 'veg', desc: 'Golden spiced noodles tossed with crunchy garden vegetables.', imageKey: 'burnt-garlic-noodles' },
    { id: 'prawn-tempura-roll', name: 'Prawn Tempura', cat: 'Sushi', catKey: 'sushi', price: 550, diet: 'nonveg', desc: 'Crisp tempura prawn rolled with seasoned sushi rice.', imageKey: 'sushi-platter' },
    { id: 'teriyaki-chicken-roll', name: 'Teriyaki Chicken Roll', cat: 'Sushi', catKey: 'sushi', price: 450, diet: 'nonveg', desc: 'Sweet-savoury teriyaki chicken in a neat sushi roll.', imageKey: 'sushi-platter' },
    { id: 'spicy-fish-roll', name: 'Spicy Fish Roll', cat: 'Sushi', catKey: 'sushi', price: 550, diet: 'nonveg', desc: 'Seasoned fish with a gentle chilli kick and sushi rice.', imageKey: 'sushi-platter' },
    { id: 'crispy-tofu-roll', name: 'Crispy Tofu Roll', cat: 'Sushi', catKey: 'sushi', price: 450, diet: 'veg', desc: 'Crisp tofu, vegetables and seasoned rice.', imageKey: 'sushi-platter' },
    { id: 'asparagus-tempura', name: 'Asparagus Tempura', cat: 'Sushi', catKey: 'sushi', price: 400, diet: 'veg', desc: 'Crunchy tempura asparagus in a vegetarian roll.', imageKey: 'sushi-platter' },
    { id: 'chicken-paitan', name: 'Chicken Paitan', cat: 'Ramen', catKey: 'ramen', price: 480, diet: 'nonveg', desc: 'Rich, creamy-style chicken broth with ramen noodles.', imageKey: 'tantanmen-ramen' },
    { id: 'miso-ramen', name: 'Miso Ramen', cat: 'Ramen', catKey: 'ramen', price: 450, diet: 'veg', desc: 'Savoury fermented-soy depth with noodles and vegetables.', imageKey: 'tantanmen-ramen' },
    { id: 'spicy-korean-ramen', name: 'Spicy Korean Ramen', cat: 'Ramen', catKey: 'ramen', price: 450, diet: 'nonveg', desc: 'Bold Korean-inspired chilli broth and springy noodles.', imageKey: 'tantanmen-ramen' },
    { id: 'shoyu-chicken', name: 'Shoyu Chicken', cat: 'Ramen', catKey: 'ramen', price: 440, diet: 'nonveg', desc: 'Clear soy-seasoned broth with chicken and noodles.', imageKey: 'tantanmen-ramen' },
    { id: 'kimchi-veg-ramen', name: 'Kimchi Veg Ramen', cat: 'Ramen', catKey: 'ramen', price: 400, diet: 'veg', desc: 'Tangy kimchi warmth with garden vegetables and noodles.', imageKey: 'tantanmen-ramen' },
    { id: 'prawns-dynamite-bao', name: 'Prawns Dynamite', cat: 'Bao (3 Pcs)', catKey: 'bao', price: 320, diet: 'nonveg', unit: '3 pcs', desc: 'Crisp prawns with creamy dynamite-style heat in steamed bao.', imageKey: 'bbq-bao' },
    { id: 'spicy-paneer-bao', name: 'Spicy Paneer Bao', cat: 'Bao (3 Pcs)', catKey: 'bao', price: 240, diet: 'veg', unit: '3 pcs', desc: 'Chilli-glazed paneer and crisp slaw in soft steamed buns.', imageKey: 'bbq-bao' },
    { id: 'mushroom-melt-bao', name: 'Mushroom Melt', cat: 'Bao (3 Pcs)', catKey: 'bao', price: 250, diet: 'veg', unit: '3 pcs', desc: 'Savoury mushrooms and soft steamed buns.', imageKey: 'bbq-bao' },
    { id: 'triple-fusion', name: 'Triple Fusion', cat: 'Sizzlers', catKey: 'sizzlers', price: 520, diet: 'nonveg', desc: 'A generous mixed fusion platter served sizzling.', imageKey: 'paneer-sizzler' },
    { id: 'prawns-garlic-sizzler', name: 'Prawns Garlic', cat: 'Sizzlers', catKey: 'sizzlers', price: 550, diet: 'nonveg', desc: 'Garlic-tossed prawns with vegetables and rice on a hot plate.', imageKey: 'paneer-sizzler' },
    { id: 'chicken-pepper-sizzler', name: 'Chicken Pepper', cat: 'Sizzlers', catKey: 'sizzlers', price: 490, diet: 'nonveg', desc: 'Cracked-pepper chicken with smoky vegetables and rice.', imageKey: 'paneer-sizzler' },
    { id: 'exotic-veg-sizzler', name: 'Exotic Veg Sizzler', cat: 'Sizzlers', catKey: 'sizzlers', price: 450, diet: 'veg', desc: 'Garden and oriental vegetables glazed on a sizzling platter.', imageKey: 'paneer-sizzler' },
    { id: 'mushroom-sizzler', name: 'Mushroom Sizzler', cat: 'Sizzlers', catKey: 'sizzlers', price: 460, diet: 'veg', desc: 'Seared mushrooms, peppers and rice with savoury sauce.', imageKey: 'paneer-sizzler' },
    { id: 'chicken-manchow', name: 'Chicken Manchow', cat: 'Soups', catKey: 'soups', price: 150, diet: 'nonveg', desc: 'Garlicky chicken soup finished with crisp noodles.', imageKey: 'tantanmen-ramen' },
    { id: 'veg-manchow', name: 'Veg Manchow', cat: 'Soups', catKey: 'soups', price: 120, diet: 'veg', desc: 'Hot, garlicky vegetable broth with crisp noodles.', imageKey: 'tantanmen-ramen' },
    { id: 'hot-sour-chicken', name: 'Chicken Hot & Sour', cat: 'Soups', catKey: 'soups', price: 150, diet: 'nonveg', desc: 'Peppery, tangy broth with chicken and vegetables.', imageKey: 'tantanmen-ramen' },
    { id: 'lemon-coriander-veg', name: 'Veg Lemon Coriander', cat: 'Soups', catKey: 'soups', price: 130, diet: 'veg', desc: 'Bright citrus and fresh coriander in a light vegetable broth.', imageKey: 'tantanmen-ramen' }
  ];

  const allDishes = [...signatures, ...extraDishes].map((dish) => {
    const key = dish.imageKey || categoryImages[dish.catKey] || 'dragon-chicken';
    return {
      unit: '',
      spice: 0,
      tags: [],
      longDesc: dish.desc,
      ...dish,
      image: img(key),
      thumb: thumb(key)
    };
  });

  const dishMap = Object.fromEntries(allDishes.map((dish) => [dish.id, dish]));

  const builderCategories = [
    { id: 'all', label: 'Favourites' },
    { id: 'wok', label: 'Wok & starters' },
    { id: 'rice-noodles', label: 'Rice & noodles' },
    { id: 'sushi', label: 'Sushi' },
    { id: 'ramen', label: 'Ramen' },
    { id: 'bao', label: 'Bao' },
    { id: 'sizzlers', label: 'Sizzlers' }
  ];

  const chapters = [
    {
      id: 'welcome',
      short: 'Welcome',
      kicker: 'The Indus Wok table',
      title: 'One kitchen. Many cravings.',
      subtitle: 'Mumbai-style Indo-Chinese fire alongside sushi, ramen, bao and sizzlers.',
      image: './assets/img/kitchen-fire.webp',
      note: 'Wok hei is the smoky breath a seasoned wok gives food over full flame. Around here, it shares the table with sharp knife work, slow-sipping broths and cloud-soft bao.',
      items: []
    },
    {
      id: 'wok',
      short: 'Wok & starters',
      kicker: 'Chapter 01 · Full flame',
      title: 'From the wok',
      subtitle: 'High heat, glossy sauces, proper crunch.',
      image: './assets/img/dragon-chicken.webp',
      note: 'Start with one crisp, one saucy and plenty of napkins. Pair with burnt garlic rice or triple Schezwan.',
      items: [
        { dishId: 'dragon-chicken', note: 'Dried chillies, cashew, sesame' },
        { dishId: 'chicken-lollipop', note: 'Winglets, masala glaze' },
        { dishId: 'chicken-kung-pao', note: 'Diced chicken, nuts, dried chilli' },
        { dishId: 'paneer-chilli', note: 'Golden paneer, peppers, soy-chilli' },
        { dishId: 'mushroom-chilli', note: 'Crisp mushrooms, garlic, green chilli' },
        { dishId: 'veg-crispy', note: 'Mixed vegetables, sweet-spicy glaze' }
      ]
    },
    {
      id: 'rice-noodles',
      short: 'Rice & noodles',
      kicker: 'Chapter 02 · Wok hei',
      title: 'Rice & noodles',
      subtitle: 'Smoky grains, springy strands and Mumbai-style triples.',
      image: './assets/img/triple-schezwan.webp',
      note: 'Burnt garlic for deep savoury warmth; Schezwan when the table wants heat; triple when you refuse to choose.',
      items: [
        { dishId: 'triple-schezwan', note: 'Veg fried rice, Schezwan sauce, crisp noodles' },
        { dishId: 'chicken-triple-noodles', note: 'Chicken noodles, sauce, crisp noodles' },
        { dishId: 'burnt-garlic-noodles', note: 'Chicken, toasted garlic, spring onion' },
        { dishId: 'chicken-burnt-garlic-rice', note: 'Smoky rice, chicken, golden garlic' },
        { dishId: 'chicken-hakka-noodles', note: 'Classic chicken and crunchy vegetables' },
        { dishId: 'schezwan-hakka-noodles', note: 'Vegetarian noodles with Schezwan heat' }
      ]
    },
    {
      id: 'sushi',
      short: 'Sushi',
      kicker: 'Chapter 03 · Knife & rice',
      title: 'Sushi rolls',
      subtitle: 'Cool, precise rolls for the middle of the table.',
      image: './assets/img/sushi-craft.webp',
      note: 'A quieter rhythm beside the fire. Vegetarian tempura and tofu rolls sit alongside prawn, chicken and fish.',
      items: [
        { dishId: 'california-roll', note: 'Avocado, cucumber, sesame & roe' },
        { dishId: 'prawn-tempura-roll', note: 'Crisp prawn tempura roll' },
        { dishId: 'spicy-fish-roll', note: 'Seasoned fish, gentle chilli warmth' },
        { dishId: 'teriyaki-chicken-roll', note: 'Sweet-savoury teriyaki chicken' },
        { dishId: 'crispy-tofu-roll', note: 'Vegetarian · crisp tofu & vegetables' },
        { dishId: 'asparagus-tempura', note: 'Vegetarian · tempura asparagus' }
      ]
    },
    {
      id: 'ramen',
      short: 'Ramen',
      kicker: 'Chapter 04 · Broth & slurp',
      title: 'Ramen bowls',
      subtitle: 'Deep broths, springy noodles and slow-building warmth.',
      image: './assets/img/tantanmen-ramen.webp',
      note: 'Creamy sesame, savoury miso, clear shoyu or Korean-inspired heat — each bowl eats like a complete meal.',
      items: [
        { dishId: 'tantanmen', note: 'Sesame-chicken broth, mince, chilli oil' },
        { dishId: 'chicken-paitan', note: 'Rich chicken broth, noodles' },
        { dishId: 'shoyu-chicken', note: 'Soy-seasoned broth, chicken' },
        { dishId: 'spicy-korean-ramen', note: 'Korean-inspired chilli broth' },
        { dishId: 'miso-ramen', note: 'Vegetarian · savoury miso depth' },
        { dishId: 'kimchi-veg-ramen', note: 'Vegetarian · tangy kimchi warmth' }
      ]
    },
    {
      id: 'bao-soups',
      short: 'Bao & soups',
      kicker: 'Chapter 05 · Steam & comfort',
      title: 'Bao & hot soups',
      subtitle: 'Cloud-soft buns and bowls to begin gently.',
      image: './assets/img/bbq-bao.webp',
      note: 'Bao arrive as three pieces — ideal for adding one more thing to the table without committing to a main.',
      items: [
        { dishId: 'bbq-chicken-bao', note: '3 pcs · sticky BBQ chicken, herbs' },
        { dishId: 'prawns-dynamite-bao', note: '3 pcs · crisp prawns, dynamite-style heat' },
        { dishId: 'spicy-paneer-bao', note: '3 pcs · chilli paneer, crisp slaw' },
        { dishId: 'mushroom-melt-bao', note: '3 pcs · savoury mushroom filling' },
        { dishId: 'chicken-manchow', note: 'Garlicky chicken broth, crisp noodles' },
        { dishId: 'lemon-coriander-veg', note: 'Vegetarian · lemon & fresh coriander' }
      ]
    },
    {
      id: 'sizzlers',
      short: 'Sizzlers',
      kicker: 'Chapter 06 · Hot platter',
      title: 'Sizzlers',
      subtitle: 'Char, smoke and sauce — built to arrive loud.',
      image: './assets/img/paneer-sizzler.webp',
      note: 'For bigger appetites and centre-of-the-table moments, with vegetarian paneer, mushroom and exotic-veg options.',
      items: [
        { dishId: 'paneer-sizzler', note: 'Vegetarian · charred paneer tikka, peppers, rice' },
        { dishId: 'triple-fusion', note: 'Generous mixed fusion platter' },
        { dishId: 'prawns-garlic-sizzler', note: 'Prawns, toasted garlic, vegetables' },
        { dishId: 'chicken-pepper-sizzler', note: 'Cracked pepper, chicken, smoky veg' },
        { dishId: 'exotic-veg-sizzler', note: 'Vegetarian · oriental & garden vegetables' },
        { dishId: 'mushroom-sizzler', note: 'Vegetarian · seared mushrooms, peppers' }
      ]
    }
  ];

  const presets = [
    {
      id: 'wok-night',
      label: 'Wok night for two',
      detail: 'Crisp, saucy & smoky',
      items: { 'dragon-chicken': 1, 'paneer-chilli': 1, 'triple-schezwan': 1 }
    },
    {
      id: 'sushi-slurp',
      label: 'Sushi & slurp',
      detail: 'Cool rolls meets hot broth',
      items: { 'california-roll': 1, tantanmen: 1, 'bbq-chicken-bao': 1 }
    },
    {
      id: 'family-feast',
      label: 'Family wok spread',
      detail: 'Veg + non-veg sharing plates',
      items: { 'dragon-chicken': 1, 'paneer-chilli': 1, 'triple-schezwan': 2, 'burnt-garlic-noodles': 2, 'paneer-sizzler': 1 }
    }
  ];

  const defaultShortlist = { 'dragon-chicken': 1, 'triple-schezwan': 1, 'bbq-chicken-bao': 1 };

  const moods = [
    { id: 'heat', number: '01', kicker: 'Bring the heat', title: 'Chilli, garlic & full flame', text: 'Dragon Chicken, Paneer Chilli and Kung Pao for tables that like a proper kick.', image: './assets/img/dragon-chicken.webp', chapter: 1, category: 'wok', accent: '#d43a2d' },
    { id: 'mumbai', number: '02', kicker: 'Pure Mumbai comfort', title: 'Make it a triple', text: 'Saucy rice or noodles crowned with crisp fried strands. Extra crunch non-negotiable.', image: './assets/img/triple-schezwan.webp', chapter: 2, category: 'rice-noodles', accent: '#e56a2e' },
    { id: 'cool', number: '03', kicker: 'Clean & precise', title: 'A sushi kind of evening', text: 'California, tempura prawn, spicy fish and vegetarian rolls from the cooler side of the kitchen.', image: './assets/img/sushi-platter.webp', chapter: 3, category: 'sushi', accent: '#c79a3a' },
    { id: 'broth', number: '04', kicker: 'One-bowl comfort', title: 'Stay for another slurp', text: 'Sesame-rich Tantanmen, miso, shoyu and Korean-inspired bowls built for slow evenings.', image: './assets/img/tantanmen-ramen.webp', chapter: 4, category: 'ramen', accent: '#b91327' },
    { id: 'soft', number: '05', kicker: 'Pass them around', title: 'Pillowy bao, sticky centres', text: 'Three steamed buns per plate — BBQ chicken, dynamite prawn, spicy paneer or mushroom.', image: './assets/img/bbq-bao.webp', chapter: 5, category: 'bao', accent: '#9d3847' },
    { id: 'loud', number: '06', kicker: 'Big-table energy', title: 'Let the platter sizzle', text: 'Paneer tikka fusion, prawns garlic, cracked-pepper chicken and mixed grills on hot plates.', image: './assets/img/paneer-sizzler.webp', chapter: 6, category: 'sizzlers', accent: '#d49a3a' }
  ];

  const strips = [
    { id: 'wok-pass', label: 'Wok station', kicker: 'Full flame', title: 'Tossed, not stewed', text: 'High heat keeps vegetables lively and gives noodles, rice and chilli glazes that unmistakable smoky edge.', image: './assets/img/kitchen-fire.webp', chapter: 1 },
    { id: 'sushi-board', label: 'Sushi board', kicker: 'Knife & rice', title: 'The calm beside the fire', text: 'Seasoned rice, crisp vegetables and clean cuts bring a cooler, more precise rhythm to the same menu.', image: './assets/img/sushi-craft.webp', chapter: 3 },
    { id: 'broth-pot', label: 'Ramen bowls', kicker: 'Broth & slurp', title: 'Built from the broth up', text: 'Sesame, miso, shoyu or chilli warmth — layered bowls with noodles, greens and satisfying toppings.', image: './assets/img/tantanmen-ramen.webp', chapter: 4 },
    { id: 'steam-basket', label: 'Bao & steam', kicker: 'Soft centre', title: 'Three buns, zero formality', text: 'Soft folded bao with sticky, crunchy fillings are made for one-more-plate ordering.', image: './assets/img/bbq-bao.webp', chapter: 5 },
    { id: 'hot-platter', label: 'Sizzler pass', kicker: 'Hear it first', title: 'Arrives with theatre', text: 'Charred paneer, chicken, prawns and vegetables land hot, glossy and ready for bigger appetites.', image: './assets/img/paneer-sizzler.webp', chapter: 6 },
    { id: 'doorstep', label: 'Pickup & delivery', kicker: 'At home', title: 'From our wok to your plans', text: 'Order pickup or delivery from the live menu, then follow confirmation and preparation with live order tracking.', image: './assets/img/triple-schezwan.webp', chapter: null }
  ];

  window.IW_SITE_DATA = {
    restaurant,
    signatures: allDishes.slice(0, signatures.length),
    allDishes,
    dishMap,
    builderCategories,
    chapters,
    presets,
    defaultShortlist,
    moods,
    strips
  };
})();
