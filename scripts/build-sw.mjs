import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// Generates dist/sw.js with a content-derived cache version and a precache list of
// the hashed production assets. Registered only after window.load (see src/main.tsx).
const dist = path.resolve('dist');
const assetsDir = path.join(dist, 'assets');
const assetFiles = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];
const hashed = assetFiles.filter((f) => f.endsWith('.woff2') || (f.startsWith('index-') && (f.endsWith('.js') || f.endsWith('.css')))).sort();
const misc = ['favicon.svg', 'apple-touch-icon.png', 'og-image.jpg', 'robots.txt'].filter((f) => fs.existsSync(path.join(dist, f)));
let indexHtml = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
// Make the main stylesheet non-render-blocking: the inline boot shell paints on the first RTT,
// while CSS (22 KB gz) preloads in parallel and the deferred module bundle hydrates the app.
const cssLink = /<link rel="stylesheet" crossorigin href="([^"]+)">/;
if (cssLink.test(indexHtml)) {
  indexHtml = indexHtml.replace(cssLink, "<link rel=\"preload\" as=\"style\" href=\"$1\" onload=\"this.onload=null;this.rel='stylesheet'\"><noscript><link rel=\"stylesheet\" href=\"$1\"></noscript>");
  fs.writeFileSync(path.join(dist, 'index.html'), indexHtml);
  console.log('[build-sw] main stylesheet set to non-blocking preload');
}
const version = 'bm-' + crypto.createHash('sha256').update(hashed.join('|')).update(indexHtml).digest('hex').slice(0, 10);
const precache = ['./', './index.html', ...hashed.map((f) => './assets/' + f), ...misc.map((f) => './' + f)];

const sw = [
  '/* Bare Metal service worker — generated at build time. ES2017 syntax (no optional chaining / nullish coalescing). */',
  'var VERSION = ' + JSON.stringify(version) + ';',
  'var PRECACHE = ' + JSON.stringify(precache) + ';',
  'var PRECACHE_PREFIX = "bm-";',
  'function absolute(url) { return new URL(url, self.location.href).href; }',
  'self.addEventListener("install", function (event) {',
  '  event.waitUntil(caches.open(VERSION).then(function (cache) {',
  '    return Promise.all(PRECACHE.map(function (url) {',
  '      var req = new Request(absolute(url), { cache: "reload" });',
  '      return fetch(req).then(function (res) {',
  '        if (res && (res.ok || res.type === "opaque")) return cache.put(req, res);',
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
  'function cacheFirst(request) {',
  '  return caches.open(VERSION).then(function (cache) {',
  '    return cache.match(request).then(function (hit) {',
  '      if (hit) return hit;',
  '      return fetch(request).then(function (res) {',
  '        if (res && res.ok) cache.put(request, res.clone());',
  '        return res;',
  '      });',
  '    });',
  '  });',
  '}',
  'function networkFirst(request) {',
  '  return caches.open(VERSION).then(function (cache) {',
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
  '  if (url.pathname.indexOf("/assets/") >= 0 || url.pathname.slice(-6) === ".woff2") { event.respondWith(cacheFirst(request)); return; }',
  '  event.respondWith(staleWhileRevalidate(request));',
  '});',
  ''
].join('\n');
fs.writeFileSync(path.join(dist, 'sw.js'), sw);
console.log('[build-sw] wrote dist/sw.js', version, '(' + precache.length + ' precached files)');
