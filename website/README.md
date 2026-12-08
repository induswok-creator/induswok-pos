# Indus Wok — Public Restaurant Website

A standalone, responsive restaurant website inspired by the interaction ideas in `alagappan567/restaurant-premium`, redesigned around Indus Wok’s own logo, colours and **POS-driven menu**.

> **POS safety:** the website lives under `website/` and never writes to Firestore. In the root POS, only location text has been updated to the real Shivar Garden, Mira Road address: `customer-order.html`’s `RESTAURANT.address` (replacing unused Andheri `lat`/`lng` with `mapsQuery`; ordering, UPI, WhatsApp and sync code do not read those fields) and the `#qrPickupAddr` input placeholder in `index.html`. `menu-editor.html` now reads the shared `window.IW_FIREBASE_CONFIG` (previously it looked only for `INDUSWOK_FIREBASE` and fell back to a placeholder project) and guards its cloud save with Firestore’s `currentDocument.updateTime` precondition. `firebase-config.js`, `firestore.rules`, service worker, manifest, `netlify.toml`, Android/iOS wrappers and all POS/QR logic are unchanged.

## Live URL (GitHub Pages)

The repository’s existing GitHub Pages source (`main` / `/`) publishes this directory at:

**https://induswok-creator.github.io/induswok-pos/website/**

All site assets use relative paths, so no base-path rewrite is needed under `/induswok-pos/website/`. Root POS and `/induswok-pos/customer-order.html` remain at their existing routes. GitHub Pages ignores `website/_headers`; that file is only used if `website/` is deployed as its own Netlify publish directory.

## Preview locally

From the repository root:

```bash
python3 -m http.server 4173 --bind 0.0.0.0 --directory website
```

Then open `http://localhost:4173/`. There is no framework, package install, bundler, or build step.

## Where the menu comes from

The old curated 40-dish concept menu has been removed. Every menu-driven surface is built from one derived POS view:

```text
menu-model.js → menu-snapshot.js → data.js → app.js → pos-menu.js
   (all loaded with `defer`, in this order)
```

1. **Normalisation & view model — `menu-model.js` (`window.IW_MENU_MODEL`)**
   - `sanitizeMenu()` applies the same field contract as `customer-order.html` (`applyRawMenuData` / `canHalf`):
     `id`, `cat` (default `Other`), `sub`, `name`, `full` (or `price`), `half`, `veg` (`non*` → non-veg, else veg), `outOfStock`, and optional `qrHalf`.
   - Half portions require `half > 0`; boolean `qrHalf` overrides category heuristics; otherwise soups/starters/appetizers/dry/gravy/combo/meal are full-only, and rice/noodle items allow half — matching `customer-order.html`.
   - `buildMenuView(rawMenu, editorial)` keeps first-seen POS category order and derives:
     - dynamic categories, counts and builder filter chips;
     - balanced menu-book spreads (≤ 6 dishes per page, no 6-item category cap; > 6 categories paginate the guide at ≤ 6 categories per page);
     - in-stock hero signatures (up to 8), group presets and the default shortlist;
     - cravings/mood cards, kitchen pillar jumps and “From the pass” strips.
   - Dish IDs are escaped (`d-…`) and stored in a null-prototype map, so IDs such as `__proto__` or `constructor` are safe. All POS strings are HTML-escaped before rendering.
2. **First-paint / offline snapshot — `menu-snapshot.js` (`window.IW_POS_MENU_SNAPSHOT`)**
   - Currently generated from the 94 base `seed()` rows in root `index.html` (`source: 'pos-base-seed'`, 8 categories, 21 spreads) so first paint and offline/error fallback never show an empty page.
   - This file is a **base fallback only**. It is replaced wholesale in memory as soon as live POS data loads (or when regenerated from a POS CSV/JSON export).
3. **Config & price-free editorial layer — `data.js`**
   - `restaurant`: ordering URL, phone/WhatsApp, map link, prep-time estimate and 5% GST display rate.
   - `IW_MENU_EDITORIAL`: copy, heat notes and exact photo assignments for the **8 photographed dishes only** (matched by normalised POS name or alias). Editorial data never sets prices, categories, stock or portion eligibility. Other dishes get category-based copy, “Spice to taste”, and a representative dish/scene image.
