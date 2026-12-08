# Indus Wok — Public Restaurant Website Concept

A standalone, responsive restaurant website inspired by the interaction ideas in `alagappan567/restaurant-premium`, redesigned around Indus Wok’s own logo, colours and Pan-Asian menu.

> **POS safety:** nothing in the existing POS root (`index.html`, `customer-order.html`, Firebase config/rules, service worker, manifest, `netlify.toml`, or Android/iOS wrappers) was modified.

## GitHub Pages

Once merged to `main`, the repository’s existing GitHub Pages deployment (`main` / `/`) publishes this site at:

**https://induswok-creator.github.io/induswok-pos/website/**

Because all site assets use relative paths, no base-path rewrite is needed under `/induswok-pos/website/`. Keeping the existing Pages source untouched also leaves the root POS and `/induswok-pos/customer-order.html` routes available as before. GitHub Pages does not read `website/_headers`; that file is only for a standalone Netlify deployment.

## Preview locally

From the repository root:

```bash
python3 -m http.server 4173 --bind 0.0.0.0 --directory website
```

Then open `http://localhost:4173/`.

There is no framework, package install, or build step.

## What is in the concept

- **Rotating signature round:** eight photographed signature dishes, drag/swipe snapping, upright counter-rotated plates, arrows, chapter dots, keyboard controls, optional autoplay, and a dish-detail dialog.
- **Fire / knife comparison:** draggable and keyboard-accessible comparison between the wok station and sushi counter.
- **Set your own table:** category and veg/non-veg filters, group presets, animated mini table, quantity steppers, persistent browser shortlist, subtotal + 5% GST estimate, copyable list, and direct handoff to the live ordering page.
- **3D menu book:** six menu chapters plus welcome/index spread, animated page turns on larger screens, single-column mobile layout, chapter tabs, and shortlist `+` buttons.
- **Cravings reel:** touch-friendly horizontal snap cards with velocity tilt and a subtle pointer-reactive SVG ribbon.
- **From the pass:** expanding hover/tap strips with a dedicated stacked mobile treatment.
- **Order integration:** all ten **Order Online** / live-menu CTAs point to the configured customer-order page.
- **Table request:** live request ticket that includes the optional food shortlist and opens a pre-filled WhatsApp message to `+91 88502 41377`. It clearly states that a table is not confirmed until the team replies.
- **Accessibility & performance:** self-hosted OFL fonts, optimized WebP images (~1 MB image set total), lazy loading below the fold, visible focus states, semantic controls, `prefers-reduced-motion` support, and no third-party runtime scripts.

## Ordering URL configuration

The default URL in `data.js` is:

```text
https://induswok-pos.induswok.workers.dev/customer-order.html
```

To change it without editing `data.js`, define this before `data.js` loads:

```html
<script>
  window.INDUSWOK_ORDER_URL = "https://your-domain.example/order";
</script>
```

Or update `restaurant.orderUrl` in `website/data.js`. Every element marked with `data-order-link` is wired from that single setting.

### Shortlist behaviour

The on-site ticket is deliberately labelled as a **preview shortlist**:

- **Order on live menu** opens the existing ordering page, where customers choose live items, spice/add-ons, pickup or delivery, and receive live order tracking.
- **Copy list** copies the shortlist and estimate.
- **With table** attaches the shortlist as reference text to the WhatsApp table request; it does not place a kitchen order.

Automatically pre-filling the live cart from this shortlist would require a small, backward-compatible handoff addition to `customer-order.html` (for example, validating item IDs/quantities against the live Firestore menu). That operational file was left untouched for this visual concept.

## Menu & restaurant content

- Dish names and base prices come from the POS seed menu (`index.html`), grouped into Indus Wok’s Indo-Chinese starters, rice/noodles, sushi, ramen, bao, soups and sizzlers.
- Live cloud-menu prices and sold-out status can differ; the site directs customers to the live ordering page for final availability and checkout.
- Phone number, Andheri West area, map coordinates and 25–35 minute prep estimate come from `customer-order.html`.

### Confirm before public launch

1. Exact street address, Google Maps pin and daily opening hours.
2. Current cloud-menu prices, item descriptions, piece counts and dietary/allergen wording.
3. Canonical public ordering URL / custom domain.
4. Whether table requests should stay on WhatsApp or connect to a reservation workflow.
5. Replace or supplement the **AI-generated concept food and kitchen images** with real Indus Wok dish, team and venue photography. Dining-room photography was not generated in this pass; the station frames reuse the food/kitchen set until real venue photos are supplied.
6. Social media links and any real offers (no unverified discount codes were invented).

## Deployment options

### Recommended: separate public site / custom domain

Publish `website/` as its own static site (for example Netlify with publish directory `website/`) and point `www.<your-domain>` to it. `website/_headers` includes no-cache HTML/JS rules and long caching for self-hosted font files.

This keeps:

- Staff POS at its existing URL and `/index.html` path;
- Installed PWAs and Android/iOS wrappers working unchanged;
- Printed table QRs (`customer-order.html?table=...`) working unchanged.

It is also safe to preview under a subpath such as `/website/` because site assets use relative URLs. Do **not** replace the root POS `index.html` without a coordinated route and app-wrapper migration.

## Files

```text
website/
  index.html          Semantic page structure, SVG icon sprite, dialog & forms
  styles.css          Brand system, layouts, animations, responsive & reduced-motion rules
  data.js             Restaurant config, POS-based dishes, chapters, presets & station copy
  app.js              Rotating table, shortlist, book turns, reel, strips & WhatsApp request
  _headers            Optional headers when published as a standalone Netlify site
  assets/
    favicon.png
    img/              Optimized WebP dishes, thumbnails, logo & kitchen/counter scenes
    fonts/            Self-hosted WOFF2 files and SIL Open Font License texts
```

## Verification performed

Headless Chromium interaction checks were run at:

- `1600 × 900` desktop
- `1366 × 768` laptop
- `390 × 844` touch mobile
- Reduced-motion desktop profile

A responsive layout matrix also checked `320`, `360`, `390`, `768`, `820`, `1024`, `1100`, `1180`, `1280`, `1440` and `1920`px widths for horizontal overflow, navigation fit, ticket-panel overlap and clipped content across all seven book spreads.

Checks covered initial top-of-page load, all order URLs, hero arrows and pointer drag, dish dialog add flow, comparison slider, category/diet filters, presets, subtotal/GST/total arithmetic, 3D chapter turns and book shortlist buttons, horizontal reel, expanding strips, mobile menu, mobile anchor position, mobile dialog bounds, WhatsApp URL payload, broken images, local 404s, console/page errors, and horizontal overflow.

Automated axe-core WCAG 2.0 / 2.1 A & AA scans reported **zero violations** on the tested desktop and mobile states, all seven menu spreads, the open dish dialog, and the normal-motion page after reveals. Automated scanning does not replace a final manual accessibility review with production content.
