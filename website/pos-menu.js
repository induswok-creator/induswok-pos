/* Indus Wok — read-only live POS menu bridge (dependency-free).
 *
 * Reads the SAME public POS document used by customer-order.html and
 * menu-editor.html, using Firestore's REST endpoint (no SDK weight, no writes).
 *
 * Privacy: the POS document also contains operational data. This bridge parses
 * the JSON string in memory, copies ONLY `menu` (and numeric menuVersion / rev),
 * immediately drops all other fields, and persists nothing to storage.
 *
 * Overrides (set before this script):
 *   window.INDUSWOK_LIVE_MENU = false          → disable network sync
 *   window.INDUSWOK_FIREBASE / IW_FIREBASE_CONFIG → { apiKey, projectId, docPath }
 *   window.INDUSWOK_LIVE_MENU_URL              → custom https JSON endpoint
 */
(function () {
  'use strict';

  const DEFAULT_CONFIG = {
    // Public browser config mirrored from ../firebase-config.js (already shipped to every POS / QR client).
    apiKey: 'AIzaSyA9_tfiGyoXooRrw5rr1P6nHih9_AOkZMg',
    projectId: 'indus-wok-pos-2026',
    docPath: 'pos/induswok-default'
  };
  const POLL_MS = 120000;
  const MIN_REFRESH_GAP_MS = 30000;
  const STALE_ON_FOCUS_MS = 45000;
  const TIMEOUT_MS = 9000;

  const configured = window.INDUSWOK_FIREBASE || window.IW_FIREBASE_CONFIG || {};
  const config = {
    apiKey: String(configured.apiKey || DEFAULT_CONFIG.apiKey || '').trim(),
    projectId: String(configured.projectId || DEFAULT_CONFIG.projectId || '').trim(),
    docPath: String(configured.docPath || DEFAULT_CONFIG.docPath || 'pos/induswok-default').trim()
  };

  const status = {
    state: 'connecting',
    reason: 'initial',
    source: window.IW_POS_MENU_SNAPSHOT?.source || 'snapshot',
    count: window.IW_SITE_DATA?.stats?.total || 0,
    categories: window.IW_SITE_DATA?.stats?.categories || 0,
    menuVersion: null,
    rev: null,
    syncedAt: null,
    attempts: 0
  };
  let lastFingerprint = '';
  let inFlight = false;
  let lastAttemptAt = 0;
  let pollTimer = 0;

  function emit(name, detail) {
    document.dispatchEvent(new CustomEvent(name, { detail }));
  }

  function setStatus(patch) {
    Object.assign(status, patch);
    emit('iw:menu-status', { ...status });
  }

  function endpointUrl() {
    if (window.INDUSWOK_LIVE_MENU_URL) {
      try {
        const custom = new URL(String(window.INDUSWOK_LIVE_MENU_URL), window.location.href);
        if (custom.protocol === 'https:' || (custom.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(custom.hostname))) return custom.href;
      } catch (_) { /* fall through to Firestore */ }
      return '';
    }
    if (!/^[a-z0-9-]+$/.test(config.projectId) || !config.apiKey) return '';
    const segments = config.docPath.split('/').filter(Boolean);
    if (segments.length < 2 || segments.length % 2 !== 0) return '';
    const docPath = segments.map(encodeURIComponent).join('/');
    return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(config.projectId)}/databases/(default)/documents/${docPath}?key=${encodeURIComponent(config.apiKey)}`;
  }

  /* Extract ONLY menu rows + revision numbers; discard everything else. */
  function extractMenuOnly(input) {
    let parsed = typeof input === 'string' ? JSON.parse(input) : input;
    if (parsed && parsed.fields && parsed.fields.data && typeof parsed.fields.data.stringValue === 'string') {
      const docRev = Number(parsed.fields.rev?.integerValue ?? parsed.fields.rev?.doubleValue ?? 0) || 0;
      const inner = JSON.parse(parsed.fields.data.stringValue);
      parsed = null;
      const menu = Array.isArray(inner && inner.menu) ? inner.menu : null;
      const menuVersion = Number(inner && inner.menuVersion);
      const rev = Math.max(docRev, Number(inner && inner.rev) || 0);
      inner && (inner.menu = null);
      return { menu, menuVersion: Number.isFinite(menuVersion) ? menuVersion : null, rev: rev || null };
    }
    const menu = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.menu) ? parsed.menu : null);
    const menuVersion = parsed && !Array.isArray(parsed) ? Number(parsed.menuVersion) : NaN;
    const rev = parsed && !Array.isArray(parsed) ? Number(parsed.rev) : NaN;
    return {
      menu,
      menuVersion: Number.isFinite(menuVersion) ? menuVersion : null,
      rev: Number.isFinite(rev) && rev > 0 ? rev : null
    };
  }

  function applyExtracted(extracted, meta = {}) {
    if (!extracted || !Array.isArray(extracted.menu) || !extracted.menu.length || typeof window.IW_BUILD_MENU_VIEW !== 'function') {
      return { ok: false, reason: 'empty-menu' };
    }
    const view = window.IW_BUILD_MENU_VIEW(extracted.menu);
    if (!view.allDishes.length) return { ok: false, reason: 'invalid-rows' };

    const fingerprint = JSON.stringify(view.allDishes.map((d) => [d.posId || d.name, d.name, d.cat, d.sub, d.price, d.half, d.halfAvailable, d.diet, d.outOfStock]));
    const changed = fingerprint !== lastFingerprint;
    const now = new Date().toISOString();
    if (changed) {
      lastFingerprint = fingerprint;
      const detail = {
        view,
        meta: {
          source: meta.source || 'live-pos',
          menuVersion: extracted.menuVersion,
          rev: extracted.rev,
          syncedAt: now,
          appliedAt: status.syncedAt ? now : null
        }
      };
      window.__IW_LIVE_MENU_PAYLOAD = detail;
      emit('iw:pos-menu', detail);
    }
    setStatus({
      state: 'live',
      reason: changed ? 'updated' : 'unchanged',
      source: meta.source || 'live-pos',
      count: view.stats.total,
      categories: view.stats.categories,
      menuVersion: extracted.menuVersion,
      rev: extracted.rev,
      syncedAt: now
    });
    return { ok: true, changed, stats: view.stats };
  }

  function applyRaw(input, meta = {}) {
    try {
      return applyExtracted(extractMenuOnly(input), meta);
    } catch (_) {
      return { ok: false, reason: 'parse-error' };
    }
  }

  async function refresh(options = {}) {
    if (window.INDUSWOK_LIVE_MENU === false) {
      setStatus({ state: 'disabled', reason: 'opt-out' });
      return { ok: false, reason: 'disabled' };
    }
    if (typeof window.fetch !== 'function') {
      setStatus({ state: 'fallback', reason: 'no-fetch' });
      return { ok: false, reason: 'no-fetch' };
    }
    if (navigator.onLine === false && !window.INDUSWOK_LIVE_MENU_URL) {
      setStatus({ state: 'offline', reason: 'browser-offline' });
      return { ok: false, reason: 'browser-offline' };
    }
    const url = endpointUrl();
    if (!url) {
      setStatus({ state: 'fallback', reason: 'bad-config' });
      return { ok: false, reason: 'bad-config' };
    }
    const now = Date.now();
    if (inFlight) return { ok: false, reason: 'in-flight' };
    if (!options.force && now - lastAttemptAt < MIN_REFRESH_GAP_MS && status.attempts > 0) {
      return { ok: false, reason: 'throttled' };
    }
    inFlight = true;
    lastAttemptAt = now;
    status.attempts += 1;
    if (status.state !== 'live') setStatus({ state: 'connecting', reason: 'fetching' });

    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = window.setTimeout(() => ctrl?.abort(), TIMEOUT_MS);
    try {
      const res = await window.fetch(url, {
        method: 'GET',
        cache: 'no-store',
        credentials: 'omit',
        headers: { Accept: 'application/json' },
        signal: ctrl?.signal
      });
      if (!res.ok) {
        const reason = `http-${res.status}`;
        setStatus({ state: status.state === 'live' ? 'live' : 'fallback', reason });
        return { ok: false, reason };
      }
      const json = await res.json();
      const result = applyRaw(json, { source: 'live-pos' });
      if (!result.ok) {
        setStatus({ state: status.state === 'live' ? 'live' : 'fallback', reason: result.reason });
      }
      return result;
    } catch (err) {
      const reason = err && err.name === 'AbortError' ? 'timeout' : 'network-or-cors';
      setStatus({ state: status.state === 'live' ? 'live' : 'fallback', reason });
      return { ok: false, reason };
    } finally {
      window.clearTimeout(timer);
      inFlight = false;
    }
  }

  window.IW_POS_MENU = {
    status,
    refresh,
    applyRaw,
    applyExtracted,
    endpointConfigured: () => !!endpointUrl()
  };

  if (window.INDUSWOK_LIVE_MENU === false) {
    setStatus({ state: 'disabled', reason: 'opt-out' });
    return;
  }
  setStatus({ state: 'connecting', reason: 'scheduled' });

  // First fetch runs right after initial paint; static snapshot renders immediately.
  window.setTimeout(() => { refresh(); }, 80);
  pollTimer = window.setInterval(() => {
    if (!document.hidden) refresh();
  }, POLL_MS);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && (!status.syncedAt || Date.now() - Date.parse(status.syncedAt) > STALE_ON_FOCUS_MS)) refresh();
  });
  window.addEventListener('focus', () => {
    if (!status.syncedAt || Date.now() - Date.parse(status.syncedAt) > STALE_ON_FOCUS_MS) refresh();
  });
  window.addEventListener('online', () => { refresh({ force: true }); });
  window.addEventListener('pagehide', () => { window.clearInterval(pollTimer); }, { once: true });
})();
