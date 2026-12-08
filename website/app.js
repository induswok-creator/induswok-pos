/* Indus Wok — public website concept interactions (dependency-free). */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  const DATA = window.IW_SITE_DATA;
  if (!DATA) {
    document.documentElement.classList.remove('js');
    return;
  }

  const { restaurant, editorial = {} } = DATA;
  let model = DATA;
  let {
    signatures,
    allDishes,
    dishMap,
    byNorm,
    categories = [],
    builderCategories,
    chapters,
    bookTabs = [],
    presets,
    defaultShortlist,
    moods,
    strips,
    stats = DATA.stats || {}
  } = model;
  let menuMeta = { source: DATA.snapshot?.source || 'snapshot', syncedAt: null, menuVersion: null };
  let menuStatus = window.IW_POS_MENU?.status || { state: 'connecting', reason: 'boot' };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mobileBook = () => window.matchMedia('(max-width: 760px)').matches;
  const mod = (n, m) => ((n % m) + m) % m;
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const pad2 = (n) => String(n).padStart(2, '0');
  const money = (value) => `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;
  const esc = (value) => String(value ?? '').replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[char]));
  const icon = (name, className = 'icon') => `<svg class="${className}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const dietMark = (diet) => `<span class="diet-mark ${diet === 'veg' ? 'veg' : 'nonveg'}" role="img" aria-label="${diet === 'veg' ? 'Vegetarian' : 'Non-vegetarian'}"><i></i></span>`;
  const plural = (count, word) => {
    const w = String(word || '');
    const many = /(?:ch|sh|s|x|z)$/i.test(w) ? `${w}es` : (/[^aeiou]y$/i.test(w) ? `${w.slice(0, -1)}ies` : `${w}s`);
    return `${count} ${count === 1 ? w : many}`;
  };
  const normName = (value) => window.IW_MENU_MODEL ? window.IW_MENU_MODEL.normName(value) : String(value || '').toLowerCase().trim();
  const lineKey = (id, size = 'full') => `${id}::${size === 'half' ? 'half' : 'full'}`;
  const effectiveSize = (dish, size) => (size === 'half' && dish?.halfAvailable ? 'half' : 'full');
  const unitPrice = (dish, size = 'full') => (size === 'half' && dish?.halfAvailable ? dish.half : dish?.price || 0);
  const sizeSuffix = (size) => (size === 'half' ? ' (Half)' : '');
  const stockBadge = (dish) => (dish?.outOfStock ? '<span class="stock-badge is-out">Sold out</span>' : '');

  function matchDishRef(ref, nextDishes = allDishes, nextByNorm = byNorm) {
    if (!ref) return null;
    if (ref.posId) {
      const byPos = nextDishes.find((d) => d.posId && d.posId === ref.posId);
      if (byPos) return byPos;
    }
    const norm = ref.norm || normName(ref.name);
    return (nextByNorm && nextByNorm.get(norm)) || nextDishes.find((d) => (d.norm || normName(d.name)) === norm) || null;
  }

  /* Order URL & small global helpers ------------------------------------- */
  function resolvedOrderUrl() {
    try {
      const url = new URL(restaurant.orderUrl, window.location.href);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
    } catch (_) { /* keep safe fallback */ }
    return 'https://induswok-pos.induswok.workers.dev/customer-order.html';
  }

  function resolvedMapsUrl() {
    const fallback = 'https://www.google.com/maps/search/?api=1&query=Shivar%20Garden%2C%20Mira%20Road%20East%2C%20Mira%20Bhayandar%2C%20Maharashtra%20401107';
    try {
      const url = new URL(restaurant.mapsUrl || fallback, window.location.href);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
    } catch (_) { /* keep safe fallback */ }
    return fallback;
  }

  function wireOrderLinks(root = document) {
    const url = resolvedOrderUrl();
    $$('[data-order-link]', root).forEach((link) => {
      link.href = url;
      if (url.startsWith('http')) {
        link.target = '_blank';
        link.rel = 'noopener';
      }
    });
    const mapsUrl = resolvedMapsUrl();
    $$('[data-map-link]', root).forEach((link) => {
      link.href = mapsUrl;
      link.target = '_blank';
      link.rel = 'noopener';
    });
    const area = String(restaurant.area || 'Shivar Garden, Mira Road');
    $$('[data-restaurant-area]', root).forEach((el) => {
      if (el.textContent !== area) el.textContent = area;
    });
  }

  let toastTimer = 0;
  const toastEl = $('#toast');
  function toast(message) {
    if (!toastEl) return;
    window.clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 2700);
  }

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* Header, navigation & scroll reveals ---------------------------------- */
  const siteHeader = $('.site-header');
  let headerTicking = false;
  function updateHeader() {
    if (siteHeader) siteHeader.classList.toggle('is-scrolled', window.scrollY > 18);
    headerTicking = false;
  }
  window.addEventListener('scroll', () => {
    if (!headerTicking) {
      headerTicking = true;
      window.requestAnimationFrame(updateHeader);
    }
  }, { passive: true });
  updateHeader();

  const navToggle = $('#navToggle');
  const mobileMenu = $('#mobileMenu');
  function setMobileMenu(open) {
    if (!navToggle || !mobileMenu) return;
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    mobileMenu.hidden = !open;
  }
  navToggle?.addEventListener('click', () => setMobileMenu(navToggle.getAttribute('aria-expanded') !== 'true'));
  mobileMenu?.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMobileMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navToggle?.getAttribute('aria-expanded') === 'true') {
      setMobileMenu(false);
      navToggle.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (navToggle?.getAttribute('aria-expanded') === 'true' && siteHeader && !siteHeader.contains(event.target)) {
      setMobileMenu(false);
    }
  });

  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in-view'));
  }

  if ('IntersectionObserver' in window) {
    const navLinks = $$('.desktop-nav a');
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => link.classList.toggle('is-active', link.getAttribute('href') === `#${entry.target.id}`));
      });
    }, { rootMargin: '-32% 0px -58% 0px', threshold: 0 });
    ['signatures', 'kitchen', 'table-builder', 'menu', 'visit'].forEach((id) => {
      const section = document.getElementById(id);
      if (section) sectionObserver.observe(section);
    });
  }

  /* Shortlist state (v2: POS dish + full/half portion) -------------------- */
  const STORAGE_KEY = 'iw_website_shortlist_v2';
  const LEGACY_STORAGE_KEY = 'iw_website_shortlist_v1';
  let shortlist = new Map(); // key: `${dishId}::${full|half}` → { id, size, qty }
  let activePresetId = null;
  let shortlistTouched = false;

  function putLine(line) {
    const dish = dishMap[line?.id];
    const amount = Math.floor(Number(line?.qty));
    if (!dish || dish.outOfStock || !(amount > 0) || shortlist.size >= 30 && !shortlist.has(lineKey(dish.id, effectiveSize(dish, line.size)))) return;
    const size = effectiveSize(dish, line.size);
    shortlist.set(lineKey(dish.id, size), { id: dish.id, size, qty: clamp(amount, 1, 20) });
  }

  function seedDefaultShortlist() {
    shortlist.clear();
    (defaultShortlist?.lines || []).forEach(putLine);
  }

  function migrateLegacyShortlist(parsed) {
    const aliases = editorial.legacyShortlistAliases || {};
    const bySlug = new Map(allDishes.map((d) => [window.IW_MENU_MODEL?.slugify(d.name) || d.norm.replace(/\s+/g, '-'), d]));
    let found = 0;
    Object.entries(parsed).slice(0, 30).forEach(([legacyId, qty]) => {
      const targetName = aliases[legacyId];
      const dish = (targetName && byNorm.get(normName(targetName))) || bySlug.get(legacyId) || null;
      if (dish) { putLine({ id: dish.id, size: 'full', qty }); found += 1; }
    });
    return found;
  }

  function loadShortlist() {
    let savedV2 = null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) savedV2 = JSON.parse(raw);
    } catch (_) { /* storage can be disabled */ }
    if (savedV2 && savedV2.v === 2 && Array.isArray(savedV2.lines)) {
      shortlistTouched = !!savedV2.touched;
      savedV2.lines.slice(0, 30).forEach(putLine);
      if (!shortlistTouched && !shortlist.size) seedDefaultShortlist();
      return;
    }
    try {
      const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      const legacy = legacyRaw ? JSON.parse(legacyRaw) : null;
      if (legacy && typeof legacy === 'object' && !Array.isArray(legacy)) {
        shortlistTouched = true;
        if (migrateLegacyShortlist(legacy) || Object.keys(legacy).length === 0) return;
      }
    } catch (_) { /* ignore invalid legacy data */ }
    shortlistTouched = false;
    seedDefaultShortlist();
  }

  function saveShortlist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        v: 2,
        touched: shortlistTouched,
        lines: Array.from(shortlist.values())
      }));
    } catch (_) { /* non-critical */ }
  }

  function shortlistEntries() {
    const entries = [];
    shortlist.forEach((line, key) => {
      const dish = dishMap[line.id];
      if (!dish || !(line.qty > 0)) return;
      const price = unitPrice(dish, line.size);
      entries.push({ ...line, key, dish, unitPrice: price, lineTotal: price * line.qty });
    });
    return entries;
  }

  function shortlistTotals() {
    let count = 0;
    let subtotal = 0;
    const entries = shortlistEntries();
    entries.forEach((entry) => {
      count += entry.qty;
      subtotal += entry.lineTotal;
    });
    const gst = Math.round(subtotal * (Number(restaurant.gstRate) || 0.05));
    return { count, distinct: entries.length, subtotal, gst, total: subtotal + gst };
  }

  function shortlistText() {
    const totals = shortlistTotals();
    if (!totals.count) return '';
    const lines = shortlistEntries().map((entry) => (
      `${entry.qty}× ${entry.dish.name}${sizeSuffix(entry.size)}${entry.dish.unit ? ` (${entry.dish.unit})` : ''} — ${money(entry.lineTotal)}`
    ));
    lines.push(`Subtotal: ${money(totals.subtotal)}`, `Est. GST (5%): ${money(totals.gst)}`, `Est. total: ${money(totals.total)}`);
    return lines.join('\n');
  }

  function reconcileShortlist(previousMap) {
    if (!shortlistTouched) {
      seedDefaultShortlist();
      return { dropped: 0, downgraded: 0, remapped: 0 };
    }
    const next = new Map();
    let dropped = 0;
    let downgraded = 0;
    let remapped = 0;
    shortlist.forEach((line) => {
      const oldDish = previousMap[line.id] || dishMap[line.id];
      const hit = matchDishRef(oldDish);
      if (!hit || hit.outOfStock) { dropped += 1; return; }
      const size = effectiveSize(hit, line.size);
      const key = lineKey(hit.id, size);
      const prev = next.get(key);
      if (size !== line.size) downgraded += 1;
      if (hit.id !== line.id || size !== line.size) remapped += 1;
      next.set(key, { id: hit.id, size, qty: clamp((prev?.qty || 0) + line.qty, 1, 20) });
    });
    shortlist = next;
    return { dropped, downgraded, remapped };
  }

  loadShortlist();

  /* Dish dialog ----------------------------------------------------------- */
  const dishDialog = $('#dishDialog');
  let dialogDishId = signatures[0]?.id || allDishes[0]?.id || null;

  function openDish(id) {
    const dish = dishMap[id];
    if (!dish || !dishDialog) return;
    dialogDishId = id;
    const image = $('#dialogImage');
    image.src = dish.image;
    image.alt = dish.hasEditorialNote ? dish.name : `Representative Indus Wok dish shown for ${dish.name}`;
    $('#dialogKicker').textContent = dish.chapter || `${dish.cat} · Indus Wok`;
    const diet = $('#dialogDiet');
    diet.className = `diet-mark ${dish.diet === 'veg' ? 'veg' : 'nonveg'}`;
    diet.setAttribute('role', 'img');
    diet.setAttribute('aria-label', dish.diet === 'veg' ? 'Vegetarian' : 'Non-vegetarian');
    $('#dialogTitle').textContent = dish.name;
    $('#dialogDesc').textContent = dish.longDesc || dish.desc;
    const tags = [...(dish.tags || [])];
    if (!tags.length) tags.push(dish.sub || dish.cat, dish.diet === 'veg' ? 'Vegetarian' : 'Non-vegetarian');
    if (Number.isInteger(dish.spice) && dish.spice > 0) tags.push(`Heat ${dish.spice}/3`);
    else if (dish.spice === 0) tags.push('Mellow heat');
    else if (!dish.hasEditorialNote) tags.push('Spice to taste');
    if (dish.halfAvailable && !tags.some((t) => /half/i.test(t))) tags.push(`Half ${money(dish.half)}`);
    $('#dialogTags').innerHTML = `${stockBadge(dish)}${tags.map((tag) => `<span>${esc(tag)}</span>`).join('')}`;
    const priceBits = [`<strong class="dialog-price-full">${money(dish.price)}</strong>`];
    if (dish.halfAvailable) priceBits.push(`<small>Full · Half ${money(dish.half)}</small>`);
    else if (dish.unit) priceBits.push(`<small>${esc(dish.unit)}</small>`);
    else priceBits.push('<small>Full portion</small>');
    $('#dialogPrice').innerHTML = priceBits.join(' ');
    const addBtn = $('#dialogAdd');
    if (addBtn) {
      addBtn.disabled = !!dish.outOfStock;
      addBtn.innerHTML = dish.outOfStock ? 'Currently sold out' : `${icon('plus')} Add full to my table`;
    }
    const note = $('#dialogNote');
    if (note) {
      note.textContent = dish.outOfStock
        ? 'Marked sold out in the POS right now. Check the live ordering page for stock updates.'
        : `POS menu: ${dish.cat}${dish.sub ? ` · ${dish.sub}` : ''}. Spice level, add-ons, live availability and final total are confirmed on the ordering page.`;
    }
    if (typeof dishDialog.showModal === 'function') {
      if (!dishDialog.open) dishDialog.showModal();
      document.body.style.overflow = 'hidden';
    }
  }

  function closeDish() {
    if (dishDialog?.open) dishDialog.close();
    document.body.style.overflow = '';
  }

  $('#dialogClose')?.addEventListener('click', closeDish);
  dishDialog?.addEventListener('click', (event) => {
    if (event.target === dishDialog) closeDish();
  });
  dishDialog?.addEventListener('close', () => { document.body.style.overflow = ''; });
  $('#dialogAdd')?.addEventListener('click', () => {
    addDish(dialogDishId, 1, { notify: true });
    closeDish();
  });

  /* Rotating hero table --------------------------------------------------- */
  let heroCount = signatures.length;
  let HERO_STEP = heroCount > 0 ? 360 / heroCount : 360;
  const ACTIVE_ANGLE = 220;
  const tableViewport = $('#tableViewport');
  const tableRotor = $('#tableRotor');
  const heroCopy = $('.hero-copy');
  const heroDots = $('#heroDots');
  const autoplayBtn = $('#heroAutoplay');
  let heroIndex = 0;
  let heroStepPosition = 0;
  let heroRotation = ACTIVE_ANGLE;
  let heroAnimFrame = 0;
  let autoEnabled = !reduceMotion;
  let autoTimer = 0;
  let heroInView = true;
  let heroHoverPaused = false;
  let heroFocusPaused = false;
  let suppressPlateClickUntil = 0;
  let plateButtons = [];

  function applyHeroRotation(degrees) {
    heroRotation = degrees;
    tableRotor?.style.setProperty('--table-rot', `${degrees.toFixed(3)}deg`);
    plateButtons.forEach((button, index) => {
      button.style.setProperty('--counter', `${(-(index * HERO_STEP + degrees)).toFixed(3)}deg`);
    });
  }

  function spiceLabel(dish) {
    if (dish?.outOfStock) return '<span class="spice-out">Sold out</span>';
    const level = dish?.spice;
    if (Number.isInteger(level) && level > 0) {
      return `<span class="spice-pips" aria-label="Spice level ${level} out of 3">Heat ${'●'.repeat(level)}${'○'.repeat(Math.max(0, 3 - level))}</span>`;
    }
    if (level === 0) return '<span>Mellow heat</span>';
    return '<span>Spice to taste</span>';
  }

  function renderHeroText(index, animate = true) {
    const dish = signatures[index];
    if (!dish) return;
    $('#heroIndex').textContent = `${pad2(index + 1)} / ${pad2(heroCount)}`;
    $('#heroChapter').textContent = dish.chapter || dish.cat;
    const title = $('#heroTitle');
    const lines = (dish.titleLines && dish.titleLines.length ? dish.titleLines : [dish.name]).slice(0, 3);
    title.classList.toggle('long-title', dish.name.length > 18 || lines.some((line) => line.length > 12));
    title.classList.toggle('xlong-title', lines.length > 2 || lines.some((line) => line.length > 15));
    if (lines.length > 1) {
      title.innerHTML = `${esc(lines[0])}<br><span class="title-accent">${lines.slice(1).map(esc).join('<br>')}</span>`;
    } else {
      title.textContent = dish.name;
    }
    const diet = $('#heroDiet');
    diet.className = `diet-mark ${dish.diet === 'veg' ? 'veg' : 'nonveg'}`;
    diet.setAttribute('role', 'img');
    diet.setAttribute('aria-label', dish.diet === 'veg' ? 'Vegetarian' : 'Non-vegetarian');
    $('#heroDesc').textContent = dish.desc;
    const tags = [...(dish.tags || [])];
    if (dish.halfAvailable && !tags.some((tag) => /half/i.test(tag))) tags.push(`Half ${money(dish.half)}`);
    $('#heroTags').innerHTML = `${tags.map((tag) => `<span>${esc(tag)}</span>`).join('')}${spiceLabel(dish)}`;
    const subNote = dish.unit || (dish.halfAvailable ? `Half ${money(dish.half)}` : 'Full');
    $('#heroPrice').innerHTML = `${money(dish.price)}<small>${esc(subNote)}</small>`;
    const priceLabel = $('#heroPriceLabel');
    if (priceLabel) priceLabel.textContent = dish.outOfStock ? 'Sold out in POS' : 'POS full price';
    const addBtn = $('#heroAdd');
    if (addBtn) {
      addBtn.disabled = !!dish.outOfStock;
      addBtn.setAttribute('aria-label', dish.outOfStock ? `${dish.name} is sold out` : `Shortlist ${dish.name}, full portion ${money(dish.price)}`);
      addBtn.title = dish.outOfStock ? 'Currently marked sold out in the POS' : `Add ${dish.name} to your table shortlist`;
    }
    $('#heroPlateCaption').textContent = `${pad2(index + 1)} · ${dish.name}`;

    plateButtons.forEach((button, i) => {
      const selected = i === index;
      const item = signatures[i];
      button.classList.toggle('is-active', selected);
      button.classList.toggle('is-soldout', !!item?.outOfStock);
      button.setAttribute('aria-pressed', String(selected));
      if (item) {
        button.setAttribute('aria-label', `${item.name}, ${money(item.price)}${item.outOfStock ? ' (sold out)' : ''}. ${selected ? 'Selected; activate again to view details.' : 'Select this menu highlight.'}`);
      }
    });
    $$('.hero-dot', heroDots).forEach((dot, i) => {
      dot.setAttribute('aria-selected', String(i === index));
      dot.tabIndex = i === index ? 0 : -1;
    });

    if (animate && !reduceMotion) {
      [title, $('#heroDesc')].forEach((el) => {
        el?.animate(
          [{ opacity: 0.35, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 260, easing: 'cubic-bezier(.2,.75,.25,1)' }
        );
      });
    }
  }

  function buildHeroTable(options = {}) {
    if (!tableRotor || !heroDots) return;
    window.cancelAnimationFrame(heroAnimFrame);
    const previousDish = options.previousDish || null;
    heroCount = signatures.length;
    HERO_STEP = heroCount > 0 ? 360 / heroCount : 360;
    const matched = previousDish ? matchDishRef(previousDish, signatures, new Map(signatures.map((d) => [d.norm, d]))) : null;
    const nextIndex = matched ? Math.max(0, signatures.indexOf(matched)) : clamp(heroIndex, 0, Math.max(0, heroCount - 1));
    heroIndex = nextIndex;
    heroStepPosition = nextIndex;

    tableRotor.innerHTML = signatures.map((dish, index) => `
      <div class="plate-node" style="--angle:${index * HERO_STEP}deg">
        <button type="button" class="plate-button${index === nextIndex ? ' is-active' : ''}${dish.outOfStock ? ' is-soldout' : ''}" data-plate-index="${index}"
          aria-label="${esc(dish.name)}, ${money(dish.price)}${dish.outOfStock ? ' (sold out)' : ''}. ${index === nextIndex ? 'Selected; activate again to view details.' : 'Select this menu highlight.'}"
          aria-pressed="${index === nextIndex}">
          <img src="${dish.image}" alt="" width="720" height="720" draggable="false" decoding="async"
            ${index < 3 ? 'loading="eager"' : 'loading="lazy"'} ${index === 0 ? 'fetchpriority="high"' : ''}>
        </button>
      </div>
    `).join('');

    heroDots.innerHTML = signatures.map((dish, index) => `
      <button type="button" role="tab" class="hero-dot" data-hero-dot="${index}"
        aria-label="${pad2(index + 1)}: ${esc(dish.name)}" aria-selected="${index === nextIndex}" tabindex="${index === nextIndex ? 0 : -1}"></button>
    `).join('');
    plateButtons = $$('.plate-button', tableRotor);
    applyHeroRotation(ACTIVE_ANGLE - nextIndex * HERO_STEP);
    if (heroCount) renderHeroText(nextIndex, false);
    const single = heroCount < 2;
    ['#heroPrev', '#heroNext', '#heroView'].forEach((sel) => { const el = $(sel); if (el && sel === '#heroView') el.disabled = !heroCount; else if (el) el.disabled = single; });
    if (autoplayBtn) autoplayBtn.disabled = single;
    if (single) { window.clearInterval(autoTimer); }
    else restartAutoplay();
  }

  function animateHeroToStep(stepPosition) {
    if (!heroCount) return;
    window.cancelAnimationFrame(heroAnimFrame);
    heroStepPosition = stepPosition;
    const targetIndex = mod(stepPosition, heroCount);
    const indexChanged = targetIndex !== heroIndex;
    heroIndex = targetIndex;
    if (indexChanged) renderHeroText(heroIndex);

    const from = heroRotation;
    const to = ACTIVE_ANGLE - stepPosition * HERO_STEP;
    if (reduceMotion || Math.abs(to - from) < 0.05) {
      applyHeroRotation(to);
      return;
    }
    const start = performance.now();
    const duration = 520;
    function frame(now) {
      const t = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      applyHeroRotation(from + (to - from) * eased);
      if (t < 1) heroAnimFrame = window.requestAnimationFrame(frame);
    }
    heroAnimFrame = window.requestAnimationFrame(frame);
  }

  function moveHero(delta, userInitiated = true) {
    if (heroCount < 2) return;
    animateHeroToStep(heroStepPosition + delta);
    if (userInitiated) restartAutoplay();
  }

  function selectHeroIndex(index, userInitiated = true, openIfCurrent = false) {
    if (!heroCount) return;
    if (heroCount < 2) { if (openIfCurrent && signatures[0]) openDish(signatures[0].id); return; }
    let delta = mod(index - heroIndex, heroCount);
    if (delta > heroCount / 2) delta -= heroCount;
    if (delta === 0 && userInitiated && openIfCurrent) {
      openDish(signatures[index].id);
      return;
    }
    animateHeroToStep(heroStepPosition + delta);
    if (userInitiated) restartAutoplay();
  }

  function canAutoplay() {
    return autoEnabled && heroCount > 1 && heroInView && !heroHoverPaused && !heroFocusPaused && !document.hidden && !dishDialog?.open;
  }

  function restartAutoplay() {
    window.clearInterval(autoTimer);
    if (!autoEnabled) return;
    autoTimer = window.setInterval(() => {
      if (canAutoplay()) moveHero(1, false);
    }, 6200);
  }

  function updateAutoplayButton() {
    if (!autoplayBtn) return;
    autoplayBtn.setAttribute('aria-pressed', String(autoEnabled));
    autoplayBtn.title = autoEnabled ? 'Automatic dish rotation is on — pause' : 'Automatic dish rotation is paused — resume';
    autoplayBtn.innerHTML = `${icon(autoEnabled ? 'pause' : 'play')}<span>${autoEnabled ? 'Auto' : 'Paused'}</span>`;
  }

  function pointerAngle(event, rect) {
    return Math.atan2(event.clientY - (rect.top + rect.height / 2), event.clientX - (rect.left + rect.width / 2)) * 180 / Math.PI;
  }

  function initHeroInteractions() {
    if (!tableViewport) return;

    tableRotor.addEventListener('click', (event) => {
      const button = event.target.closest('[data-plate-index]');
      if (!button || performance.now() < suppressPlateClickUntil) return;
      selectHeroIndex(Number(button.dataset.plateIndex), true, true);
    });

    heroDots.addEventListener('click', (event) => {
      const dot = event.target.closest('[data-hero-dot]');
      if (dot) selectHeroIndex(Number(dot.dataset.heroDot), true);
    });
    heroDots.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const next = mod(heroIndex + (event.key === 'ArrowRight' ? 1 : -1), heroCount);
      selectHeroIndex(next, true);
      $(`[data-hero-dot="${next}"]`, heroDots)?.focus();
    });

    $('#heroPrev')?.addEventListener('click', () => moveHero(-1));
    $('#heroNext')?.addEventListener('click', () => moveHero(1));
    $('#heroView')?.addEventListener('click', () => { if (signatures[heroIndex]) openDish(signatures[heroIndex].id); });
    $('#heroAdd')?.addEventListener('click', () => { if (signatures[heroIndex]) addDish(signatures[heroIndex].id, 1, { notify: true, size: 'full' }); });

    tableViewport.addEventListener('keydown', (event) => {
      if (event.target !== tableViewport) return;
      if (event.key === 'ArrowRight') { event.preventDefault(); moveHero(1); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); moveHero(-1); }
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openDish(signatures[heroIndex].id); }
      if (event.key === 'Home') { event.preventDefault(); selectHeroIndex(0); }
    });

    let drag = null;
    tableViewport.addEventListener('pointerdown', (event) => {
      if (event.button !== undefined && event.button !== 0) return;
      window.cancelAnimationFrame(heroAnimFrame);
      const rect = tableViewport.getBoundingClientRect();
      drag = {
        id: event.pointerId,
        rect,
        startAngle: pointerAngle(event, rect),
        baseRotation: heroRotation,
        startStep: Math.round((ACTIVE_ANGLE - heroRotation) / HERO_STEP),
        startX: event.clientX,
        startY: event.clientY,
        moved: false
      };
      tableViewport.classList.add('is-dragging');
    });

    tableViewport.addEventListener('pointermove', (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 7) return;
      drag.moved = true;
      try { tableViewport.setPointerCapture?.(event.pointerId); } catch (_) { /* pointer may have ended */ }
      const current = pointerAngle(event, drag.rect);
      const delta = mod(current - drag.startAngle + 180, 360) - 180;
      applyHeroRotation(drag.baseRotation + delta);
    });

    function endDrag(event) {
      if (!drag || drag.id !== event.pointerId) return;
      const wasMoved = drag.moved;
      const baseStep = drag.startStep;
      drag = null;
      tableViewport.classList.remove('is-dragging');
      try { tableViewport.releasePointerCapture?.(event.pointerId); } catch (_) { /* already released */ }
      if (wasMoved) {
        suppressPlateClickUntil = performance.now() + 180;
        const rawStep = (ACTIVE_ANGLE - heroRotation) / HERO_STEP;
        const nearest = Math.round(rawStep);
        animateHeroToStep(Number.isFinite(nearest) ? nearest : baseStep);
        restartAutoplay();
      } else {
        animateHeroToStep(baseStep);
      }
    }
    tableViewport.addEventListener('pointerup', endDrag);
    tableViewport.addEventListener('pointercancel', endDrag);

    tableViewport.addEventListener('pointerenter', () => { if (finePointer) heroHoverPaused = true; });
    tableViewport.addEventListener('pointerleave', () => { heroHoverPaused = false; });
    heroCopy?.addEventListener('focusin', () => { heroFocusPaused = true; });
    heroCopy?.addEventListener('focusout', (event) => {
      if (!heroCopy.contains(event.relatedTarget)) heroFocusPaused = false;
    });
    tableViewport.addEventListener('focusin', () => { heroFocusPaused = true; });
    tableViewport.addEventListener('focusout', (event) => {
      if (!tableViewport.contains(event.relatedTarget)) heroFocusPaused = false;
    });

    autoplayBtn?.addEventListener('click', () => {
      autoEnabled = !autoEnabled;
      updateAutoplayButton();
      restartAutoplay();
    });
    document.addEventListener('visibilitychange', restartAutoplay);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        heroInView = entries[0]?.isIntersecting ?? true;
      }, { threshold: 0.05 }).observe($('#signatures'));
    }
    updateAutoplayButton();
    restartAutoplay();
  }

  buildHeroTable();
  initHeroInteractions();

  /* Kitchen pillars → resolve against real POS categories ----------------- */
  function syncPillars() {
    $$('[data-pillar-kinds]').forEach((button) => {
      const kinds = String(button.dataset.pillarKinds || '').split(',').map((s) => s.trim()).filter(Boolean);
      let hit = null;
      for (const kind of kinds) {
        hit = categories.find((c) => c.kind === kind) || null;
        if (hit) break;
      }
      if (!hit) {
        const idx = clamp(Number(button.dataset.pillarIndex || 0), 0, Math.max(0, categories.length - 1));
        hit = categories[idx] || categories[0] || null;
      }
      if (!hit) { button.hidden = true; return; }
      button.hidden = false;
      button.dataset.jumpChapter = String(hit.firstSpread);
      const preferred = kinds[0] === hit.kind && button.dataset.defaultLabel;
      const label = preferred ? button.dataset.defaultLabel : `Explore ${hit.label}`;
      button.innerHTML = `${esc(label)} ${icon('arrow-right')}`;
    });
  }
  $$('[data-pillar-kinds]').forEach((button, index) => { button.dataset.pillarIndex = String(index); });
  syncPillars();

  /* Fire / knife comparison ---------------------------------------------- */
  const compareFrame = $('#compareFrame');
  const compareRange = $('#compareRange');
  compareRange?.addEventListener('input', () => {
    const value = Number(compareRange.value);
    compareFrame?.style.setProperty('--split', `${value}%`);
    const left = $('.compare-label-left', compareFrame);
    const right = $('.compare-label-right', compareFrame);
    if (left) left.style.opacity = value < 24 ? '.2' : '1';
    if (right) right.style.opacity = value > 76 ? '.2' : '1';
  });

  /* Set your table builder (full POS catalogue) --------------------------- */
  let builderCategory = 'all';
  let builderDiet = 'all';
  let builderQuery = '';
  const builderSizes = new Map(); // dishId → 'full' | 'half'
  let miniAnimateIds = new Set(shortlist.keys());
  const builderList = $('#builderList');
  const builderCats = $('#builderCats');
  const presetList = $('#presetList');
  const builderSearch = $('#builderSearch');

  function selectedSize(dish) {
    return effectiveSize(dish, builderSizes.get(dish?.id) || 'full');
  }

  function renderBuilderControls() {
    if (builderCategory !== 'all' && !builderCategories.some((c) => c.id === builderCategory)) builderCategory = 'all';
    if (builderCats) {
      builderCats.innerHTML = builderCategories.map((cat) => `
        <button type="button" role="tab" class="filter-chip" data-builder-cat="${esc(cat.id)}"
          aria-selected="${cat.id === builderCategory}">${esc(cat.label)} <span class="chip-count">(${cat.count})</span></button>
      `).join('');
    }
    if (presetList) {
      presetList.innerHTML = presets.map((preset) => `
        <button type="button" class="preset-btn${preset.id === activePresetId ? ' is-active' : ''}" data-preset="${esc(preset.id)}" aria-pressed="${preset.id === activePresetId}">
          <strong>${esc(preset.label)}</strong><small>${esc(preset.detail)}</small>
        </button>
      `).join('');
    }
  }

  function visibleBuilderDishes() {
    const q = builderQuery.trim().toLowerCase();
    return allDishes
      .filter((dish) => (
        (builderCategory === 'all' || dish.catKey === builderCategory) &&
        (builderDiet === 'all' || dish.diet === builderDiet) &&
        (!q || `${dish.name} ${dish.cat} ${dish.sub}`.toLowerCase().includes(q))
      ))
      .sort((a, b) => Number(a.outOfStock) - Number(b.outOfStock) || a.posIndex - b.posIndex);
  }

  function sizeToggleMarkup(dish) {
    if (!dish.halfAvailable) return '';
    const active = selectedSize(dish);
    return `
      <div class="size-toggle" role="group" aria-label="Portion size for ${esc(dish.name)}">
        <button type="button" data-builder-size="${esc(dish.id)}" data-size="full" aria-pressed="${active === 'full'}">Full ${money(dish.price)}</button>
        <button type="button" data-builder-size="${esc(dish.id)}" data-size="half" aria-pressed="${active === 'half'}">Half ${money(dish.half)}</button>
      </div>
    `;
  }

  function stepperMarkup(dish) {
    if (dish.outOfStock) return '<span class="soldout-pill">Sold out</span>';
    const size = selectedSize(dish);
    const key = lineKey(dish.id, size);
    const qty = shortlist.get(key)?.qty || 0;
    const portion = size === 'half' ? ' (Half)' : '';
    if (!qty) {
      return `<button type="button" class="add-circle" data-builder-inc="${esc(dish.id)}" data-size="${size}" aria-label="Add ${esc(dish.name)}${portion} to your table">${icon('plus')}</button>`;
    }
    return `
      <div class="inline-stepper" aria-label="${esc(dish.name)}${portion} quantity">
        <button type="button" data-builder-dec="${esc(dish.id)}" data-size="${size}" aria-label="Remove one ${esc(dish.name)}${portion}">${icon('minus')}</button>
        <span aria-live="polite">${qty}</span>
        <button type="button" data-builder-inc="${esc(dish.id)}" data-size="${size}" aria-label="Add one more ${esc(dish.name)}${portion}" ${qty >= 20 ? 'disabled' : ''}>${icon('plus')}</button>
      </div>
    `;
  }

  function renderBuilderList() {
    if (!builderList) return;
    const scrollTop = builderList.scrollTop;
    const dishes = visibleBuilderDishes();
    const countEl = $('#builderResultCount');
    if (countEl) {
      const filtered = builderCategory !== 'all' || builderDiet !== 'all' || !!builderQuery.trim();
      countEl.textContent = filtered ? `${plural(dishes.length, 'match')}` : `${plural(allDishes.length, 'dish')}`;
    }
    if (!dishes.length) {
      builderList.innerHTML = '<p class="picker-empty">No POS dishes match this search/filter. Try “All dishes” or clear the search.</p>';
      return;
    }
    builderList.innerHTML = dishes.map((dish) => {
      const size = selectedSize(dish);
      const price = unitPrice(dish, size);
      const portionNote = dish.outOfStock ? 'Unavailable' : (dish.halfAvailable ? `${size === 'half' ? 'Half' : 'Full'} portion` : (dish.unit || 'Full portion'));
      const metaLine = `${dish.cat}${dish.sub ? ` · ${dish.sub}` : ''}`;
      return `
        <article class="picker-item${dish.outOfStock ? ' is-soldout' : ''}">
          <button type="button" class="picker-thumb" data-view-dish="${esc(dish.id)}" aria-label="View ${esc(dish.name)}">
            <img src="${dish.thumb}" alt="" width="240" height="240" loading="lazy" decoding="async">
          </button>
          <div class="picker-info">
            <div class="picker-name-row">${dietMark(dish.diet)}<h3>${esc(dish.name)}</h3>${stockBadge(dish)}</div>
            <p>${esc(dish.hasEditorialNote ? dish.desc : metaLine)}</p>
            ${sizeToggleMarkup(dish)}
          </div>
          <div class="picker-price">${money(price)}<small>${esc(portionNote)}</small></div>
          ${stepperMarkup(dish)}
        </article>
      `;
    }).join('');
    builderList.scrollTop = scrollTop;
  }

  function renderMiniTable() {
    const container = $('#builderTablePlates');
    const empty = $('#miniTableEmpty');
    if (!container) return;
    const entries = shortlistEntries();
    const visible = entries.slice(0, 8);
    const count = visible.length;
    const radius = count <= 2 ? 28 : 30.5;
    container.innerHTML = visible.map((entry, index) => {
      const { dish, qty, key, size } = entry;
      const angle = (-90 + index * (360 / count)) * Math.PI / 180;
      const x = 50 + Math.cos(angle) * radius;
      const y = 50 + Math.sin(angle) * radius;
      return `
        <button type="button" class="mini-plate${miniAnimateIds.has(key) ? ' is-new' : ''}" data-mini-remove="${esc(key)}"
          style="--x:${x.toFixed(2)}%;--y:${y.toFixed(2)}%;--slot:${index}"
          aria-label="×${qty} — remove one ${esc(dish.name)}${sizeSuffix(size)} from your table" title="Remove one ${esc(dish.name)}${sizeSuffix(size)}">
          <img src="${dish.thumb}" alt="" width="240" height="240">
          <span aria-hidden="true">×${qty}</span>
        </button>
      `;
    }).join('');
    miniAnimateIds.clear();
    if (empty) empty.hidden = entries.length > 0;
    const totals = shortlistTotals();
    const centre = $('#builderTableCount');
    if (centre) centre.textContent = pad2(Math.min(99, totals.count));
  }

  function renderTicket() {
    const totals = shortlistTotals();
    const countEl = $('#ticketCount');
    if (countEl) countEl.textContent = `${plural(totals.count, 'item')} · ${plural(totals.distinct, 'dish')}`;
    const lines = $('#ticketLines');
    const empty = $('#ticketEmpty');
    if (lines) {
      lines.innerHTML = shortlistEntries().map((entry) => {
        const { dish, qty, key, size, unitPrice: each, lineTotal } = entry;
        const eachNote = `${money(each)} each${size === 'half' ? ' · Half' : ''}${dish.unit ? ` · ${esc(dish.unit)}` : ''}`;
        return `
          <div class="ticket-line">
            <div class="ticket-line-name"><strong>${qty} × ${esc(dish.name)}${size === 'half' ? ' (Half)' : ''}</strong><small>${eachNote}</small></div>
            <span class="ticket-line-price">${money(lineTotal)}</span>
            <button type="button" class="ticket-remove" data-ticket-dec="${esc(key)}" aria-label="Remove one ${esc(dish.name)}${sizeSuffix(size)}">${icon('minus')}</button>
          </div>
        `;
      }).join('');
    }
    if (empty) empty.hidden = totals.count > 0;
    $('#ticketSubtotal').textContent = money(totals.subtotal);
    $('#ticketGst').textContent = money(totals.gst);
    $('#ticketTotal').textContent = money(totals.total);
    const clear = $('#clearTable');
    const copy = $('#copyShortlist');
    if (clear) clear.disabled = totals.count === 0;
    if (copy) copy.disabled = totals.count === 0;

    $('#dockCount').textContent = totals.count ? plural(totals.count, 'item') : 'Shortlist empty';
    $('#dockTotal').textContent = money(totals.total);
    updateBookingSummary();
  }

  function syncBuilder() {
    saveShortlist();
    renderBuilderControls();
    renderBuilderList();
    renderMiniTable();
    renderTicket();
  }

  function addDish(id, amount = 1, options = {}) {
    const dish = dishMap[id];
    if (!dish) return;
    if (dish.outOfStock && amount > 0) {
      if (options.notify) toast(`${dish.name} is currently marked sold out in the POS`);
      return;
    }
    shortlistTouched = true;
    const size = effectiveSize(dish, options.size || selectedSize(dish));
    const key = lineKey(id, size);
    const existing = shortlist.get(key);
    const next = clamp((existing?.qty || 0) + amount, 0, 20);
    if (next <= 0) shortlist.delete(key);
    else {
      if (!existing && amount > 0 && shortlist.size >= 30) {
        toast('Shortlist holds up to 30 lines — remove one to add another');
        return;
      }
      shortlist.set(key, { id, size, qty: next });
      if (!existing && amount > 0) miniAnimateIds.add(key);
    }
    activePresetId = null;
    syncBuilder();
    if (options.notify) toast(`${dish.name}${sizeSuffix(size)} ${amount > 0 ? 'added to' : 'updated on'} your table · ${money(shortlistTotals().total)} est.`);
  }

  function changeLine(key, delta) {
    const line = shortlist.get(key);
    if (line) addDish(line.id, delta, { size: line.size });
  }

  function loadPreset(id, shouldScroll = false) {
    const preset = presets.find((item) => item.id === id);
    if (!preset) return;
    shortlist = new Map();
    shortlistTouched = true;
    (preset.lines || []).forEach(putLine);
    miniAnimateIds = new Set(shortlist.keys());
    activePresetId = preset.id;
    syncBuilder();
    toast(`${preset.label} loaded (${preset.detail}) — make it yours`);
    if (shouldScroll) $('#table-builder')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  builderCats?.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-builder-cat]');
    if (!chip) return;
    builderCategory = chip.dataset.builderCat;
    if (builderList) builderList.scrollTop = 0;
    renderBuilderControls();
    renderBuilderList();
  });

  builderSearch?.addEventListener('input', () => {
    builderQuery = builderSearch.value || '';
    if (builderList) builderList.scrollTop = 0;
    renderBuilderList();
  });

  $('#dietFilter')?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-diet-filter]');
    if (!button) return;
    builderDiet = button.dataset.dietFilter;
    $$('[data-diet-filter]').forEach((item) => {
      const on = item === button;
      item.classList.toggle('is-on', on);
      item.setAttribute('aria-pressed', String(on));
    });
    if (builderList) builderList.scrollTop = 0;
    renderBuilderList();
  });

  presetList?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-preset]');
    if (button) loadPreset(button.dataset.preset);
  });

  builderList?.addEventListener('click', (event) => {
    const sizeBtn = event.target.closest('[data-builder-size]');
    if (sizeBtn) {
      const dish = dishMap[sizeBtn.dataset.builderSize];
      if (dish) {
        builderSizes.set(dish.id, effectiveSize(dish, sizeBtn.dataset.size));
        renderBuilderList();
      }
      return;
    }
    const inc = event.target.closest('[data-builder-inc]');
    const dec = event.target.closest('[data-builder-dec]');
    if (inc) addDish(inc.dataset.builderInc, 1, { size: inc.dataset.size });
    if (dec) addDish(dec.dataset.builderDec, -1, { size: dec.dataset.size });
  });

  $('#builderTablePlates')?.addEventListener('click', (event) => {
    const plate = event.target.closest('[data-mini-remove]');
    if (plate) changeLine(plate.dataset.miniRemove, -1);
  });

  $('#ticketLines')?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-ticket-dec]');
    if (button) changeLine(button.dataset.ticketDec, -1);
  });

  $('#clearTable')?.addEventListener('click', () => {
    shortlist.clear();
    shortlistTouched = true;
    activePresetId = null;
    syncBuilder();
    toast('Your table shortlist is clear');
  });

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    area.remove();
  }

  $('#copyShortlist')?.addEventListener('click', async () => {
    const text = shortlistText();
    if (!text) return;
    try {
      await copyText(`Indus Wok — table shortlist\n${text}\n\nFinal availability, add-ons & total confirmed on the live ordering page.`);
      toast('Shortlist copied to your clipboard');
    } catch (_) {
      toast('Could not copy automatically — your list is still visible on the ticket');
    }
  });

  function scrollToBookingWithShortlist() {
    updateBookingSummary();
    $('#visit')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    const ticket = $('.booking-ticket');
    if (ticket && !reduceMotion) {
      ticket.animate(
        [{ boxShadow: '0 0 0 0 rgba(185,19,39,0)' }, { boxShadow: '0 0 0 4px rgba(185,19,39,.22)' }, { boxShadow: '0 0 0 0 rgba(185,19,39,0)' }],
        { duration: 1100, delay: 350 }
      );
    }
    if (shortlistTotals().count) toast('Shortlist attached to your WhatsApp table request');
    else toast('Add a table request — no food shortlist attached yet');
  }

  $('#ticketBook')?.addEventListener('click', scrollToBookingWithShortlist);
  $('#dockSummary')?.addEventListener('click', () => {
    $('#table-builder')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  });

  /* Interactive menu book ------------------------------------------------- */
  const bookStage = $('#book');
  const bookSpread = $('.book-spread', bookStage);
  const bookLeft = $('#bookLeft');
  const bookRight = $('#bookRight');
  const flipLayer = $('#flipLayer');
  const chapterTabs = $('#chapterTabs');
  let currentChapter = 0;
  let bookFlipping = false;
  let queuedChapter = null;
  let flipFallbackTimer = 0;

  function styledChapterTitle(title) {
    const words = title.split(' ');
    if (words.length < 2) return esc(title);
    const last = words.pop();
    return `${esc(words.join(' '))} <em>${esc(last)}</em>`;
  }

  function categoryById(id) {
    return categories.find((c) => c.id === id) || null;
  }

  function categoryNumber(id) {
    const idx = categories.findIndex((c) => c.id === id);
    return idx >= 0 ? idx + 1 : 0;
  }

  function leftPageHTML(index) {
    const chapter = chapters[index];
    if (!chapter) return '';
    if (chapter.isWelcome) {
      const guideLine = chapter.guideParts > 1
        ? `Menu guide ${chapter.guidePart} / ${chapter.guideParts} · ${plural(stats.total || allDishes.length, 'dish')}`
        : (restaurant.bookArea || restaurant.area || 'Shivar Garden · Mira Road');
      return `
        <div class="page-photo"><img src="${chapter.image}" alt="Wok tossed over open flame" loading="lazy"><span>Desi fire · Pan-Asian soul</span></div>
        <p class="page-kicker">Welcome to Indus Wok</p>
        <h3 class="page-chapter-title">Fire first.<br><em>Everything follows.</em></h3>
        <p class="page-note">${esc(chapter.note)}</p>
        <div class="page-signature-line">${esc(guideLine)}</div>
      `;
    }
    const foot = chapter.parts > 1
      ? `${chapter.title} · part ${chapter.part} of ${chapter.parts} · ${plural(chapter.totalItems, 'dish')}`
      : `${plural(chapter.totalItems, 'dish')} · tap + to shortlist`;
    return `
      <div class="page-photo"><img src="${chapter.image}" alt="" loading="lazy"><span>${esc(chapter.kicker)}</span></div>
      <p class="page-kicker">${esc(chapter.kicker)}</p>
      <h3 class="page-chapter-title${chapter.title.length > 18 ? ' is-long' : ''}">${styledChapterTitle(chapter.title)}</h3>
      <p class="page-note">${esc(chapter.note)}</p>
      <div class="page-signature-line">${esc(foot)}</div>
    `;
  }

  function rightPageHTML(index) {
    const chapter = chapters[index];
    if (!chapter) return '';
    if (chapter.isWelcome) {
      const guideCats = (chapter.guideCategories || []).map(categoryById).filter(Boolean);
      const catCount = categories.length;
      return `
        <div class="right-page-head">
          <div><p class="page-kicker">Your POS menu guide</p><h3>${catCount} ${catCount === 1 ? 'category' : 'categories'} to explore</h3><p>${chapter.guideParts > 1 ? `Guide ${chapter.guidePart} of ${chapter.guideParts} · choose a category or turn with the arrows.` : 'Choose a category below or turn with the arrows.'}</p></div>
          <span class="chapter-stamp">IW</span>
        </div>
        <div class="book-index">
          ${guideCats.map((cat, i) => `
            <button type="button" data-book-jump="${cat.firstSpread}">
              <span>${pad2((chapter.guideOffset || 0) + i + 1)}</span><strong>${esc(cat.label)}</strong><small>${plural(cat.count, 'dish')}${cat.spreadCount > 1 ? ` · ${cat.spreadCount} parts` : ''} →</small>
            </button>
          `).join('')}
        </div>
        <div class="welcome-order-box">
          <strong>Dine-in · Pickup · Delivery</strong>
          <span>${stats.inStock ?? allDishes.length} available${stats.soldOut ? ` · ${stats.soldOut} sold out` : ''} · customisations &amp; order tracking on the live ordering page.</span>
        </div>
      `;
    }
    const catNum = categoryNumber(chapter.catId);
    const multi = chapter.parts > 1;
    return `
      <div class="right-page-head">
        <div><p class="page-kicker">${esc(chapter.kicker)}</p><h3 class="${chapter.title.length > 20 ? 'is-long' : ''}">${esc(chapter.title)}</h3><p>${esc(chapter.subtitle)}</p></div>
        <span class="chapter-stamp${multi ? ' is-part' : ''}">${multi ? `${chapter.part}/${chapter.parts}` : pad2(catNum || index)}</span>
      </div>
      <div class="book-menu-list">
        ${chapter.items.map((entry) => {
          const dish = dishMap[entry.dishId];
          if (!dish) return '';
          return `
            <div class="book-menu-item${dish.outOfStock ? ' is-soldout' : ''}">
              <div class="book-item-copy">
                <div class="book-item-title">${dietMark(dish.diet)}<button type="button" class="book-item-view" data-view-dish="${esc(dish.id)}">${esc(dish.name)}</button></div>
                <small>${esc(entry.note || dish.bookNote || '')}</small>
              </div>
              <span class="book-item-price">${money(dish.price)}${dish.halfAvailable ? `<small>Half ${money(dish.half)}</small>` : ''}</span>
              ${dish.outOfStock
                ? `<button type="button" class="book-item-add" disabled aria-label="${esc(dish.name)} is sold out">${icon('close')}</button>`
                : `<button type="button" class="book-item-add" data-book-add="${esc(dish.id)}" data-size="full" aria-label="Add ${esc(dish.name)} to your table">${icon('plus')}</button>`}
            </div>
          `;
        }).join('')}
      </div>
      <div class="book-legend">
        <span>${dietMark('veg')} Veg</span><span>${dietMark('nonveg')} Non-veg</span><span>${multi ? `Part ${chapter.part} of ${chapter.parts} · turn for more` : 'POS prices · taxes & add-ons at checkout'}</span>
      </div>
    `;
  }

  function pageShellHTML(side, index) {
    return `<div class="book-page book-page-${side}" data-folio="${pad2(index * 2 + (side === 'left' ? 1 : 2))}">${side === 'left' ? leftPageHTML(index) : rightPageHTML(index)}</div>`;
  }

  function setBookPage(side, index) {
    const target = side === 'left' ? bookLeft : bookRight;
    if (!target) return;
    target.dataset.folio = pad2(index * 2 + (side === 'left' ? 1 : 2));
    target.innerHTML = side === 'left' ? leftPageHTML(index) : rightPageHTML(index);
  }

  function renderBookTabs() {
    if (!chapterTabs) return;
    const tabs = bookTabs.length ? bookTabs : chapters.map((c, i) => ({ id: c.tabId || c.id, label: c.short, spread: i }));
    chapterTabs.innerHTML = tabs.map((tab) => `
      <button type="button" role="tab" class="chapter-tab" data-chapter-tab="${tab.spread}" data-tab-id="${esc(tab.id)}"
        aria-selected="false" tabindex="-1">${esc(tab.label)}${typeof tab.count === 'number' ? ` <span class="tab-count">(${tab.count})</span>` : ''}</button>
    `).join('');
  }

  function updateBookChrome(scrollTab = true) {
    const chapter = chapters[currentChapter];
    if (!chapter) return;
    const activeTabId = chapter.tabId || chapter.id;
    $$('.chapter-tab', chapterTabs).forEach((tab) => {
      const selected = tab.dataset.tabId === activeTabId;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && scrollTab && chapterTabs && chapterTabs.scrollWidth > chapterTabs.clientWidth) {
        const targetLeft = tab.offsetLeft - (chapterTabs.clientWidth - tab.offsetWidth) / 2;
        chapterTabs.scrollTo({ left: Math.max(0, targetLeft), behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    });
    const last = Math.max(0, chapters.length - 1);
    const prev = $('#bookPrev');
    const next = $('#bookNext');
    if (prev) prev.disabled = currentChapter <= 0;
    if (next) next.disabled = currentChapter >= last;
    const progress = $('#bookProgress');
    if (progress) {
      const label = chapter.isWelcome ? chapter.short : `${chapter.title}${chapter.parts > 1 ? ` (${chapter.part}/${chapter.parts})` : ''}`;
      progress.textContent = last > 0 ? `${pad2(currentChapter)} / ${pad2(last)} · ${label}` : label;
    }
  }

  function refreshBook(previousSpread) {
    if (!bookStage) return;
    window.clearTimeout(flipFallbackTimer);
    bookFlipping = false;
    queuedChapter = null;
    if (flipLayer) flipLayer.innerHTML = '';
    let nextIndex = previousSpread ? chapters.findIndex((c) => c.id === previousSpread.id) : -1;
    if (nextIndex < 0 && previousSpread?.tabId) {
      const tab = bookTabs.find((t) => t.id === previousSpread.tabId);
      nextIndex = tab ? tab.spread : -1;
    }
    currentChapter = nextIndex >= 0 ? nextIndex : clamp(currentChapter, 0, Math.max(0, chapters.length - 1));
    renderBookTabs();
    setBookPage('left', currentChapter);
    setBookPage('right', currentChapter);
    updateBookChrome(false);
  }

  function finishFlip(target) {
    window.clearTimeout(flipFallbackTimer);
    setBookPage('left', target);
    setBookPage('right', target);
    if (flipLayer) flipLayer.innerHTML = '';
    bookFlipping = false;
    if (queuedChapter !== null && queuedChapter !== currentChapter) {
      const queued = queuedChapter;
      queuedChapter = null;
      goToChapter(queued);
    } else {
      queuedChapter = null;
    }
  }

  function goToChapter(target) {
    if (!chapters.length || Number.isNaN(Number(target))) return;
    const nextIndex = clamp(Number(target) || 0, 0, chapters.length - 1);
    if (nextIndex === currentChapter) return;
    if (bookFlipping) {
      queuedChapter = nextIndex;
      return;
    }
    const previous = currentChapter;
    const direction = nextIndex > previous ? 'next' : 'prev';
    currentChapter = nextIndex;
    updateBookChrome();

    if (mobileBook() || reduceMotion || !flipLayer) {
      setBookPage('left', nextIndex);
      setBookPage('right', nextIndex);
      bookSpread?.classList.remove('is-changing');
      void bookSpread?.offsetWidth;
      bookSpread?.classList.add('is-changing');
      window.setTimeout(() => bookSpread?.classList.remove('is-changing'), 300);
      return;
    }

    if (chapters.length < 2) {
      setBookPage('left', nextIndex);
      setBookPage('right', nextIndex);
      return;
    }

    bookFlipping = true;
    if (direction === 'next') {
      setBookPage('right', nextIndex);
      flipLayer.innerHTML = `
        <div class="flip-sheet next">
          <div class="flip-face flip-front">${pageShellHTML('right', previous)}</div>
          <div class="flip-face flip-back">${pageShellHTML('left', nextIndex)}</div>
        </div>
      `;
      window.setTimeout(() => { if (bookFlipping && currentChapter === nextIndex) setBookPage('left', nextIndex); }, 290);
    } else {
      setBookPage('left', nextIndex);
      flipLayer.innerHTML = `
        <div class="flip-sheet prev">
          <div class="flip-face flip-front">${pageShellHTML('left', previous)}</div>
          <div class="flip-face flip-back">${pageShellHTML('right', nextIndex)}</div>
        </div>
      `;
      window.setTimeout(() => { if (bookFlipping && currentChapter === nextIndex) setBookPage('right', nextIndex); }, 290);
    }
    const sheet = $('.flip-sheet', flipLayer);
    sheet?.addEventListener('animationend', () => finishFlip(nextIndex), { once: true });
    flipFallbackTimer = window.setTimeout(() => { if (bookFlipping) finishFlip(currentChapter); }, 720);
  }

  function jumpToChapter(index) {
    goToChapter(index);
    $('#menu')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  function initBook() {
    if (!bookStage || !chapterTabs) return;
    currentChapter = 0;
    refreshBook(null);

    chapterTabs.addEventListener('click', (event) => {
      const tab = event.target.closest('[data-chapter-tab]');
      if (tab) goToChapter(Number(tab.dataset.chapterTab));
    });
    chapterTabs.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const tabs = $$('.chapter-tab', chapterTabs);
      const activeIdx = Math.max(0, tabs.findIndex((t) => t.dataset.tabId === (chapters[currentChapter]?.tabId || chapters[currentChapter]?.id)));
      const nextTab = tabs[clamp(activeIdx + (event.key === 'ArrowRight' ? 1 : -1), 0, tabs.length - 1)];
      if (nextTab) {
        goToChapter(Number(nextTab.dataset.chapterTab));
        nextTab.focus();
      }
    });
    $('#bookPrev')?.addEventListener('click', () => goToChapter(currentChapter - 1));
    $('#bookNext')?.addEventListener('click', () => goToChapter(currentChapter + 1));
    bookStage.addEventListener('keydown', (event) => {
      if (event.target !== bookStage) return;
      if (event.key === 'ArrowRight') { event.preventDefault(); goToChapter(currentChapter + 1); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); goToChapter(currentChapter - 1); }
    });
    bookStage.addEventListener('click', (event) => {
      const jump = event.target.closest('[data-book-jump]');
      const add = event.target.closest('[data-book-add]');
      if (jump) goToChapter(Number(jump.dataset.bookJump));
      if (add) addDish(add.dataset.bookAdd, 1, { notify: true, size: add.dataset.size || 'full' });
    });

    if ('IntersectionObserver' in window) {
      const openObserver = new IntersectionObserver((entries, observer) => {
        if (entries[0]?.isIntersecting) {
          bookStage.classList.add('is-open');
          observer.disconnect();
        }
      }, { threshold: 0.2 });
      openObserver.observe(bookStage);
    } else {
      bookStage.classList.add('is-open');
    }
  }

  /* Cravings horizontal reel & reactive ribbon --------------------------- */
  const reelTrack = $('#reelTrack');
  let remeasureReel = () => {};

  function renderMoods() {
    const summary = $('#moodsSummary');
    if (summary) {
      summary.textContent = moods.length
        ? `Scroll sideways through ${moods.length} ${moods.length === 1 ? 'pick' : 'picks'} from our POS menu. Each card opens its category.`
        : 'Open the live ordering page to browse today’s POS menu.';
    }
    if (!reelTrack) return;
    reelTrack.innerHTML = moods.map((mood) => {
      const topDish = mood.topDishId ? dishMap[mood.topDishId] : null;
      return `
      <article class="mood-card">
        <div class="mood-media">
          <img src="${mood.image}" alt="" loading="lazy" decoding="async">
          <span class="mood-num">${esc(mood.number)}</span>
          <span class="mood-accent" style="background:${esc(mood.accent || '#b91327')}">${icon('spark')}</span>
        </div>
        <div class="mood-body">
          <span class="mood-kicker">${esc(mood.kicker)}</span>
          <h3>${esc(mood.title)}</h3>
          <p>${esc(mood.text)}</p>
          <div class="mood-actions">
            <button type="button" data-jump-chapter="${Number(mood.chapter) || 0}">Open category ${icon('arrow-right')}</button>
            ${topDish
              ? `<button type="button" class="mood-pair" data-add-dish="${esc(topDish.id)}" data-size="full" aria-label="Add top pick ${esc(topDish.name)} to your table">${icon('plus')} Top pick</button>`
              : '<button type="button" class="mood-pair" disabled>Sold out</button>'}
          </div>
        </div>
      </article>
    `;
    }).join('');
    window.requestAnimationFrame(() => remeasureReel());
  }

  function initReel() {
    if (!reelTrack) return;
    let scrollFrame = 0;
    let lastLeft = reelTrack.scrollLeft;
    let settleTimer = 0;

    function measureReel() {
      scrollFrame = 0;
      const max = Math.max(1, reelTrack.scrollWidth - reelTrack.clientWidth);
      const left = reelTrack.scrollLeft;
      const ratio = clamp(left / max, 0, 1);
      const cards = $$('.mood-card', reelTrack);
      const cardStep = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : cards[0]?.offsetWidth || 1;
      const totalMoods = Math.max(1, moods.length);
      const active = clamp(Math.round(left / Math.max(1, cardStep)), 0, totalMoods - 1);
      $('#reelCurrent').textContent = `${pad2(moods.length ? active + 1 : 0)} / ${pad2(moods.length)}`;
      const bar = $('#reelProgress');
      if (bar) bar.style.width = `${moods.length ? ((active + 1) / totalMoods) * 100 : 0}%`;
      const prev = $('#reelPrev');
      const next = $('#reelNext');
      if (prev) prev.disabled = left <= 4;
      if (next) next.disabled = left >= max - 4;

      if (!reduceMotion) {
        const velocity = left - lastLeft;
        const tilt = clamp(velocity * -0.12, -4, 4);
        cards.forEach((card) => card.style.setProperty('--tilt', `${tilt.toFixed(2)}deg`));
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => cards.forEach((card) => card.style.setProperty('--tilt', '0deg')), 100);
      }
      lastLeft = left;
    }

    function scrollByCard(direction) {
      const cards = $$('.mood-card', reelTrack);
      const step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : reelTrack.clientWidth * 0.8;
      reelTrack.scrollBy({ left: direction * step, behavior: reduceMotion ? 'auto' : 'smooth' });
    }

    $('#reelPrev')?.addEventListener('click', () => scrollByCard(-1));
    $('#reelNext')?.addEventListener('click', () => scrollByCard(1));
    reelTrack.addEventListener('scroll', () => {
      if (!scrollFrame) scrollFrame = window.requestAnimationFrame(measureReel);
    }, { passive: true });
    window.addEventListener('resize', measureReel, { passive: true });
    remeasureReel = measureReel;
    measureReel();
  }

  function initRibbon() {
    const ribbon = $('#jellyRibbon');
    const path = $('#ribbonPath');
    if (!ribbon || !path || reduceMotion) return;
    let visible = false;
    let frame = 0;
    let tick = 0;
    let pointerX = -999;
    let pointerLift = 0;
    let targetLift = 0;

    function draw(time) {
      frame = 0;
      if (!visible) return;
      tick += 1;
      pointerLift += (targetLift - pointerLift) * 0.12;
      if (tick % 2 === 0) {
        const points = [];
        for (let i = 0; i <= 9; i += 1) {
          const x = -80 + i * 200;
          const wave = Math.sin(time * 0.0012 + i * 0.85) * 7;
          const distance = (x - pointerX) / 170;
          const pull = Math.exp(-distance * distance) * pointerLift;
          points.push({ x, y: 68 + wave - pull });
        }
        let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
        for (let i = 1; i < points.length - 1; i += 1) {
          const midX = (points[i].x + points[i + 1].x) / 2;
          const midY = (points[i].y + points[i + 1].y) / 2;
          d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
        }
        const last = points[points.length - 1];
        d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
        path.setAttribute('d', d);
      }
      frame = window.requestAnimationFrame(draw);
    }

    ribbon.addEventListener('pointermove', (event) => {
      const rect = ribbon.getBoundingClientRect();
      pointerX = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 1440;
      targetLift = clamp(((event.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * -56, -24, 24);
    });
    ribbon.addEventListener('pointerleave', () => { targetLift = 0; pointerX = -999; });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0]?.isIntersecting ?? false;
        if (visible && !frame) frame = window.requestAnimationFrame(draw);
      }, { rootMargin: '120px' }).observe(ribbon);
    }
  }

  /* Expanding kitchen / pass strips -------------------------------------- */
  const stripsList = $('#stripsList');
  let activeStripId = null;
  function setActiveStrip(id) {
    if (!stripsList || !id) return;
    activeStripId = id;
    $$('.strip', stripsList).forEach((strip) => {
      const active = strip.dataset.strip === id;
      strip.classList.toggle('is-active', active);
      $('.strip-toggle', strip)?.setAttribute('aria-expanded', String(active));
      const detail = $('.strip-detail', strip);
      if (detail) detail.setAttribute('aria-hidden', String(!active));
    });
  }

  function renderStrips() {
    if (!stripsList) return;
    const keepId = activeStripId && strips.some((s) => s.id === activeStripId) ? activeStripId : strips[0]?.id;
    stripsList.innerHTML = strips.map((strip, index) => {
      const active = strip.id === keepId || (!keepId && index === 0);
      const domId = `strip-detail-${index}-${window.IW_MENU_MODEL?.slugify(strip.id) || index}`;
      return `
      <article class="strip${active ? ' is-active' : ''}" data-strip="${esc(strip.id)}">
        <img src="${strip.image}" alt="" loading="lazy" decoding="async">
        <button type="button" class="strip-toggle" aria-expanded="${active}" aria-controls="${domId}" aria-label="${pad2(index + 1)} ${esc(strip.label)} — show station details">
          <span class="strip-index" aria-hidden="true">${pad2(index + 1)}</span>
          <span class="strip-vertical">${esc(strip.label)}</span>
        </button>
        <div class="strip-detail" id="${domId}" aria-hidden="${!active}">
          <span>${esc(strip.kicker)}</span>
          <h3>${esc(strip.title)}</h3>
          <p>${esc(strip.text)}</p>
          ${strip.chapter !== null && strip.chapter !== undefined
            ? `<button type="button" class="text-btn strip-cta" data-jump-chapter="${Number(strip.chapter) || 0}">Explore ${esc(strip.label)} ${icon('arrow-right')}</button>`
            : `<a class="text-btn strip-cta" href="${esc(resolvedOrderUrl())}" data-order-link target="_blank" rel="noopener">Order &amp; track live ${icon('arrow-up-right')}</a>`}
        </div>
      </article>
    `;
    }).join('');
    if (keepId) activeStripId = keepId;
  }

  function initStrips() {
    if (!stripsList) return;
    renderStrips();

    stripsList.addEventListener('click', (event) => {
      const toggle = event.target.closest('.strip-toggle');
      if (toggle) setActiveStrip(toggle.closest('.strip')?.dataset.strip);
    });
    stripsList.addEventListener('focusin', (event) => {
      const strip = event.target.closest('.strip');
      if (strip && event.target.closest('.strip-toggle')) setActiveStrip(strip.dataset.strip);
    });
    if (finePointer) {
      stripsList.addEventListener('pointerover', (event) => {
        const strip = event.target.closest('.strip');
        if (strip) setActiveStrip(strip.dataset.strip);
      });
    }
  }

  /* WhatsApp table request ----------------------------------------------- */
  let bookingGuests = 2;
  const bookingForm = $('#bookingForm');
  const bkDate = $('#bkDate');
  const bkTime = $('#bkTime');
  const bkZone = $('#bkZone');

  function localISODate(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function prettyDate(value) {
    if (!value) return 'Choose a date';
    const date = new Date(`${value}T12:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }).format(date);
  }

  function updateBookingSummary() {
    const dateText = prettyDate(bkDate?.value);
    const timeText = bkTime?.value || 'Choose a time';
    const zoneText = bkZone?.value || 'No preference';
    if ($('#sumDate')) $('#sumDate').textContent = dateText;
    if ($('#sumTime')) $('#sumTime').textContent = timeText;
    if ($('#sumGuests')) $('#sumGuests').textContent = plural(bookingGuests, 'guest');
    if ($('#sumZone')) $('#sumZone').textContent = zoneText;
    const guestOutput = $('#bkGuests');
    if (guestOutput) guestOutput.textContent = plural(bookingGuests, 'guest');
    const minus = $('#guestMinus');
    const plus = $('#guestPlus');
    if (minus) minus.disabled = bookingGuests <= 1;
    if (plus) plus.disabled = bookingGuests >= 16;

    const summary = $('#sumShortlist');
    if (!summary) return;
    const totals = shortlistTotals();
    if (!totals.count) {
      summary.innerHTML = 'No food shortlist attached · <a href="#table-builder">Set your table</a>';
      return;
    }
    const names = shortlistEntries().slice(0, 3).map((entry) => `${entry.qty}× ${esc(entry.dish.name)}${entry.size === 'half' ? ' (Half)' : ''}`);
    const remaining = Math.max(0, totals.distinct - names.length);
    summary.textContent = `Shortlist attached: ${names.join(', ')}${remaining > 0 ? ` +${remaining} more` : ''} · ${money(totals.total)} est. (pre-order for reference)`;
  }

  function initBooking() {
    if (!bookingForm || !bkDate) return;
    const now = new Date();
    const today = localISODate(now);
    bkDate.min = today;
    const initial = new Date(now);
    if (now.getHours() >= 21) initial.setDate(initial.getDate() + 1);
    bkDate.value = localISODate(initial);

    $('#guestMinus')?.addEventListener('click', () => { bookingGuests = clamp(bookingGuests - 1, 1, 16); updateBookingSummary(); });
    $('#guestPlus')?.addEventListener('click', () => { bookingGuests = clamp(bookingGuests + 1, 1, 16); updateBookingSummary(); });
    bookingForm.addEventListener('input', updateBookingSummary);
    bookingForm.addEventListener('change', updateBookingSummary);

    bookingForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!bookingForm.reportValidity()) return;
      const name = $('#bkName').value.trim();
      const phone = $('#bkPhone').value.trim();
      const note = $('#bkNote').value.trim();
      if (!name || phone.replace(/\D/g, '').length < 8) {
        toast('Please add your name and a valid phone / WhatsApp number');
        return;
      }
      const lines = [
        'Hi Indus Wok! I would like to request a table.',
        '',
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Date: ${prettyDate(bkDate.value)} (${bkDate.value})`,
        `Time: ${bkTime.value}`,
        `Guests: ${bookingGuests}`,
        `Seating: ${bkZone.value}`
      ];
      if (note) lines.push(`Note: ${note}`);
      const list = shortlistText();
      if (list) lines.push('', 'Food shortlist for reference (not yet ordered):', list);
      lines.push('', 'Please confirm availability. Thank you!');

      const url = `https://wa.me/${restaurant.whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
      const status = $('#bookingStatus');
      if (status) {
        status.innerHTML = `Your request is ready in WhatsApp. If it did not open, <a href="${esc(url)}" target="_blank" rel="noopener">tap here to send it</a>. Your table is confirmed when the team replies.`;
        status.hidden = false;
      }
      window.open(url, '_blank', 'noopener,noreferrer');
    });

    updateBookingSummary();
  }

  /* Shared actions from dynamically rendered cards ----------------------- */
  document.addEventListener('click', (event) => {
    const view = event.target.closest('[data-view-dish]');
    if (view) {
      openDish(view.dataset.viewDish);
      return;
    }
    const add = event.target.closest('[data-add-dish]');
    if (add) {
      addDish(add.dataset.addDish, 1, { notify: true, size: add.dataset.size || 'full' });
      return;
    }
    const catJump = event.target.closest('[data-jump-cat]');
    if (catJump) {
      const cat = categoryById(catJump.dataset.jumpCat);
      if (cat) jumpToChapter(cat.firstSpread);
      return;
    }
    const chapterJump = event.target.closest('[data-jump-chapter]');
    if (chapterJump) {
      jumpToChapter(Number(chapterJump.dataset.jumpChapter));
    }
  });

  /* Live POS menu bridge & status chrome --------------------------------- */
  function formatSyncTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  }

  function syncMenuChrome() {
    const state = menuStatus.state || 'connecting';
    const pill = $('#menuSyncStatus');
    const text = $('#menuSyncText');
    const summary = $('#menuSummary');
    const priceNote = $('#bookPriceNote');
    const total = stats.total ?? allDishes.length;
    const catCount = stats.categories ?? categories.length;
    const catWord = catCount === 1 ? 'category' : 'categories';
    const stockBit = stats.soldOut ? ` · ${stats.soldOut} sold out` : '';

    if (pill) {
      pill.className = `menu-sync-pill is-${state}`;
      const time = formatSyncTime(menuStatus.syncedAt);
      const version = menuStatus.menuVersion != null ? ` · menu v${menuStatus.menuVersion}` : '';
      if (state === 'live') {
        pill.title = `Read-only from Indus Wok POS${time ? ` · synced ${time}` : ''}${version}${menuStatus.reason && !/^(updated|unchanged)$/.test(menuStatus.reason) ? ` · last refresh: ${menuStatus.reason}` : ''}`;
      } else {
        pill.title = `Bundled ${menuMeta.source === 'pos-base-seed' ? 'base POS placeholder' : 'POS export'} shown · live sync status: ${menuStatus.reason || state}. Open Order online for today's live menu.`;
      }
    }
    if (text) {
      let nextText;
      if (state === 'live') nextText = `Live POS menu · ${plural(total, 'dish')}${stockBit}`;
      else if (state === 'connecting') nextText = `Checking live POS menu · ${plural(total, 'dish')} loaded`;
      else if (state === 'offline') nextText = `Offline menu snapshot · ${plural(total, 'dish')}`;
      else if (state === 'disabled') nextText = `Menu snapshot · ${plural(total, 'dish')}`;
      else nextText = 'Menu snapshot · live POS unreachable';
      if (text.textContent !== nextText) text.textContent = nextText;
    }
    if (summary) {
      if (state === 'live') summary.textContent = `${plural(total, 'dish')} across ${catCount} POS ${catWord} — synced read-only from our live restaurant menu${stockBit}.`;
      else if (state === 'connecting') summary.textContent = `${plural(total, 'dish')} across ${catCount} ${catWord} · checking the live POS menu…`;
      else summary.textContent = `${plural(total, 'dish')} across ${catCount} ${catWord} (bundled snapshot) · open Order online for today’s live POS menu.`;
    }
    if (priceNote) {
      priceNote.textContent = state === 'live'
        ? 'Live POS prices · half/full & add-ons at checkout'
        : 'Snapshot prices · live POS prices & stock at checkout';
    }
  }

  function applyMenuView(nextView, meta = {}) {
    if (!nextView || !Array.isArray(nextView.allDishes) || !nextView.allDishes.length) return false;
    const previousMap = dishMap;
    const previousHeroDish = signatures[heroIndex] || null;
    const previousSpread = chapters[currentChapter] || null;
    const previousDialogDish = dishMap[dialogDishId] || null;

    model = nextView;
    ({
      signatures,
      allDishes,
      dishMap,
      byNorm,
      categories = [],
      builderCategories,
      chapters,
      bookTabs = [],
      presets,
      defaultShortlist,
      moods,
      strips,
      stats = {}
    } = nextView);
    chapters = nextView.spreads || nextView.chapters || [];
    menuMeta = { ...menuMeta, ...meta };

    const reconciliation = reconcileShortlist(previousMap);
    if (activePresetId && !presets.some((p) => p.id === activePresetId)) activePresetId = null;
    if (previousDialogDish) {
      const remapped = matchDishRef(previousDialogDish);
      dialogDishId = remapped?.id || null;
    } else if (!dishMap[dialogDishId]) {
      dialogDishId = signatures[0]?.id || allDishes[0]?.id || null;
    }

    buildHeroTable({ previousDish: previousHeroDish });
    syncPillars();
    syncBuilder();
    refreshBook(previousSpread);
    renderMoods();
    renderStrips();
    wireOrderLinks();
    syncMenuChrome();
    if (dishDialog?.open && dialogDishId) openDish(dialogDishId);

    if (shortlistTouched && (reconciliation.dropped > 0 || reconciliation.downgraded > 0) && meta.source === 'live-pos') {
      const bits = [];
      if (reconciliation.dropped > 0) bits.push(`${plural(reconciliation.dropped, 'unavailable line')} removed`);
      if (reconciliation.downgraded > 0) bits.push(`${plural(reconciliation.downgraded, 'half portion')} switched to full`);
      toast(`Live POS update: ${bits.join(' · ')} on your shortlist`);
    }
    return true;
  }

  document.addEventListener('iw:pos-menu', (event) => {
    const detail = event.detail;
    if (detail?.view) applyMenuView(detail.view, detail.meta || {});
  });
  document.addEventListener('iw:menu-status', (event) => {
    menuStatus = { ...menuStatus, ...(event.detail || {}) };
    syncMenuChrome();
  });

  /* Boot ------------------------------------------------------------------ */
  syncBuilder();
  initBook();
  renderMoods();
  initReel();
  initRibbon();
  initStrips();
  initBooking();
  wireOrderLinks();
  if (window.__IW_LIVE_MENU_PAYLOAD?.view) {
    const pending = window.__IW_LIVE_MENU_PAYLOAD;
    applyMenuView(pending.view, pending.meta || {});
  }
  syncMenuChrome();

  // Small read-only hook for QA & diagnostics.
  window.IW_APP = {
    applyMenuView,
    jumpToChapter,
    openDish,
    getModel: () => model,
    getShortlist: () => ({ touched: shortlistTouched, lines: shortlistEntries().map(({ key, id, size, qty, unitPrice: price, lineTotal }) => ({ key, id, size, qty, price, lineTotal })), totals: shortlistTotals() }),
    getMenuStatus: () => ({ ...menuStatus })
  };
})();
