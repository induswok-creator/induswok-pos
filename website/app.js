/* Indus Wok — public website concept interactions (dependency-free). */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  const DATA = window.IW_SITE_DATA;
  if (!DATA) {
    document.documentElement.classList.remove('js');
    return;
  }

  const {
    restaurant,
    signatures,
    allDishes,
    dishMap,
    builderCategories,
    chapters,
    presets,
    defaultShortlist,
    moods,
    strips
  } = DATA;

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
  const plural = (count, word) => `${count} ${count === 1 ? word : (word === 'dish' ? 'dishes' : `${word}s`)}`;

  /* Order URL & small global helpers ------------------------------------- */
  function resolvedOrderUrl() {
    try {
      const url = new URL(restaurant.orderUrl, window.location.href);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
    } catch (_) { /* keep safe fallback */ }
    return 'https://induswok-pos.induswok.workers.dev/customer-order.html';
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

  /* Shortlist state ------------------------------------------------------- */
  const STORAGE_KEY = 'iw_website_shortlist_v1';
  let shortlist = new Map();
  let activePresetId = null;

  function loadShortlist() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : defaultShortlist;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        Object.entries(parsed).slice(0, 30).forEach(([id, qty]) => {
          const amount = Math.floor(Number(qty));
          if (dishMap[id] && amount > 0) shortlist.set(id, clamp(amount, 1, 20));
        });
        return;
      }
    } catch (_) { /* storage can be disabled */ }
    Object.entries(defaultShortlist).forEach(([id, qty]) => shortlist.set(id, qty));
  }

  function saveShortlist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(shortlist)));
    } catch (_) { /* non-critical */ }
  }

  function shortlistTotals() {
    let count = 0;
    let subtotal = 0;
    shortlist.forEach((qty, id) => {
      const dish = dishMap[id];
      if (!dish) return;
      count += qty;
      subtotal += dish.price * qty;
    });
    const gst = Math.round(subtotal * 0.05);
    return { count, distinct: shortlist.size, subtotal, gst, total: subtotal + gst };
  }

  function shortlistText() {
    const totals = shortlistTotals();
    if (!totals.count) return '';
    const lines = [];
    shortlist.forEach((qty, id) => {
      const dish = dishMap[id];
      if (dish) lines.push(`${qty}× ${dish.name}${dish.unit ? ` (${dish.unit})` : ''} — ${money(dish.price * qty)}`);
    });
    lines.push(`Subtotal: ${money(totals.subtotal)}`, `Est. GST (5%): ${money(totals.gst)}`, `Est. total: ${money(totals.total)}`);
    return lines.join('\n');
  }

  loadShortlist();

  /* Dish dialog ----------------------------------------------------------- */
  const dishDialog = $('#dishDialog');
  let dialogDishId = signatures[0].id;

  function openDish(id) {
    const dish = dishMap[id];
    if (!dish || !dishDialog) return;
    dialogDishId = id;
    const image = $('#dialogImage');
    image.src = dish.image;
    image.alt = `${dish.name} — illustrative overhead plating`;
    $('#dialogKicker').textContent = dish.chapter || `${dish.cat} · Indus Wok`;
    const diet = $('#dialogDiet');
    diet.className = `diet-mark ${dish.diet === 'veg' ? 'veg' : 'nonveg'}`;
    diet.setAttribute('role', 'img');
    diet.setAttribute('aria-label', dish.diet === 'veg' ? 'Vegetarian' : 'Non-vegetarian');
    $('#dialogTitle').textContent = dish.name;
    $('#dialogDesc').textContent = dish.longDesc || dish.desc;
    const tags = [...(dish.tags || [])];
    if (!tags.length) tags.push(dish.cat, dish.diet === 'veg' ? 'Vegetarian' : 'Non-vegetarian');
    if (dish.spice > 0) tags.push(`Heat ${dish.spice}/3`);
    $('#dialogTags').innerHTML = tags.map((tag) => `<span>${esc(tag)}</span>`).join('');
    $('#dialogPrice').innerHTML = `${money(dish.price)}${dish.unit ? ` <small style="font:500 11px var(--body);color:var(--muted)">· ${esc(dish.unit)}</small>` : ''}`;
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
  const heroCount = signatures.length;
  const HERO_STEP = 360 / heroCount;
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

  function spiceLabel(level) {
    if (!level) return '<span>Mellow heat</span>';
    return `<span class="spice-pips" aria-label="Spice level ${level} out of 3">Heat ${'●'.repeat(level)}${'○'.repeat(Math.max(0, 3 - level))}</span>`;
  }

  function renderHeroText(index) {
    const dish = signatures[index];
    if (!dish) return;
    $('#heroIndex').textContent = `${pad2(index + 1)} / ${pad2(heroCount)}`;
    $('#heroChapter').textContent = dish.chapter;
    const title = $('#heroTitle');
    const lines = dish.titleLines || [dish.name];
    title.classList.toggle('long-title', dish.name.length > 18 || lines.some((line) => line.length > 12));
    if (lines.length > 1) {
      title.innerHTML = `${esc(lines[0])}<br><span class="title-accent">${esc(lines.slice(1).join(' '))}</span>`;
    } else {
      title.textContent = dish.name;
    }
    const diet = $('#heroDiet');
    diet.className = `diet-mark ${dish.diet === 'veg' ? 'veg' : 'nonveg'}`;
    diet.setAttribute('role', 'img');
    diet.setAttribute('aria-label', dish.diet === 'veg' ? 'Vegetarian' : 'Non-vegetarian');
    $('#heroDesc').textContent = dish.desc;
    $('#heroTags').innerHTML = `${dish.tags.map((tag) => `<span>${esc(tag)}</span>`).join('')}${spiceLabel(dish.spice)}`;
    $('#heroPrice').innerHTML = `${money(dish.price)}${dish.unit ? `<small>${esc(dish.unit)}</small>` : ''}`;
    $('#heroPlateCaption').textContent = `${pad2(index + 1)} · ${dish.name}`;

    plateButtons.forEach((button, i) => {
      const selected = i === index;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    $$('.hero-dot', heroDots).forEach((dot, i) => {
      dot.setAttribute('aria-selected', String(i === index));
      dot.tabIndex = i === index ? 0 : -1;
    });

    if (!reduceMotion) {
      [title, $('#heroDesc')].forEach((el) => {
        el?.animate(
          [{ opacity: 0.35, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 260, easing: 'cubic-bezier(.2,.75,.25,1)' }
        );
      });
    }
  }

  function buildHeroTable() {
    if (!tableRotor || !heroDots) return;
    tableRotor.innerHTML = signatures.map((dish, index) => `
      <div class="plate-node" style="--angle:${index * HERO_STEP}deg">
        <button type="button" class="plate-button${index === 0 ? ' is-active' : ''}" data-plate-index="${index}"
          aria-label="${esc(dish.name)}, ${money(dish.price)}. ${index === 0 ? 'Selected; activate again to view details.' : 'Select this signature dish.'}"
          aria-pressed="${index === 0}">
          <img src="${dish.image}" alt="" width="720" height="720" draggable="false" decoding="async"
            ${index < 3 ? 'loading="eager"' : 'loading="lazy"'} ${index === 0 ? 'fetchpriority="high"' : ''}>
        </button>
      </div>
    `).join('');

    heroDots.innerHTML = signatures.map((dish, index) => `
      <button type="button" role="tab" class="hero-dot" data-hero-dot="${index}"
        aria-label="${pad2(index + 1)}: ${esc(dish.name)}" aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}"></button>
    `).join('');
    plateButtons = $$('.plate-button', tableRotor);
    applyHeroRotation(ACTIVE_ANGLE);
    renderHeroText(0);
  }

  function animateHeroToStep(stepPosition) {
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
    animateHeroToStep(heroStepPosition + delta);
    if (userInitiated) restartAutoplay();
  }

  function selectHeroIndex(index, userInitiated = true, openIfCurrent = false) {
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
    return autoEnabled && heroInView && !heroHoverPaused && !heroFocusPaused && !document.hidden && !dishDialog?.open;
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
    $('#heroView')?.addEventListener('click', () => openDish(signatures[heroIndex].id));
    $('#heroAdd')?.addEventListener('click', () => addDish(signatures[heroIndex].id, 1, { notify: true }));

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

  /* Set your table builder ------------------------------------------------ */
  let builderCategory = 'all';
  let builderDiet = 'all';
  let miniAnimateIds = new Set(shortlist.keys());
  const builderList = $('#builderList');
  const builderCats = $('#builderCats');
  const presetList = $('#presetList');

  function renderBuilderControls() {
    if (builderCats) {
      builderCats.innerHTML = builderCategories.map((cat) => `
        <button type="button" role="tab" class="filter-chip" data-builder-cat="${cat.id}"
          aria-selected="${cat.id === builderCategory}">${esc(cat.label)}</button>
      `).join('');
    }
    if (presetList) {
      presetList.innerHTML = presets.map((preset) => `
        <button type="button" class="preset-btn${preset.id === activePresetId ? ' is-active' : ''}" data-preset="${preset.id}" aria-pressed="${preset.id === activePresetId}">
          <strong>${esc(preset.label)}</strong><small>${esc(preset.detail)}</small>
        </button>
      `).join('');
    }
  }

  function visibleBuilderDishes() {
    const base = builderCategory === 'all'
      ? signatures
      : allDishes.filter((dish) => dish.catKey === builderCategory);
    return builderDiet === 'all' ? base : base.filter((dish) => dish.diet === builderDiet);
  }

  function stepperMarkup(dish) {
    const qty = shortlist.get(dish.id) || 0;
    if (!qty) {
      return `<button type="button" class="add-circle" data-builder-inc="${dish.id}" aria-label="Add ${esc(dish.name)} to your table">${icon('plus')}</button>`;
    }
    return `
      <div class="inline-stepper" aria-label="${esc(dish.name)} quantity">
        <button type="button" data-builder-dec="${dish.id}" aria-label="Remove one ${esc(dish.name)}">${icon('minus')}</button>
        <span aria-live="polite">${qty}</span>
        <button type="button" data-builder-inc="${dish.id}" aria-label="Add one more ${esc(dish.name)}" ${qty >= 20 ? 'disabled' : ''}>${icon('plus')}</button>
      </div>
    `;
  }

  function renderBuilderList() {
    if (!builderList) return;
    const scrollTop = builderList.scrollTop;
    const dishes = visibleBuilderDishes();
    if (!dishes.length) {
      builderList.innerHTML = '<p class="picker-empty">No dishes match this filter. Try “All”.</p>';
      return;
    }
    builderList.innerHTML = dishes.map((dish) => `
      <article class="picker-item">
        <button type="button" class="picker-thumb" data-view-dish="${dish.id}" aria-label="View ${esc(dish.name)}">
          <img src="${dish.thumb}" alt="" width="240" height="240" loading="lazy" decoding="async">
        </button>
        <div class="picker-info">
          <div class="picker-name-row">${dietMark(dish.diet)}<h3>${esc(dish.name)}</h3></div>
          <p>${esc(dish.desc)}</p>
        </div>
        <div class="picker-price">${money(dish.price)}${dish.unit ? `<small>${esc(dish.unit)}</small>` : ''}</div>
        ${stepperMarkup(dish)}
      </article>
    `).join('');
    builderList.scrollTop = scrollTop;
  }

  function renderMiniTable() {
    const container = $('#builderTablePlates');
    const empty = $('#miniTableEmpty');
    if (!container) return;
    const entries = Array.from(shortlist.entries()).filter(([id, qty]) => dishMap[id] && qty > 0);
    const visible = entries.slice(0, 8);
    const count = visible.length;
    const radius = count <= 2 ? 28 : 30.5;
    container.innerHTML = visible.map(([id, qty], index) => {
      const dish = dishMap[id];
      const angle = (-90 + index * (360 / count)) * Math.PI / 180;
      const x = 50 + Math.cos(angle) * radius;
      const y = 50 + Math.sin(angle) * radius;
      return `
        <button type="button" class="mini-plate${miniAnimateIds.has(id) ? ' is-new' : ''}" data-mini-remove="${id}"
          style="--x:${x.toFixed(2)}%;--y:${y.toFixed(2)}%;--slot:${index}"
          aria-label="×${qty} — remove one ${esc(dish.name)} from your table" title="Remove one ${esc(dish.name)}">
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
      lines.innerHTML = Array.from(shortlist.entries()).map(([id, qty]) => {
        const dish = dishMap[id];
        if (!dish) return '';
        return `
          <div class="ticket-line">
            <div class="ticket-line-name"><strong>${qty} × ${esc(dish.name)}</strong><small>${money(dish.price)} each${dish.unit ? ` · ${esc(dish.unit)}` : ''}</small></div>
            <span class="ticket-line-price">${money(dish.price * qty)}</span>
            <button type="button" class="ticket-remove" data-ticket-dec="${id}" aria-label="Remove one ${esc(dish.name)}">${icon('minus')}</button>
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
    const wasPresent = shortlist.has(id);
    const next = clamp((shortlist.get(id) || 0) + amount, 0, 20);
    if (next <= 0) shortlist.delete(id);
    else {
      shortlist.set(id, next);
      if (!wasPresent && amount > 0) miniAnimateIds.add(id);
    }
    activePresetId = null;
    syncBuilder();
    if (options.notify) toast(`${dish.name} ${amount > 0 ? 'added to' : 'updated on'} your table · ${money(shortlistTotals().total)} est.`);
  }

  function loadPreset(id, shouldScroll = false) {
    const preset = presets.find((item) => item.id === id);
    if (!preset) return;
    shortlist = new Map(Object.entries(preset.items));
    miniAnimateIds = new Set(shortlist.keys());
    activePresetId = preset.id;
    syncBuilder();
    toast(`${preset.label} loaded — make it yours`);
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

  $('#dietFilter')?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-diet-filter]');
    if (!button) return;
    builderDiet = button.dataset.dietFilter;
    $$('[data-diet-filter]').forEach((item) => {
      const on = item === button;
      item.classList.toggle('is-on', on);
      item.setAttribute('aria-pressed', String(on));
    });
    renderBuilderList();
  });

  presetList?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-preset]');
    if (button) loadPreset(button.dataset.preset);
  });

  builderList?.addEventListener('click', (event) => {
    const inc = event.target.closest('[data-builder-inc]');
    const dec = event.target.closest('[data-builder-dec]');
    if (inc) addDish(inc.dataset.builderInc, 1);
    if (dec) addDish(dec.dataset.builderDec, -1);
  });

  $('#builderTablePlates')?.addEventListener('click', (event) => {
    const plate = event.target.closest('[data-mini-remove]');
    if (plate) addDish(plate.dataset.miniRemove, -1);
  });

  $('#ticketLines')?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-ticket-dec]');
    if (button) addDish(button.dataset.ticketDec, -1);
  });

  $('#clearTable')?.addEventListener('click', () => {
    shortlist.clear();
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

  function leftPageHTML(index) {
    const chapter = chapters[index];
    if (index === 0) {
      return `
        <div class="page-photo"><img src="${chapter.image}" alt="Wok tossed over open flame" loading="lazy"><span>Desi fire · Pan-Asian soul</span></div>
        <p class="page-kicker">Welcome to Indus Wok</p>
        <h3 class="page-chapter-title">Fire first.<br><em>Everything follows.</em></h3>
        <p class="page-note">${esc(chapter.note)}</p>
        <div class="page-signature-line">Andheri West · Mumbai</div>
      `;
    }
    return `
      <div class="page-photo"><img src="${chapter.image}" alt="" loading="lazy"><span>${esc(chapter.kicker)}</span></div>
      <p class="page-kicker">${esc(chapter.kicker)}</p>
      <h3 class="page-chapter-title">${styledChapterTitle(chapter.title)}</h3>
      <p class="page-note">${esc(chapter.note)}</p>
      <div class="page-signature-line">Tap + to shortlist a dish</div>
    `;
  }

  function rightPageHTML(index) {
    const chapter = chapters[index];
    if (index === 0) {
      return `
        <div class="right-page-head">
          <div><p class="page-kicker">Your guide</p><h3>Six ways to wok</h3><p>Choose a chapter below or turn with the arrows.</p></div>
          <span class="chapter-stamp">IW</span>
        </div>
        <div class="book-index">
          ${chapters.slice(1).map((item, i) => `
            <button type="button" data-book-jump="${i + 1}">
              <span>${pad2(i + 1)}</span><strong>${esc(item.short)}</strong><small>${item.items.length} picks →</small>
            </button>
          `).join('')}
        </div>
        <div class="welcome-order-box">
          <strong>Dine-in · Pickup · Delivery</strong>
          <span>Live menu, customisations &amp; order tracking on our ordering page.</span>
        </div>
      `;
    }
    return `
      <div class="right-page-head">
        <div><p class="page-kicker">${esc(chapter.kicker)}</p><h3>${esc(chapter.title)}</h3><p>${esc(chapter.subtitle)}</p></div>
        <span class="chapter-stamp">${pad2(index)}</span>
      </div>
      <div class="book-menu-list">
        ${chapter.items.map((entry) => {
          const dish = dishMap[entry.dishId];
          if (!dish) return '';
          return `
            <div class="book-menu-item">
              <div class="book-item-copy">
                <div class="book-item-title">${dietMark(dish.diet)}<strong>${esc(dish.name)}</strong></div>
                <small>${esc(entry.note)}</small>
              </div>
              <span class="book-item-price">${money(dish.price)}</span>
              <button type="button" class="book-item-add" data-book-add="${dish.id}" aria-label="Add ${esc(dish.name)} to your table">${icon('plus')}</button>
            </div>
          `;
        }).join('')}
      </div>
      <div class="book-legend">
        <span>${dietMark('veg')} Veg</span><span>${dietMark('nonveg')} Non-veg</span><span>Taxes &amp; live availability at checkout</span>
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

  function updateBookChrome() {
    const chapter = chapters[currentChapter];
    $$('.chapter-tab', chapterTabs).forEach((tab, index) => {
      const selected = index === currentChapter;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && chapterTabs && chapterTabs.scrollWidth > chapterTabs.clientWidth) {
        const targetLeft = tab.offsetLeft - (chapterTabs.clientWidth - tab.offsetWidth) / 2;
        chapterTabs.scrollTo({ left: Math.max(0, targetLeft), behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    });
    const prev = $('#bookPrev');
    const next = $('#bookNext');
    if (prev) prev.disabled = currentChapter === 0;
    if (next) next.disabled = currentChapter === chapters.length - 1;
    const progress = $('#bookProgress');
    if (progress) progress.textContent = `${pad2(currentChapter)} / ${pad2(chapters.length - 1)} · ${chapter.short}`;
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
    chapterTabs.innerHTML = chapters.map((chapter, index) => `
      <button type="button" role="tab" class="chapter-tab" data-chapter-tab="${index}"
        aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}">${esc(chapter.short)}</button>
    `).join('');
    setBookPage('left', 0);
    setBookPage('right', 0);
    updateBookChrome();

    chapterTabs.addEventListener('click', (event) => {
      const tab = event.target.closest('[data-chapter-tab]');
      if (tab) goToChapter(Number(tab.dataset.chapterTab));
    });
    chapterTabs.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const next = clamp(currentChapter + (event.key === 'ArrowRight' ? 1 : -1), 0, chapters.length - 1);
      goToChapter(next);
      $(`[data-chapter-tab="${next}"]`, chapterTabs)?.focus();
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
      if (add) addDish(add.dataset.bookAdd, 1, { notify: true });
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
  const moodDishIds = ['dragon-chicken', 'triple-schezwan', 'california-roll', 'tantanmen', 'bbq-chicken-bao', 'paneer-sizzler'];
  const reelTrack = $('#reelTrack');

  function renderMoods() {
    if (!reelTrack) return;
    reelTrack.innerHTML = moods.map((mood, index) => `
      <article class="mood-card">
        <div class="mood-media">
          <img src="${mood.image}" alt="" loading="lazy" decoding="async">
          <span class="mood-num">${mood.number}</span>
          <span class="mood-accent" style="background:${mood.accent}">${icon('spark')}</span>
        </div>
        <div class="mood-body">
          <span class="mood-kicker">${esc(mood.kicker)}</span>
          <h3>${esc(mood.title)}</h3>
          <p>${esc(mood.text)}</p>
          <div class="mood-actions">
            <button type="button" data-jump-chapter="${mood.chapter}">Open chapter ${icon('arrow-right')}</button>
            <button type="button" class="mood-pair" data-add-dish="${moodDishIds[index]}">${icon('plus')} Top pick</button>
          </div>
        </div>
      </article>
    `).join('');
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
      const active = clamp(Math.round(left / Math.max(1, cardStep)), 0, moods.length - 1);
      $('#reelCurrent').textContent = `${pad2(active + 1)} / ${pad2(moods.length)}`;
      const bar = $('#reelProgress');
      if (bar) bar.style.width = `${((active + 1) / moods.length) * 100}%`;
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
  function setActiveStrip(id) {
    $$('.strip', stripsList).forEach((strip) => {
      const active = strip.dataset.strip === id;
      strip.classList.toggle('is-active', active);
      $('.strip-toggle', strip)?.setAttribute('aria-expanded', String(active));
      const detail = $('.strip-detail', strip);
      if (detail) detail.setAttribute('aria-hidden', String(!active));
    });
  }

  function initStrips() {
    if (!stripsList) return;
    stripsList.innerHTML = strips.map((strip, index) => `
      <article class="strip${index === 0 ? ' is-active' : ''}" data-strip="${strip.id}">
        <img src="${strip.image}" alt="" loading="lazy" decoding="async">
        <button type="button" class="strip-toggle" aria-expanded="${index === 0}" aria-controls="strip-detail-${strip.id}" aria-label="${pad2(index + 1)} ${esc(strip.label)} — show station details">
          <span class="strip-index" aria-hidden="true">${pad2(index + 1)}</span>
          <span class="strip-vertical">${esc(strip.label)}</span>
        </button>
        <div class="strip-detail" id="strip-detail-${strip.id}" aria-hidden="${index !== 0}">
          <span>${esc(strip.kicker)}</span>
          <h3>${esc(strip.title)}</h3>
          <p>${esc(strip.text)}</p>
          ${strip.chapter !== null
            ? `<button type="button" class="text-btn strip-cta" data-jump-chapter="${strip.chapter}">Explore chapter ${icon('arrow-right')}</button>`
            : `<a class="text-btn strip-cta" href="${esc(resolvedOrderUrl())}" data-order-link target="_blank" rel="noopener">Order &amp; track live ${icon('arrow-up-right')}</a>`}
        </div>
      </article>
    `).join('');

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
    const names = Array.from(shortlist.entries()).slice(0, 3).map(([id, qty]) => `${qty}× ${esc(dishMap[id]?.name || id)}`);
    const remaining = totals.distinct - names.length;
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
      addDish(add.dataset.addDish, 1, { notify: true });
      return;
    }
    const chapterJump = event.target.closest('[data-jump-chapter]');
    if (chapterJump) {
      jumpToChapter(Number(chapterJump.dataset.jumpChapter));
    }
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
})();