4. **UI & live reconciliation — `app.js`**
   - Renders hero, pillars, builder (search, category, diet, half/full, sold-out), multi-spread book, moods, strips and booking summary from the active view.
   - On a live POS update, renamed or deleted dishes disappear; changed prices update everywhere; sold-out dishes leave signatures/presets and cannot be added.
   - Shortlist `iw_website_shortlist_v2` reconciles by POS `id` first, then normalised name: removed/sold-out lines are dropped, and half portions that lose half eligibility switch to full with an on-screen toast. Untouched shortlists re-seed from the new menu; v1 shortlists migrate once via name aliases.
5. **Read-only live POS bridge — `pos-menu.js` (`window.IW_POS_MENU`)**
   - Fetches the same public Firestore REST document as `customer-order.html`:
     `projects/indus-wok-pos-2026/databases/(default)/documents/pos/induswok-default` (public web config mirrored from `firebase-config.js`).
   - Parses `fields.data.stringValue` in memory and copies **only `menu`, `menuVersion` and `rev`**. `bills`, `customers`, `users`, `expenses`, `settings` (including `aiKey`) and any other fields are discarded immediately and never rendered or persisted. No Firestore writes are made and nothing from the POS doc is written to `localStorage`.
   - Refresh cadence: initial fetch shortly after load, visible-tab polling every 120s, refresh on focus/online when older than 45s, ≥ 30s minimum gap between attempts, 9s timeout, and menu-fingerprint dedupe.
   - If the fetch fails or returns no valid rows, the current/snapshot menu stays visible and the status pill honestly shows `Menu snapshot · live POS unreachable` (or `Offline menu snapshot`).
   - Debug/test API: `IW_POS_MENU.status`, `IW_POS_MENU.refresh({ force: true })`, `IW_POS_MENU.applyRaw(input, meta)`; app hooks on `window.IW_APP` (`applyMenuView`, `jumpToChapter`, `openDish`, `getModel`, `getShortlist`, `getMenuStatus`).

### Baking an offline snapshot from your POS export

Live visitors get the cloud POS menu automatically. To also replace the bundled 94-row base fallback (for first paint and offline/network-blocked visitors), export from **POS → Menu Manager** and run:

```bash
# POS Menu Manager CSV (Category,Subcategory,Item,Full,Half,Veg)
node website/tools/sync-pos-menu.mjs /path/to/indus-wok-menu.csv

# Or a JSON array of rows / { "menu": [...] } backup / Firestore REST document
node website/tools/sync-pos-menu.mjs /path/to/menu.json

# Regenerate the base seed fallback from root index.html
node website/tools/sync-pos-menu.mjs --from-pos-seed [path/to/index.html]

# Optional custom output path
node website/tools/sync-pos-menu.mjs /path/to/indus-wok-menu.csv --out website/menu-snapshot.js
```

`tools/sync-pos-menu.mjs` whitelists menu fields only (`id, cat, sub, name, full, half, veg, outOfStock, qrHalf`). Even if given a full POS backup, bills, customers, users, PINs and settings are stripped. Note: the standard 6-column POS CSV has no IDs, `outOfStock` or `qrHalf` columns; live browser sync still supplies those from Firestore.

### Runtime configuration (before the relevant script)

```html
<script>
  // Before data.js: change where every [data-order-link] / [data-map-link] CTA points.
  window.INDUSWOK_ORDER_URL = "https://induswok-pos.induswok.workers.dev/customer-order.html";
  window.INDUSWOK_AREA = "Shivar Garden, Mira Road";
  window.INDUSWOK_MAPS_URL = "https://maps.app.goo.gl/your-exact-storefront-pin"; // when available

  // Before pos-menu.js (all optional):
  window.INDUSWOK_LIVE_MENU = false; // snapshot-only mode (no network call)
  window.INDUSWOK_FIREBASE = { apiKey: "…", projectId: "…", docPath: "pos/induswok-default" };
  window.INDUSWOK_LIVE_MENU_URL = "https://example.com/menu.json"; // https JSON override
</script>
```

