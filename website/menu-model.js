/* Indus Wok — POS menu normaliser & view model (dependency-free UMD).
 *
 * Input: POS menu rows ({ id, cat, sub, name, full|price, half, veg, outOfStock, qrHalf })
 * matching index.html / customer-order.html / menu-editor.html.
 * Output: everything the marketing site renders — dishes, categories, paginated
 * menu-book spreads, hero signatures, presets, default shortlist, moods & strips.
 *
 * Prices, portion availability and stock ALWAYS come from the POS rows; editorial
 * notes only ever add copy and photography, never override a POS price.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.IW_MENU_MODEL = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const PAGE_SIZE = 6;
  const INDEX_PAGE_SIZE = 6;
  const MAX_HERO = 8;
  const MAX_ITEMS = 1000;

  const PLATE_KEYS = [
    'dragon-chicken',
    'paneer-chilli',
    'triple-schezwan',
    'sushi-platter',
    'tantanmen-ramen',
    'bbq-bao',
    'burnt-garlic-noodles',
    'paneer-sizzler'
  ];
  const PLATE_SET = new Set(PLATE_KEYS);

  const img = (key) => `./assets/img/${key}.webp`;
  const thumb = (key) => (PLATE_SET.has(key) ? `./assets/img/${key}-thumb.webp` : img(key));
  const pad2 = (n) => String(n).padStart(2, '0');
  const money = (value) => `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;

  function normName(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[’']/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
  }

  function slugify(value) {
    return normName(value).replace(/\s+/g, '-').slice(0, 48) || 'item';
  }

  function safeIdPart(value) {
    return String(value || '')
      .trim()
      .replace(/[^A-Za-z0-9_-]+/g, (chunk) => Array.from(chunk).map((ch) => `_${ch.codePointAt(0).toString(16)}`).join(''))
      .slice(0, 72);
  }

  function roundPrice(value) {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.round(n * 100) / 100;
  }

  /* Exact half-portion rule from customer-order.html */
  function canHalf(item) {
    const txt = `${item.cat || ''} ${item.sub || ''} ${item.name || ''}`.toLowerCase();
    if (!(Number(item.half) > 0)) return false;
    if (item.qrHalf === true) return true;
    if (item.qrHalf === false) return false;
    if (/soup|starter|starters|appetizer|dry|gravy|combo|meal/.test(txt)) return false;
    return /rice|noodle|noodles/.test(txt);
  }

  function pluralWord(word) {
    const w = String(word || '');
    if (/(?:ch|sh|s|x|z)$/i.test(w)) return `${w}es`;
    if (/[^aeiou]y$/i.test(w)) return `${w.slice(0, -1)}ies`;
    return `${w}s`;
  }

  function plural(count, word) {
    return `${count} ${count === 1 ? word : pluralWord(word)}`;
  }

  function joinNames(names) {
    const list = names.filter(Boolean);
    if (list.length <= 1) return list[0] || '';
    if (list.length === 2) return `${list[0]} and ${list[1]}`;
    return `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
  }

  function kindForCategory(cat) {
    const txt = String(cat || '').toLowerCase();
    if (/soup/.test(txt)) return 'soup';
    if (/sushi|maki|uramaki|nigiri|sashimi|california|philadelphia/.test(txt)) return 'sushi';
    if (/ramen/.test(txt)) return 'ramen';
    if (/\bbao\b|\bdim\s?sum\b|\bmomos?\b|dumpling|gyoza/.test(txt)) return 'bao';
    if (/sizzler|grill|platter|steak|teppan/.test(txt)) return 'sizzler';
    if (/noodle|hakka|chow\s?mein|udon|soba|pad\s?thai|pasta|spaghetti/.test(txt)) return 'noodles';
    if (/\brice\b|biryani|donburi|khao/.test(txt)) return 'rice';
    if (/starter|appetiz|appetis|snack|small\s?plate|wok|chilli|chili|manchurian|tikka|crispy|lollipop|spring\s?roll|tempura|wings|fries|salad|kimchi|edamame/.test(txt)) return 'wok';
    if (/beverage|drink|mocktail|cocktail|juice|shake|smoothie|cooler|soda|\btea\b|coffee|water|lassi|lemonade|mojito/.test(txt)) return 'drinks';
    if (/dessert|sweet|ice\s?cream|gelato|brownie|cake|kulfi|pudding|mochi|cheesecake/.test(txt)) return 'dessert';
    if (/combo|meal|thali|lunch\s?box|bento|bowl|platter\s?for|value/.test(txt)) return 'combo';
    if (/main|gravy|curry|entree|entrée|special|thai|korean|pan\s?asian|asian|chinese|continental|seafood|chicken|paneer|veg\b/.test(txt)) return 'mains';
    return 'other';
  }

  function inferUnit(cat, name) {
    const match = String(cat || '').match(/\((\d+\s*(?:pcs?|pieces?))\)/i) || String(name || '').match(/\((\d+\s*(?:pcs?|pieces?))\)/i);
    return match ? match[1].replace(/pieces?/i, 'pcs').replace(/\s+/g, ' ').trim() : '';
  }

  /* Split a POS name into balanced lines without dropping or altering a word. */
  function splitTitle(name) {
    const clean = String(name || '').trim().replace(/\s+/g, ' ');
    if (clean.length <= 13) return [clean];
    const words = clean.split(' ');
    if (words.length === 1) return [clean];
    let best = null;
    for (let i = 1; i < words.length; i += 1) {
      const first = words.slice(0, i).join(' ');
      const second = words.slice(i).join(' ');
      if (second.length <= 22 || i === words.length - 1) {
        const score = Math.max(first.length, second.length) + Math.abs(first.length - second.length) * 0.25 + (second.length > 16 ? 6 : 0);
        if (!best || score < best.score) best = { score, lines: [first, second] };
      }
    }
    const lines = best ? best.lines : [words[0], words.slice(1).join(' ')];
    if (lines[1].length > 18 && lines[1].split(' ').length > 1) {
      const rest = lines[1].split(' ');
      const cut = Math.ceil(rest.length / 2);
      return [lines[0], rest.slice(0, cut).join(' '), rest.slice(cut).join(' ')];
    }
    return lines;
  }

  function imageKeyForDish(dish, kind) {
    const txt = `${dish.name} ${dish.cat} ${dish.sub}`.toLowerCase();
    // Drinks, desserts and uncategorised extras never borrow an unrelated food plate.
    if (kind === 'drinks' || kind === 'dessert' || kind === 'other') return 'kitchen-fire';
    if (/triple/.test(txt)) return 'triple-schezwan';
    if (/sushi|california|philadelphia|tempura.*roll|teriyaki.*roll|spicy fish|smoked salmon|maki/.test(txt) || kind === 'sushi') return 'sushi-platter';
    if (/ramen|tantanmen|paitan|shoyu|miso.*noodle|korean ramen/.test(txt) || kind === 'ramen' || kind === 'soup') return 'tantanmen-ramen';
    if (/\bbao\b|dynamite|hoisin|mushroom melt|tofu crunch/.test(txt) || kind === 'bao') return 'bbq-bao';
    if (/noodle|hakka|chow\s?mein|burnt garlic rice|singapore rice|pot rice|hk rice|shanghai rice|sherpa|chopper rice|korean rice|thai fried rice|fried rice/.test(txt)) return 'burnt-garlic-noodles';
    if (/sizzler|steak|mixed grill|triple fusion|prawns garlic|chicken pepper|paneer tikka fusion/.test(txt) || kind === 'sizzler') return 'paneer-sizzler';
    if (kind === 'rice' || kind === 'noodles') return 'burnt-garlic-noodles';
    if (/paneer|mushroom|gobi|baby corn|veg crispy|manchurian.*veg|tofu|asparagus|exotic veg/.test(txt) || dish.diet === 'veg') return 'paneer-chilli';
    if (/chicken|prawn|fish|lollipop|seekh|kung pao|dragon|chilli|crispy|65\b/.test(txt) || kind === 'wok') return 'dragon-chicken';
    if (kind === 'mains' || kind === 'combo') return dish.diet === 'veg' ? 'paneer-sizzler' : 'dragon-chicken';
    return 'kitchen-fire';
  }

  function buildEditorialIndex(editorial) {
    const index = new Map();
    Object.entries((editorial && editorial.dishes) || {}).forEach(([key, value]) => {
      index.set(normName(key), { ...value, editorialKey: key });
      (value.aliases || []).forEach((alias) => index.set(normName(alias), { ...value, editorialKey: key }));
    });
    return index;
  }

  function genericDescription(dish) {
    const where = dish.sub ? `${dish.cat} · ${dish.sub}` : dish.cat;
    const diet = dish.diet === 'veg' ? 'Vegetarian' : 'Non-vegetarian';
    const portion = dish.halfAvailable ? ' Half and full portions available.' : '';
    const stock = dish.outOfStock ? ' Currently marked sold out in the POS.' : ' Cooked to order; spice and add-ons can be chosen on the live ordering page.';
    return `${where} · ${diet}.${portion}${stock}`;
  }

  function sanitizeMenu(rawMenu) {
    const dishes = [];
    const usedIds = new Set();
    let skipped = 0;
    if (!Array.isArray(rawMenu)) return { dishes, skipped: 0 };

    rawMenu.slice(0, MAX_ITEMS).forEach((row, rowIndex) => {
      if (!row || typeof row !== 'object') { skipped += 1; return; }
      const name = String(row.name || '').trim().replace(/\s+/g, ' ').slice(0, 120);
      const price = roundPrice(row.full !== undefined && row.full !== '' && Number(row.full) > 0 ? row.full : row.price);
      if (!name || !(price > 0)) { skipped += 1; return; }
      const cat = String(row.cat || 'Other').trim().replace(/\s+/g, ' ').slice(0, 60) || 'Other';
      const sub = String(row.sub || '').trim().replace(/\s+/g, ' ').slice(0, 60);
      const half = roundPrice(row.half);
      const diet = String(row.veg || 'veg').toLowerCase().includes('non') ? 'nonveg' : 'veg';
      const outOfStock = !!row.outOfStock;
      const qrHalf = row.qrHalf === undefined ? undefined : !!row.qrHalf;
      const posId = String(row.id || '').trim().slice(0, 120);
      const baseId = `d-${posId ? safeIdPart(posId) : `${slugify(name)}-${rowIndex + 1}`}` || `d-${rowIndex + 1}`;
      let id = baseId;
      let suffix = 2;
      while (usedIds.has(id)) { id = `${baseId}-${suffix}`; suffix += 1; }
      usedIds.add(id);
      const halfAvailable = canHalf({ cat, sub, name, half, qrHalf });
      dishes.push({
        id,
        posId,
        name,
        norm: normName(name),
        cat,
        sub,
        price,
        half: halfAvailable ? half : 0,
        rawHalf: half,
        halfAvailable,
        qrHalf,
        diet,
        outOfStock,
        unit: inferUnit(cat, name),
        posIndex: rowIndex
      });
    });
    return { dishes, skipped };
  }

  function balancedChunks(items, maxSize) {
    const n = items.length;
    if (n <= maxSize) return n ? [items] : [];
    const pages = Math.ceil(n / maxSize);
    const base = Math.floor(n / pages);
    const extra = n % pages;
    const chunks = [];
    let offset = 0;
    for (let i = 0; i < pages; i += 1) {
      const size = base + (i < extra ? 1 : 0);
      chunks.push(items.slice(offset, offset + size));
      offset += size;
    }
    return chunks;
  }

  function categoryTheme(kind, cat, themes = {}) {
    const custom = (themes && themes[kind]) || {};
    const defaults = {
      soup: { kicker: 'Hot bowls', subtitle: 'Comforting broths, served piping hot.', note: 'Choose from the veg and non-veg soups currently listed in our POS. Half portions appear wherever enabled on the ordering page.', imageKey: 'tantanmen-ramen' },
      wok: { kicker: 'Full flame', subtitle: 'Wok-tossed starters and small plates, cooked to order.', note: 'Start crisp, saucy or smoky — every dish below comes straight from the current POS starters list.', imageKey: 'dragon-chicken' },
      rice: { kicker: 'Wok hei · Rice', subtitle: 'Smoky wok rice and Mumbai-style favourites.', note: 'From classic fried rice to triples and house-style variations — exact names, portions and prices mirror the POS.', imageKey: 'triple-schezwan' },
      noodles: { kicker: 'Wok hei · Noodles', subtitle: 'Springy strands tossed over high heat.', note: 'Hakka, Schezwan, burnt garlic and more as listed in the POS, with half portions where enabled.', imageKey: 'burnt-garlic-noodles' },
      sushi: { kicker: 'Knife & rice', subtitle: 'Cooler counter craft beside the wok.', note: 'Rolls from the current POS selection — check the live ordering page for today’s availability.', imageKey: 'sushi-platter' },
      ramen: { kicker: 'Broth & slurp', subtitle: 'One-bowl comfort with noodles and broth.', note: 'Every ramen bowl currently offered in the POS, with live prices and sold-out updates.', imageKey: 'tantanmen-ramen' },
      bao: { kicker: 'Steam & fold', subtitle: 'Soft buns and folded bites for passing around.', note: 'Portion counts follow the POS category and item names; customisations happen at checkout.', imageKey: 'bbq-bao' },
      sizzler: { kicker: 'Hot platter', subtitle: 'Big plates built for centre-of-the-table moments.', note: 'The current sizzler and platter line-up from our POS, with vegetarian and non-vegetarian picks where listed.', imageKey: 'paneer-sizzler' },
      mains: { kicker: 'From the kitchen', subtitle: 'Mains and house favourites, cooked to order.', note: `Every dish currently listed under ${cat} in our POS, with live prices and availability.`, imageKey: 'dragon-chicken' },
      combo: { kicker: 'Put-together plates', subtitle: 'Combos and complete meals from the POS.', note: `Curated combinations listed under ${cat}; component details and final pricing appear at checkout.`, imageKey: 'triple-schezwan' },
      drinks: { kicker: 'Sip & refresh', subtitle: 'Cold sips and refreshments for the table.', note: `Current ${cat} options from our POS.`, imageKey: 'kitchen-fire' },
      dessert: { kicker: 'Finish sweet', subtitle: 'Something sweet to round off the table.', note: `Current ${cat} options from our POS, subject to daily availability.`, imageKey: 'kitchen-fire' },
      other: { kicker: 'On the POS menu', subtitle: `Everything currently listed under ${cat}.`, note: `Names, portions, veg / non-veg marks and prices come directly from our POS menu.`, imageKey: 'kitchen-fire' }
    };
    return { ...(defaults[kind] || defaults.other), ...custom };
  }

  function itemNote(dish) {
    const parts = [];
    if (dish.sub) parts.push(dish.sub);
    if (dish.halfAvailable) parts.push(`Half ${money(dish.half)}`);
    if (dish.outOfStock) parts.push('Sold out');
    if (!parts.length) parts.push(dish.diet === 'veg' ? 'Vegetarian' : 'Non-vegetarian');
    return parts.join(' · ');
  }

  function buildMenuView(rawMenu, editorial) {
    const ed = editorial || {};
    const edIndex = buildEditorialIndex(ed);
    const { dishes: clean, skipped } = sanitizeMenu(rawMenu);

    const catOrder = [];
    const catByName = new Map();
    const usedCatKeys = new Set(['welcome']);
    clean.forEach((dish) => {
      if (!catByName.has(dish.cat)) {
        let key = `c-${slugify(dish.cat)}`;
        let n = 2;
        while (usedCatKeys.has(key)) { key = `c-${slugify(dish.cat)}-${n}`; n += 1; }
        usedCatKeys.add(key);
        const entry = { id: key, label: dish.cat, kind: kindForCategory(dish.cat), dishes: [] };
        catByName.set(dish.cat, entry);
        catOrder.push(entry);
      }
      catByName.get(dish.cat).dishes.push(dish);
    });

    const allDishes = clean.map((dish) => {
      const cat = catByName.get(dish.cat);
      const note = edIndex.get(dish.norm) || null;
      const imageKey = (note && note.imageKey) || imageKeyForDish(dish, cat.kind);
      const hasEditorialSpice = note && Number.isInteger(note.spice) && note.spice >= 0;
      const desc = dish.outOfStock && note && note.desc
        ? `${note.desc} (Currently marked sold out in the POS.)`
        : (note && note.desc) || genericDescription(dish);
      return {
        ...dish,
        catKey: cat.id,
        catKind: cat.kind,
        imageKey,
        image: img(imageKey),
        thumb: thumb(imageKey),
        desc,
        longDesc: (note && note.longDesc) || desc,
        tags: (note && note.tags) || [dish.sub || dish.cat, dish.diet === 'veg' ? 'Vegetarian' : 'Non-vegetarian', ...(dish.halfAvailable ? ['Half & full'] : [])],
        spice: hasEditorialSpice ? note.spice : null,
        chapter: (note && note.chapter) || (dish.sub ? `${dish.cat} · ${dish.sub}` : `${dish.cat} · POS menu`),
        titleLines: (note && note.titleLines) || splitTitle(dish.name),
        hasEditorialNote: !!note,
        bookNote: itemNote(dish)
      };
    });

    const dishMap = Object.create(null);
    const byNorm = new Map();
    allDishes.forEach((dish) => {
      dishMap[dish.id] = dish;
      if (!byNorm.has(dish.norm)) byNorm.set(dish.norm, dish);
    });

    const findByNames = (names, pool = allDishes) => {
      for (const name of names || []) {
        const norm = normName(name);
        const hit = pool.find((d) => d.norm === norm || d.norm.startsWith(`${norm} `) || norm.startsWith(`${d.norm} `));
        if (hit) return hit;
      }
      return null;
    };

    const categories = catOrder.map((cat) => {
      const theme = categoryTheme(cat.kind, cat.label, ed.categoryThemes);
      const subs = [];
      cat.dishes.forEach((d) => { if (d.sub && !subs.includes(d.sub)) subs.push(d.sub); });
      const grouped = [];
      const subGroups = new Map();
      cat.dishes.forEach((d) => {
        const key = d.sub || '';
        if (!subGroups.has(key)) { subGroups.set(key, []); grouped.push(subGroups.get(key)); }
        subGroups.get(key).push(d);
      });
      const ordered = grouped.flat().map((d) => dishMap[d.id]);
      const vegCount = ordered.filter((d) => d.diet === 'veg').length;
      const nonvegCount = ordered.length - vegCount;
      const soldOutCount = ordered.filter((d) => d.outOfStock).length;
      const editorialDish = ordered.find((d) => d.hasEditorialNote && !d.outOfStock) || ordered.find((d) => !d.outOfStock) || ordered[0];
      const imageKey = editorialDish && PLATE_SET.has(editorialDish.imageKey) ? editorialDish.imageKey : theme.imageKey;
      const dietBits = [];
      if (vegCount) dietBits.push(`${vegCount} veg`);
      if (nonvegCount) dietBits.push(`${nonvegCount} non-veg`);
      if (soldOutCount) dietBits.push(`${soldOutCount} sold out`);
      return {
        id: cat.id,
        label: cat.label,
        kind: cat.kind,
        kicker: theme.kicker,
        subtitle: `${theme.subtitle}${dietBits.length ? ` (${dietBits.join(' · ')})` : ''}`,
        note: theme.note,
        image: img(imageKey || 'kitchen-fire'),
        imageKey: imageKey || 'kitchen-fire',
        count: ordered.length,
        vegCount,
        nonvegCount,
        soldOutCount,
        subs,
        dishes: ordered,
        topDish: editorialDish || null,
        firstSpread: 0,
        spreadCount: 0
      };
    });

    /* Menu book spreads: paginated guide + balanced <=6-item category spreads. */
    const spreads = [];
    balancedChunks(categories, INDEX_PAGE_SIZE).forEach((chunk, guideIdx, guideChunks) => {
      spreads.push({
        id: guideChunks.length > 1 ? `welcome-${guideIdx + 1}` : 'welcome',
        isWelcome: true,
        tabId: 'welcome',
        short: guideChunks.length > 1 ? `Welcome ${guideIdx + 1}/${guideChunks.length}` : 'Welcome',
        kicker: 'The Indus Wok menu',
        title: 'Menu guide',
        guidePart: guideIdx + 1,
        guideParts: guideChunks.length,
        guideOffset: guideIdx * INDEX_PAGE_SIZE,
        guideCategories: chunk.map((c) => c.id),
        note: `Explore ${allDishes.length} dishes across ${categories.length} POS ${categories.length === 1 ? 'category' : 'categories'}. Names, prices, portion options and sold-out flags follow the restaurant menu.`,
        image: './assets/img/kitchen-fire.webp',
        items: []
      });
    });
    if (!spreads.length) {
      spreads.push({ id: 'welcome', isWelcome: true, tabId: 'welcome', short: 'Welcome', kicker: 'The Indus Wok menu', title: 'Menu guide', guidePart: 1, guideParts: 1, guideOffset: 0, guideCategories: [], note: 'Our live menu is being updated. Open the ordering page or call us for today’s dishes.', image: './assets/img/kitchen-fire.webp', items: [] });
    }

    categories.forEach((cat) => {
      const chunks = balancedChunks(cat.dishes, PAGE_SIZE);
      cat.firstSpread = spreads.length;
      cat.spreadCount = chunks.length;
      chunks.forEach((chunk, idx) => {
        const part = idx + 1;
        const parts = chunks.length;
        const subNames = [...new Set(chunk.map((d) => d.sub).filter(Boolean))];
        spreads.push({
          id: `${cat.id}-p${part}`,
          isWelcome: false,
          tabId: cat.id,
          catId: cat.id,
          kind: cat.kind,
          short: parts > 1 ? `${cat.label} ${part}/${parts}` : cat.label,
          kicker: parts > 1 ? `${cat.kicker} · ${part} / ${parts}` : `${cat.kicker} · ${plural(cat.count, 'dish')}`,
          title: cat.label,
          subtitle: parts > 1
            ? (subNames.length
              ? (part > 1 ? `${subNames.join(' · ')} · continued` : `${subNames.join(' · ')} · ${plural(cat.count, 'dish')} in this category`)
              : (part > 1 ? `${cat.subtitle} · continued` : cat.subtitle))
            : cat.subtitle,
          note: cat.note,
          image: cat.image,
          part,
          parts,
          totalItems: cat.count,
          items: chunk.map((d) => ({ dishId: d.id, note: d.bookNote }))
        });
      });
    });

    const bookTabs = [
      { id: 'welcome', label: 'Welcome', spread: 0 },
      ...categories.map((c) => ({ id: c.id, label: c.label, count: c.count, spread: c.firstSpread }))
    ];

    /* Hero round: preferred POS dishes first, then one per remaining category. */
    const available = allDishes.filter((d) => !d.outOfStock);
    const pool = available.length ? available : allDishes;
    const signatures = [];
    const sigIds = new Set();
    const pushSig = (dish) => {
      if (!dish || sigIds.has(dish.id) || signatures.length >= Math.min(MAX_HERO, allDishes.length)) return;
      sigIds.add(dish.id);
      signatures.push(dish);
    };
    (ed.featuredNames || []).forEach((name) => {
      const norm = normName(name);
      const hit = pool.find((d) => d.norm === norm) || allDishes.find((d) => d.norm === norm && signatures.length < 3);
      if (hit && (!hit.outOfStock || pool.length < 4)) pushSig(hit);
    });
    const sceneKind = (kind) => kind === 'drinks' || kind === 'dessert' || kind === 'other';
    const heroCats = [...categories].sort((a, b) => Number(sceneKind(a.kind)) - Number(sceneKind(b.kind)));
    heroCats.forEach((cat) => {
      if (signatures.length >= Math.min(MAX_HERO, allDishes.length)) return;
      if (sceneKind(cat.kind) && pool.some((d) => !sigIds.has(d.id) && PLATE_SET.has(d.imageKey))) return;
      const pick = pool.find((d) => d.catKey === cat.id && d.hasEditorialNote && PLATE_SET.has(d.imageKey))
        || pool.find((d) => d.catKey === cat.id && PLATE_SET.has(d.imageKey))
        || pool.find((d) => d.catKey === cat.id);
      pushSig(pick);
    });
    [...pool].sort((a, b) => Number(!PLATE_SET.has(a.imageKey)) - Number(!PLATE_SET.has(b.imageKey)) || a.posIndex - b.posIndex).forEach(pushSig);
    if (!signatures.length) allDishes.slice(0, MAX_HERO).forEach(pushSig);

    /* Presets & default shortlist resolved against in-stock POS dishes. */
    const pickDish = (kinds, diet, exclude = new Set(), preferred = []) => {
      const matches = (d) => !exclude.has(d.id) && kinds.includes(d.catKind) && (!diet || d.diet === diet);
      const preferredHit = findByNames(preferred, available.filter(matches));
      if (preferredHit) return preferredHit;
      for (const kind of kinds) {
        const hit = available.find((d) => matches(d) && d.catKind === kind);
        if (hit) return hit;
      }
      return null;
    };
    const makeLines = (list) => {
      const used = new Set();
      const lines = [];
      list.filter(Boolean).forEach(({ dish, qty }) => {
        if (!dish || used.has(dish.id)) return;
        used.add(dish.id);
        lines.push({ id: dish.id, size: 'full', qty: Math.max(1, Math.min(20, qty || 1)) });
      });
      return lines;
    };
    const summarizeLines = (lines) => {
      const subtotal = lines.reduce((sum, l) => sum + (dishMap[l.id]?.price || 0) * l.qty, 0);
      const portions = lines.reduce((sum, l) => sum + l.qty, 0);
      return { subtotal, portions, detail: lines.length ? `${lines.length} ${lines.length === 1 ? 'dish' : 'dishes'} · ${money(subtotal)} + GST` : 'See live menu' };
    };
    const fillLines = (lines, minDistinct) => {
      const used = new Set(lines.map((l) => l.id));
      for (const cat of categories) {
        if (used.size >= minDistinct) break;
        const hit = available.find((d) => d.catKey === cat.id && !used.has(d.id));
        if (hit) { used.add(hit.id); lines.push({ id: hit.id, size: 'full', qty: 1 }); }
      }
      for (const d of available) {
        if (used.size >= minDistinct) break;
        if (!used.has(d.id)) { used.add(d.id); lines.push({ id: d.id, size: 'full', qty: 1 }); }
      }
      return lines;
    };

    const presetDefs = [];
    const wokLines = fillLines(makeLines([
      { dish: pickDish(['wok', 'mains'], 'nonveg', new Set(), ['Dragon Chicken', 'Chicken Chilli (Dry)', 'Chicken Lollipop Masala']), qty: 1 },
      { dish: pickDish(['wok', 'mains'], 'veg', new Set(), ['Paneer Chilli (Dry)', 'Veg Crispy', 'Mushroom Chilli']), qty: 1 },
      { dish: pickDish(['rice', 'noodles'], null, new Set(), ['Triple Schezwan Rice', 'Veg Triple Schezwan', 'Chicken Burnt Garlic Noodles']), qty: 1 }
    ]), Math.min(3, available.length));
    if (wokLines.length) presetDefs.push({ id: 'wok-night', label: 'Wok night for two', lines: wokLines, ...summarizeLines(wokLines) });

    const usedTour = new Set(wokLines.map((l) => l.id));
    const hasCoolHot = categories.some((c) => c.kind === 'sushi') && categories.some((c) => c.kind === 'ramen' || c.kind === 'soup');
    const tourLines = fillLines(makeLines([
      { dish: pickDish(['sushi'], null, usedTour, ['California Roll', 'Prawn Tempura']), qty: 1 },
      { dish: pickDish(['ramen', 'soup'], null, usedTour, ['Tantanmen', 'Chicken Manchow']), qty: 1 },
      { dish: pickDish(['bao', 'dessert', 'drinks'], null, usedTour, ['BBQ Chicken Bao']), qty: 1 }
    ]), Math.min(3, available.length));
    if (tourLines.length) {
      presetDefs.push({
        id: 'menu-tour',
        label: hasCoolHot ? 'Sushi & slurp' : 'Around the menu',
        lines: tourLines,
        ...summarizeLines(tourLines)
      });
    }

    const usedFamily = new Set();
    const famA = pickDish(['wok', 'mains'], 'nonveg', usedFamily, ['Dragon Chicken', 'Chicken Kung Pao']); if (famA) usedFamily.add(famA.id);
    const famB = pickDish(['wok', 'mains'], 'veg', usedFamily, ['Paneer Chilli (Dry)', 'Gobi Manchurian']); if (famB) usedFamily.add(famB.id);
    const famC = pickDish(['rice'], null, usedFamily, ['Triple Schezwan Rice', 'Chicken Burnt Garlic Rice', 'Veg Fried Rice']); if (famC) usedFamily.add(famC.id);
    const famD = pickDish(['noodles'], null, usedFamily, ['Chicken Burnt Garlic Noodles', 'Veg Hakka Noodles']); if (famD) usedFamily.add(famD.id);
    const famE = pickDish(['sizzler', 'mains', 'combo'], null, usedFamily, ['Paneer Tikka Fusion', 'Triple Fusion']); if (famE) usedFamily.add(famE.id);
    const familyLines = fillLines(makeLines([
      { dish: famA, qty: 1 }, { dish: famB, qty: 1 }, { dish: famC, qty: 2 }, { dish: famD, qty: 1 }, { dish: famE, qty: 1 }
    ]), Math.min(4, available.length));
    if (familyLines.length) presetDefs.push({ id: 'family-feast', label: 'Family table spread', lines: familyLines, ...summarizeLines(familyLines) });

    const defaultLines = makeLines([
      { dish: signatures[0], qty: 1 },
      { dish: pickDish(['rice', 'noodles'], null, new Set(signatures[0] ? [signatures[0].id] : [])) || signatures[1], qty: 1 },
      { dish: pickDish(['bao', 'sushi', 'ramen', 'soup'], null, new Set()) || signatures[2], qty: 1 }
    ]).slice(0, 3);
    if (defaultLines.length < Math.min(3, available.length)) {
      fillLines(defaultLines, Math.min(3, available.length));
    }

    /* Moods reel: real categories with real POS dish names and live top picks. */
    const moodKindOrder = ['wok', 'rice', 'noodles', 'sushi', 'ramen', 'soup', 'bao', 'sizzler', 'mains', 'combo', 'dessert', 'drinks', 'other'];
    const moodCopy = {
      wok: { kicker: 'Bring the heat', title: 'Chilli, garlic & full flame', imageKey: 'dragon-chicken', accent: '#d43a2d' },
      rice: { kicker: 'Pure comfort', title: 'Wok rice & triple cravings', imageKey: 'triple-schezwan', accent: '#e56a2e' },
      noodles: { kicker: 'Slurp & toss', title: 'Noodles off the flame', imageKey: 'burnt-garlic-noodles', accent: '#d87a32' },
      sushi: { kicker: 'Clean & precise', title: 'From the cooler counter', imageKey: 'sushi-platter', accent: '#c79a3a' },
      ramen: { kicker: 'One-bowl comfort', title: 'Stay for another slurp', imageKey: 'tantanmen-ramen', accent: '#b91327' },
      soup: { kicker: 'Start gently', title: 'Hot bowls, warm beginnings', imageKey: 'tantanmen-ramen', accent: '#b95a32' },
      bao: { kicker: 'Pass them around', title: 'Soft folds, bold centres', imageKey: 'bbq-bao', accent: '#9d3847' },
      sizzler: { kicker: 'Big-table energy', title: 'Arrive loud & sizzling', imageKey: 'paneer-sizzler', accent: '#d49a3a' },
      mains: { kicker: 'House favourites', title: 'Straight from the menu', imageKey: 'dragon-chicken', accent: '#b91327' },
      combo: { kicker: 'All-in-one', title: 'Combos that sort the table', imageKey: 'triple-schezwan', accent: '#c46b2b' },
      dessert: { kicker: 'One more bite', title: 'Save room for sweet', imageKey: 'kitchen-fire', accent: '#9a5a68' },
      drinks: { kicker: 'Cool it down', title: 'Sips for chilli nights', imageKey: 'kitchen-fire', accent: '#2f7d6d' },
      other: { kicker: 'On the menu', title: 'Worth a look tonight', imageKey: 'kitchen-fire', accent: '#7d5a44' }
    };
    const sortedCats = [...categories].sort((a, b) => moodKindOrder.indexOf(a.kind) - moodKindOrder.indexOf(b.kind));
    const moods = sortedCats.slice(0, 8).map((cat, index) => {
      const copy = (ed.moodThemes && ed.moodThemes[cat.kind]) || moodCopy[cat.kind] || moodCopy.other;
      const sampleNames = [...cat.dishes].sort((a, b) => Number(a.outOfStock) - Number(b.outOfStock)).slice(0, 3).map((d) => d.name);
      return {
        id: `mood-${cat.id}`,
        number: pad2(index + 1),
        kicker: cat.kind === 'other' ? 'On the POS menu' : copy.kicker,
        title: cat.kind === 'other' ? cat.label : copy.title,
        text: `${joinNames(sampleNames)}${cat.count > 3 ? ` — plus ${cat.count - 3} more in ${cat.label}.` : '.'}`,
        image: PLATE_SET.has(cat.imageKey) ? cat.image : img(copy.imageKey || 'kitchen-fire'),
        chapter: cat.firstSpread,
        catId: cat.id,
        category: cat.id,
        topDishId: cat.topDish && !cat.topDish.outOfStock ? cat.topDish.id : null,
        accent: copy.accent || '#b91327'
      };
    });

    /* Station strips: only link categories that exist in the POS, with kind-matched photos. */
    const kindImage = {
      wok: './assets/img/kitchen-fire.webp',
      mains: './assets/img/kitchen-fire.webp',
      sushi: './assets/img/sushi-craft.webp',
      rice: './assets/img/triple-schezwan.webp',
      noodles: './assets/img/burnt-garlic-noodles.webp',
      ramen: './assets/img/tantanmen-ramen.webp',
      soup: './assets/img/tantanmen-ramen.webp',
      bao: './assets/img/bbq-bao.webp',
      sizzler: './assets/img/paneer-sizzler.webp',
      combo: './assets/img/triple-schezwan.webp',
      dessert: './assets/img/kitchen-fire.webp',
      drinks: './assets/img/kitchen-fire.webp',
      other: './assets/img/kitchen-fire.webp'
    };
    const stripTemplates = [
      { kinds: ['wok', 'mains'], id: 'wok-pass', kicker: 'Full flame', title: 'Tossed over high heat' },
      { kinds: ['sushi', 'noodles', 'rice'], id: 'counter-craft', kicker: 'Knife, rice & wok hei', title: 'Every cut, grain and strand' },
      { kinds: ['ramen', 'soup'], id: 'broth-pot', kicker: 'Hot bowls', title: 'Built for slow sips' },
      { kinds: ['sizzler', 'bao', 'combo'], id: 'share-plates', kicker: 'Pass it around', title: 'Plates made for the middle' },
      { kinds: ['rice', 'noodles', 'dessert', 'drinks', 'other'], id: 'extras', kicker: 'Round out the table', title: 'One more thing to share' }
    ];
    const usedStripCats = new Set();
    const strips = [];
    stripTemplates.forEach((tpl) => {
      if (strips.length >= 5) return;
      let cat = null;
      for (const kind of tpl.kinds) {
        cat = categories.find((c) => !usedStripCats.has(c.id) && c.kind === kind) || null;
        if (cat) break;
      }
      if (!cat) return;
      usedStripCats.add(cat.id);
      const sample = [...cat.dishes].sort((a, b) => Number(a.outOfStock) - Number(b.outOfStock)).slice(0, 2).map((d) => d.name);
      strips.push({
        id: `${tpl.id}-${cat.id}`,
        label: cat.label,
        kicker: tpl.kicker,
        title: tpl.title,
        text: `${plural(cat.count, 'dish')} in ${cat.label} on our current POS menu${sample.length ? ` — including ${joinNames(sample)}` : ''}.`,
        image: kindImage[cat.kind] || './assets/img/kitchen-fire.webp',
        chapter: cat.firstSpread,
        catId: cat.id
      });
    });
    strips.push({
      id: 'doorstep',
      label: 'Pickup & delivery',
      kicker: 'At home',
      title: 'From our POS to your plans',
      text: 'Order pickup or delivery from the live menu, choose spice and add-ons, and follow your order status live.',
      image: './assets/img/triple-schezwan.webp',
      chapter: null
    });

    const stats = {
      total: allDishes.length,
      inStock: available.length,
      soldOut: allDishes.length - available.length,
      veg: allDishes.filter((d) => d.diet === 'veg').length,
      nonveg: allDishes.filter((d) => d.diet === 'nonveg').length,
      halfCount: allDishes.filter((d) => d.halfAvailable).length,
      categories: categories.length,
      spreads: spreads.length,
      skipped
    };

    const builderCategories = [
      { id: 'all', label: 'All dishes', kind: 'all', count: allDishes.length },
      ...categories.map((c) => ({ id: c.id, label: c.label, kind: c.kind, count: c.count }))
    ];

    return {
      allDishes,
      dishMap,
      byNorm,
      categories,
      builderCategories,
      signatures,
      spreads,
      chapters: spreads,
      bookTabs,
      presets: presetDefs,
      defaultShortlist: { lines: defaultLines },
      moods,
      strips,
      stats,
      findByNames,
      firstSpreadForKinds(kinds) {
        const cat = categories.find((c) => kinds.includes(c.kind));
        return cat ? { spread: cat.firstSpread, category: cat } : null;
      }
    };
  }

  return {
    PAGE_SIZE,
    INDEX_PAGE_SIZE,
    MAX_HERO,
    PLATE_KEYS,
    normName,
    slugify,
    canHalf,
    kindForCategory,
    splitTitle,
    balancedChunks,
    sanitizeMenu,
    buildMenuView,
    money,
    joinNames
  };
});
