#!/usr/bin/env node
/* Build website/menu-snapshot.js from an Indus Wok POS menu export.
 *
 * Usage:
 *   node website/tools/sync-pos-menu.mjs path/to/indus-wok-menu.csv
 *   node website/tools/sync-pos-menu.mjs path/to/menu.json
 *   node website/tools/sync-pos-menu.mjs --from-pos-seed [path/to/index.html]
 *
 * Accepted inputs:
 *   - POS Menu Manager CSV: Category,Subcategory,Item,Full,Half,Veg
 *     (optional columns: ID, OutOfStock / SoldOut, QrHalf)
 *   - JSON: an array of POS menu rows, { menu: [...] } (e.g. a POS backup), or a
 *     Firestore REST document { fields: { data: { stringValue: "{...}" } } }.
 *
 * Privacy: ONLY id, cat, sub, name, full/price, half, veg, outOfStock and qrHalf
 * are copied. Bills, customers, users, pins, settings, API keys and all other
 * fields are discarded even if a full POS backup is supplied.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const MODEL = require('../menu-model.js');
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_OUT = path.resolve(__dirname, '..', 'menu-snapshot.js');

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const src = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(cell); cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(cell); cell = '';
      if (row.some((c) => String(c).trim() !== '')) rows.push(row);
      row = [];
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some((c) => String(c).trim() !== '')) rows.push(row);
  if (rows.length < 2) return [];

  const normHeader = (h) => String(h || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  const headers = rows[0].map(normHeader);
  const col = (names) => headers.findIndex((h) => names.includes(h));
  const ix = {
    cat: col(['category', 'cat']),
    sub: col(['subcategory', 'sub', 'subcat']),
    name: col(['item', 'itemname', 'name', 'dish']),
    full: col(['full', 'fullprice', 'price', 'rate']),
    half: col(['half', 'halfprice']),
    veg: col(['veg', 'type', 'diet', 'vegnonveg']),
    id: col(['id', 'itemid']),
    out: col(['outofstock', 'soldout', 'oos']),
    qrHalf: col(['qrhalf', 'allowhalf', 'halfqr'])
  };
  if (ix.name < 0) throw new Error('CSV needs an Item / Name column');
  const bool = (v) => /^(1|true|yes|y|sold\s?out|out)$/i.test(String(v || '').trim());
  return rows.slice(1).map((r) => {
    const get = (k) => (ix[k] >= 0 ? r[ix[k]] : '');
    const typeRaw = String(get('veg') || 'veg').trim().toLowerCase();
    const qrRaw = String(get('qrHalf') || '').trim();
    return {
      id: String(get('id') || '').trim() || undefined,
      cat: String(get('cat') || 'Other').trim() || 'Other',
      sub: String(get('sub') || '').trim(),
      name: String(get('name') || '').trim(),
      full: Number(String(get('full') || '0').replace(/[₹,\s]/g, '')) || 0,
      half: Number(String(get('half') || '0').replace(/[₹,\s]/g, '')) || 0,
      veg: typeRaw.includes('non') ? 'nonveg' : 'veg',
      outOfStock: bool(get('out')),
      ...(qrRaw ? { qrHalf: bool(qrRaw) } : {})
    };
  });
}

export function rowsFromJson(input) {
  let obj = input;
  if (typeof obj === 'string') obj = JSON.parse(obj);
  // Firestore REST document wrapper — extract only the menu array, drop the rest.
  if (obj && obj.fields && obj.fields.data && typeof obj.fields.data.stringValue === 'string') {
    const inner = JSON.parse(obj.fields.data.stringValue);
    obj = null;
    return Array.isArray(inner && inner.menu) ? inner.menu : [];
  }
  if (Array.isArray(obj)) return obj;
  if (obj && Array.isArray(obj.menu)) return obj.menu;
  if (obj && obj.data && typeof obj.data === 'string') {
    const inner = JSON.parse(obj.data);
    return Array.isArray(inner && inner.menu) ? inner.menu : [];
  }
  throw new Error('JSON must be a menu array, { menu: [...] }, or Firestore POS document');
}

export function rowsFromPosSeed(html) {
  const src = String(html || '');
  const start = src.indexOf('function seed(){');
  const end = src.indexOf('const tables=[]', start);
  if (start < 0 || end < 0) throw new Error('Could not locate POS seed() menu in index.html');
  const block = src.slice(start, end);
  const re = /^a\("((?:[^"\\]|\\.)*)","((?:[^"\\]|\\.)*)","((?:[^"\\]|\\.)*)",(\d+(?:\.\d+)?),(\d+(?:\.\d+)?),"(veg|nonveg)"\);/gm;
  const unesc = (s) => s.replace(/\\(["\\])/g, '$1');
  const rows = [];
  let m;
  while ((m = re.exec(block))) {
    rows.push({ cat: unesc(m[1]), sub: unesc(m[2]), name: unesc(m[3]), full: +m[4], half: +m[5], veg: m[6] });
  }
  if (!rows.length) throw new Error('No menu rows found in POS seed()');
  return rows;
}

export function whitelistRows(rows) {
  const seen = new Map();
  return (Array.isArray(rows) ? rows : []).filter((r) => r && typeof r === 'object').map((r) => {
    const name = String(r.name || '').trim().replace(/\s+/g, ' ');
    const full = Number(r.full !== undefined && r.full !== '' && Number(r.full) > 0 ? r.full : r.price) || 0;
    const half = Number(r.half) > 0 ? Number(r.half) : 0;
    let id = String(r.id || '').trim();
    if (!id) {
      const base = `pos-${MODEL.slugify(name)}`;
      const n = (seen.get(base) || 0) + 1;
      seen.set(base, n);
      id = n > 1 ? `${base}-${n}` : base;
    }
    const out = {
      id,
      cat: String(r.cat || 'Other').trim() || 'Other',
      sub: String(r.sub || '').trim(),
      name,
      full: Math.round(full * 100) / 100,
      half: Math.round(half * 100) / 100,
      veg: String(r.veg || 'veg').toLowerCase().includes('non') ? 'nonveg' : 'veg'
    };
    if (r.outOfStock) out.outOfStock = true;
    if (r.qrHalf !== undefined) out.qrHalf = !!r.qrHalf;
    return out;
  }).filter((r) => r.name && r.full > 0);
}

export function renderSnapshotModule(rows, meta = {}) {
  const clean = whitelistRows(rows);
  if (!clean.length) throw new Error('No valid menu rows with a name and positive full price');
  const payload = {
    version: 1,
    source: meta.source || 'pos-export',
    note: meta.note || 'Static fallback only. website/pos-menu.js replaces this with the live read-only POS menu when reachable.',
    generatedAt: meta.generatedAt || new Date().toISOString(),
    menu: clean
  };
  return `/* Auto-generated by website/tools/sync-pos-menu.mjs — menu fields only.\n * Source: ${String(payload.source).replace(/[\r\n*]/g, ' ')}\n * Contains ${clean.length} POS menu rows. No bills, customers, users or settings.\n */\nwindow.IW_POS_MENU_SNAPSHOT = ${JSON.stringify(payload, null, 2)};\n`;
}

function isMain() {
  return process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}

if (isMain()) {
  const args = process.argv.slice(2);
  let outPath = DEFAULT_OUT;
  const positional = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--out') { outPath = path.resolve(args[++i]); }
    else positional.push(args[i]);
  }
  try {
    let rows;
    let source;
    let note;
    if (positional[0] === '--from-pos-seed') {
      const posPath = path.resolve(positional[1] || path.resolve(__dirname, '..', '..', 'index.html'));
      rows = rowsFromPosSeed(fs.readFileSync(posPath, 'utf8'));
      source = 'pos-base-seed';
      note = 'Base POS seed menu (offline placeholder only). Export indus-wok-menu.csv from POS Menu Manager and run sync-pos-menu.mjs to bake the exact cloud menu snapshot; live visitors receive the live POS menu automatically.';
    } else {
      if (!positional[0]) {
        console.error('Usage: node website/tools/sync-pos-menu.mjs <menu.csv|menu.json> [--out website/menu-snapshot.js]\n       node website/tools/sync-pos-menu.mjs --from-pos-seed [index.html]');
        process.exit(2);
      }
      const inputPath = path.resolve(positional[0]);
      const text = fs.readFileSync(inputPath, 'utf8');
      if (/\.csv$/i.test(inputPath)) {
        rows = parseCsv(text);
        source = 'pos-csv-export';
      } else {
        rows = rowsFromJson(text);
        source = 'pos-json-export';
      }
      note = `Imported from ${path.basename(inputPath).replace(/[\r\n]/g, ' ')} (menu fields only). Live POS sync still refreshes prices and stock in the browser.`;
    }
    const clean = whitelistRows(rows);
    const js = renderSnapshotModule(clean, { source, note });
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, js);
    const counts = {};
    clean.forEach((r) => { counts[r.cat] = (counts[r.cat] || 0) + 1; });
    console.log(`Wrote ${clean.length} menu rows (${Object.keys(counts).length} categories) → ${path.relative(process.cwd(), outPath)}`);
    Object.entries(counts).forEach(([cat, n]) => console.log(`  ${cat}: ${n}`));
  } catch (err) {
    console.error(`Menu import failed: ${err.message}`);
    process.exit(1);
  }
}