## What is on the site

- **Rotating signature round:** up to 8 in-stock POS dishes (preferring photographed food plates over kitchen-scene art), drag/swipe snapping, counter-rotated upright plates, arrows, dots, keyboard controls, optional autoplay and a dish dialog.
- **Fire / knife comparison:** draggable and keyboard-accessible comparison between the wok station and sushi counter (labelled concept imagery).
- **Set your own table:** dish/category search, dynamic category chips, veg/non-veg filter, half/full selection where POS rules allow, sold-out badges with add disabled, group presets, mini table, quantity steppers (max 30 lines, qty 1–20), persistent shortlist, subtotal + 5% GST estimate, copyable list and handoff to live ordering.
- **POS menu book:** dynamic guide spread(s) + one tab per POS category, multi-part spreads for categories over 6 dishes, animated turns on larger screens, stacked single-column mobile layout, per-item half price / sold-out notes and shortlist `+` buttons.
- **Cravings reel & kitchen pillars:** POS-derived cards and category jumps; expanding “From the pass” strips with stacked mobile treatment.
- **Order integration:** every **Order Online** / live-menu CTA opens `restaurant.orderUrl` in a new tab (`rel="noopener"`).
- **Table request:** builds a pre-filled WhatsApp message to `+91 88502 41377` including guest count and any half/full shortlist lines. It clearly states the table is not confirmed until the team replies.
- **Accessibility & performance:** self-hosted OFL fonts, optimized WebP images, lazy loading below the fold, visible focus states, semantic controls, `prefers-reduced-motion` support (no autoplay or reveal hiding) and no third-party runtime scripts.

### Shortlist handoff scope

The on-site ticket is deliberately labelled as a **preview shortlist / estimate**:

- **Order on live menu** opens `customer-order.html`, where customers choose items, spice/add-ons, pickup or delivery, and get live order tracking.
- **Copy list** copies the shortlist and estimate; **With table** attaches it as reference text to the WhatsApp request.
- It does **not** pre-fill the live cart or place a kitchen order. Cart prefill would require a backward-compatible change in `customer-order.html` that validates IDs/portions against the live menu; its cart/order logic was intentionally left untouched.
- The 5% GST line (`Math.round(subtotal × 0.05)`) mirrors `customer-order.html`’s estimate; final taxes, add-ons and totals are confirmed at live checkout.

## Restaurant content & launch confirmations

Phone/WhatsApp (`+91 88502 41377`) and the 25–35 min prep estimate come from `customer-order.html`. The restaurant locality is confirmed as **Shivar Garden, Mira Road East, Mira Bhayandar, Maharashtra 401107** (updated across `website/` and `customer-order.html`’s `RESTAURANT.address`; the old Andheri West coordinates were removed). Map buttons use a Google Maps area search for Shivar Garden, Mira Road East so customers are never sent to the old Andheri pin. Still to confirm:

1. Exact shop / unit number & landmark, the storefront **Google Maps link or Plus Code** (set `restaurant.mapsUrl` / `window.INDUSWOK_MAPS_URL` once available), and daily opening hours.
2. Canonical public ordering URL / custom domain.
3. Replace or supplement the **AI-generated concept food and kitchen images** (disclosed in the footer, comparison caption and dialog) with real Indus Wok dish, team and venue photos. Only the 8 editorial dishes depict their named dish; other dishes use representative imagery.
4. Whether table requests stay on WhatsApp or move to a reservation workflow.
5. Real social links and offers (no unverified discounts are invented).

## Deployment options

- **Current:** GitHub Pages subpath `/induswok-pos/website/`.
- **Optional standalone site / custom domain:** publish `website/` as its own static directory (for example Netlify with publish directory `website/`; `website/_headers` sets no-cache HTML/CSS/JS and long font caching) and point `www.<your-domain>` to it.

Either option keeps staff POS at `/index.html`, installed PWAs and mobile wrappers working, and printed table QRs (`customer-order.html?table=...`) unchanged. Do **not** replace root `index.html` without a coordinated route and app-wrapper migration.

## Files

