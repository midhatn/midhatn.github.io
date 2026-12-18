import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// Generates dist/sw.js with a content-derived cache version, a minimal eager precache list and
// runtime cache diagnostics. Registered only after window.load (see src/main.tsx).
const dist = path.resolve('dist');
const assetsDir = path.join(dist, 'assets');
const assetFiles = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];

// Eager precache is deliberately tiny: navigation entries + app icons + main entry JS/CSS only.
// Lazy chunks and WOFF2 fonts are cached at runtime on first actual use (cache-first handlers below).
// og-image.jpg and robots.txt are social/crawler-only and are never fetched by the service worker.
const mainAssets = assetFiles.filter((f) => f.startsWith('index-') && (f.endsWith('.js') || f.endsWith('.css'))).sort();
const icons = ['favicon.svg', 'apple-touch-icon.png'].filter((f) => fs.existsSync(path.join(dist, f)));

let indexHtml = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
// Make the main stylesheet non-render-blocking. The inline boot shell paints immediately, while the CSS
// preloads in parallel. onload swaps it to a stylesheet and raises the readiness flag consumed by
// src/perf/cssReady.ts (the preloader never unveils before the stylesheet is active); onerror lets the
// preloader recover instead of trapping the visitor. &apos; keeps this generator readable inside a JS string.
const cssLink = /<link rel="stylesheet" crossorigin href="([^"]+)">/;
if (cssLink.test(indexHtml)) {
  indexHtml = indexHtml.replace(cssLink, function (_match, href) {
    return '<link rel="preload" as="style" href="' + href + '" data-bm-main-css onload="this.onload=null;this.rel=&apos;stylesheet&apos;;window.__BM_CSS_STATE=&apos;loaded&apos;" onerror="window.__BM_CSS_STATE=&apos;error&apos;">' + '<noscript><link rel="stylesheet" href="' + href + '"></noscript>';
  });
  fs.writeFileSync(path.join(dist, 'index.html'), indexHtml);
  console.log('[build-sw] main stylesheet is non-blocking preload with FOUC readiness flag');
}

const version = 'bm-' + crypto.createHash('sha256').update(mainAssets.join('|')).update(icons.join('|')).update(indexHtml).digest('hex').slice(0, 10);
// reload: true ONLY for unhashed navigation entries. Hashed /assets/* files use default fetch caching so the
// SW reuses the HTTP cache entry (GitHub Pages max-age=600) instead of re-downloading them right after load.
const precache = [
  { url: './', reload: true },
  { url: './index.html', reload: true },
  ...icons.map((f) => ({ url: './' + f, reload: false })),
  ...mainAssets.map((f) => ({ url: './assets/' + f, reload: false })),
];

const sw = [
  '/* Bare Metal service worker — generated at build time. ES2017 syntax (no optional chaining / nullish coalescing). */',
  'var VERSION = ' + JSON.stringify(version) + ';',
  'var PRECACHE = ' + JSON.stringify(precache) + ';',
  'var PRECACHE_PREFIX = "bm-";',
  'var SW_FETCHES = [];',
  'function absolute(url) { return new URL(url, self.location.href).href; }',
  'function record(url, label, mode) { SW_FETCHES.push({ url: String(url), label: label, mode: mode || "default" }); }',
  'self.addEventListener("install", function (event) {',
  '  event.waitUntil(caches.open(VERSION).then(function (cache) {',
  '    return Promise.all(PRECACHE.map(function (entry) {',
  '      var key = absolute(entry.url);',
  '      var init = entry.reload ? { cache: "reload" } : {};',
  '      record(key, "install", init.cache || "default");',
  '      return fetch(new Request(key, init)).then(function (res) {',
  '        if (res && (res.ok || res.type === "opaque")) return cache.put(key, res.clone());',
  '        return null;',
  '      }).catch(function () { return null; });',
  '    }));',
  '  }).then(function () { return self.skipWaiting(); }));',
  '});',
  'self.addEventListener("activate", function (event) {',
  '  event.waitUntil(caches.keys().then(function (keys) {',
  '    return Promise.all(keys.map(function (key) {',
  '      if (key !== VERSION && key.indexOf(PRECACHE_PREFIX) === 0) return caches.delete(key);',
  '      return null;',
  '    }));',
  '  }).then(function () { return self.clients.claim(); }));',
  '});',
  'function isNavigation(request) {',
  '  if (request.mode === "navigate") return true;',
  '  try {',
  '    var url = new URL(request.url);',
  '    var base = new URL("./", self.location.href).pathname;',
  '    return url.origin === self.location.origin && (url.pathname === base || url.pathname === base + "index.html");',
  '  } catch (err) { return false; }',
  '}',
  'function cacheFirst(request, label) {',
  '  return caches.open(VERSION).then(function (cache) {',
  '    return cache.match(request).then(function (hit) {',
  '      if (hit) return hit;',
  '      record(request.url, label || "cacheFirst", "default");',
  '      return fetch(request).then(function (res) {',
  '        if (res && res.ok) cache.put(request, res.clone());',
  '        return res;',
  '      });',
  '    });',
  '  });',
  '}',
  'function networkFirst(request) {',
  '  return caches.open(VERSION).then(function (cache) {',
  '    record(request.url, "networkFirst", "default");',
  '    return fetch(request).then(function (res) {',
  '      if (res && res.ok) cache.put(request, res.clone());',
  '      return res;',
  '    }).catch(function () {',
  '      return cache.match(request).then(function (hit) {',
  '        if (hit) return hit;',
  '        return cache.match(absolute("./index.html"));',
  '      }).then(function (fallback) {',
  '        return fallback || Response.error();',
  '      });',
  '    });',
  '  });',
  '}',
  'function staleWhileRevalidate(request) {',
  '  return caches.open(VERSION).then(function (cache) {',
  '    return cache.match(request).then(function (hit) {',
  '      record(request.url, "staleWhileRevalidate", "default");',
  '      var network = fetch(request).then(function (res) {',
  '        if (res && res.ok) cache.put(request, res.clone());',
  '        return res;',
  '      }).catch(function () { return hit; });',
  '      return hit || network;',
  '    });',
  '  });',
  '}',
  'self.addEventListener("fetch", function (event) {',
  '  var request = event.request;',
  '  if (request.method !== "GET") return;',
  '  var url;',
  '  try { url = new URL(request.url); } catch (err) { return; }',
  '  if (url.origin !== self.location.origin) return;',
  '  if (isNavigation(request)) { event.respondWith(networkFirst(request)); return; }',
  '  if (url.pathname.indexOf("/assets/") >= 0 || url.pathname.slice(-6) === ".woff2") { event.respondWith(cacheFirst(request, "asset")); return; }',
  '  event.respondWith(staleWhileRevalidate(request));',
  '});',
  '/* Diagnostics for QA: returns every URL this SW passed to fetch() and the cache mode used. */',
  'self.addEventListener("message", function (event) {',
  '  var data = event.data;',
  '  if (!data || data.type !== "bm-sw-stats") return;',
  '  var reply = { type: "bm-sw-stats", version: VERSION, fetches: SW_FETCHES.slice() };',
  '  if (event.ports && event.ports[0]) event.ports[0].postMessage(reply);',
  '  else if (event.source && event.source.postMessage) event.source.postMessage(reply);',
  '});',
  ''
].join('\n');
fs.writeFileSync(path.join(dist, 'sw.js'), sw);
console.log('[build-sw] wrote dist/sw.js', version, '(' + precache.length + ' precached entries:' + precache.map((p) => p.url).join(', ') + ')');