```text
website/
  index.html               Semantic structure, SVG sprite, POS status/search hooks, dialog & forms
  styles.css               Brand system, layouts, animations, long-title & responsive/reduced-motion rules
  menu-model.js            UMD POS normaliser + derived menu/book/hero/preset/mood model (IW_MENU_MODEL)
  menu-snapshot.js         Generated first-paint/offline menu snapshot (IW_POS_MENU_SNAPSHOT)
  data.js                  Restaurant config + price-free editorial layer → IW_BUILD_MENU_VIEW / IW_SITE_DATA
  app.js                   Hero, shortlist v2 + live reconciliation, builder, multi-spread book, reel, WhatsApp
  pos-menu.js              Read-only Firestore REST live-menu bridge (IW_POS_MENU; menu fields only)
  tools/
    sync-pos-menu.mjs      CSV / JSON / POS-seed → menu-snapshot.js importer (menu-field whitelist)
  _headers                 Optional headers for a standalone Netlify deployment of website/
  assets/
    favicon.png
    img/                   Optimized WebP dish pairs (720² + 240² thumbs), logo & kitchen/counter scenes
    fonts/                 Self-hosted WOFF2 files and SIL Open Font License texts
```

## Verification performed

- **Syntax:** `node --check` on `menu-model.js`, `menu-snapshot.js`, `data.js`, `app.js`, `pos-menu.js` and `tools/sync-pos-menu.mjs`.
- **Model & importer unit tests (9/9):** all 94 base seed rows across 8 categories; `canHalf` parity with `customer-order.html`; live price/item/category/stock replacement; tiny, all-sold-out and invalid-row menus; > 9-category guide pagination; lossless title wrapping; CSV quoting/commas/₹/CRLF/BOM; stripping bills/customers/users/PINs/settings from full POS & Firestore JSON; and `seed()` extractor parity with `index.html`.
- **Headless Chromium E2E:**
  - Live POS v1 → mid-session v2 update (price change, newly sold-out item pruned from a touched shortlist, new item added), delayed live response after instant snapshot paint, search & singular/plural counts, `qrHalf` true/false overrides, sold-out add blocking in builder/book/dialog, multi-part spread walk across all dishes, mood → chapter jump, and WhatsApp booking payload (name, guests, `(Half)` lines).
  - Privacy: decoy bills/customers/user PIN/`settings.aiKey` values never appear in DOM or storage; only `iw_website_shortlist_v2` is stored; all order CTAs use the configured order URL.
  - Fallback: HTTP `503` and `403` keep the 94-dish snapshot, show the unreachable status/price note and preserve the ₹851 default estimate.
  - Mobile `390 × 844` touch nav/anchor position, half add flow, dialog bounds, zero horizontal overflow, and reduced-motion profile (autoplay off, 0 hidden reveals).
- **Responsive & clipping matrix:** `320, 360, 390, 768, 820, 1024, 1100, 1180, 1280, 1440, 1920`px across **every spread and every hero slide** in live (22-dish / 7-category), 94-dish snapshot (21 spreads), and long-name stress modes (long categories, multi-line names, unbroken long word) — checking horizontal overflow, picker/ticket overlap, fixed-height desktop book clipping, and left/right page folio & legend clearance (including mobile left-page bottom spacing).
- **Edge live swaps:** 13-category guide pagination (5/4/4) and full-spread walk; 1-dish menu (singular copy, disabled prev/next/autoplay); empty and all-invalid payloads rejected without blanking the menu; all-sold-out menu (shortlist cleared to ₹0, adds disabled); half → full live downgrade persisted with toast; `__proto__` / `constructor` / `toString` / `hasOwnProperty` IDs and HTML/SVG/script strings in IDs, categories, subcategories and names rendered escaped with 0 XSS, 0 prototype pollution and 0 broken images.
- **Accessibility:** automated axe-core WCAG 2.0 / 2.1 A & AA scans reported **0 violations** across desktop live home, 13-category book, open dish dialog, mobile home, open mobile nav and open mobile book (chip/tab count contrast fixed to meet 4.5:1). Automated scans do not replace a final manual review with production content.
