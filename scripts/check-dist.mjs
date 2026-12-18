import fs from 'node:fs';
import path from 'node:path';

// Lightweight post-build gate: the shipped JS (including the generated service worker)
// must stay ES2017-clean for older Smart-TV browsers. Uses only syntax that would fail
// to parse before ES2020/ES2021.
const dist = path.resolve('dist');
const assets = path.join(dist, 'assets');
const files = [
  ...fs.existsSync(assets) ? fs.readdirSync(assets).filter((f) => f.endsWith('.js')).map((f) => path.join(assets, f)) : [],
  path.join(dist, 'sw.js'),
];
const rules = [
  ['optional chaining', /\?\.[A-Za-z_$(\[]/g],
  ['nullish coalescing', /\?\?/g],
  ['logical assignment ||=', /\|\|=/g],
  ['logical assignment &&=', /&&=/g],
  ['Object.hasOwn', /Object\.hasOwn/g],
  ['top-level await', /^\s*await\s/m],
];
let failures = 0;
for (const file of files) {
  if (!fs.existsSync(file)) { console.error('[check-dist] missing', file); failures++; continue; }
  const src = fs.readFileSync(file, 'utf8');
  for (const [name, re] of rules) {
    re.lastIndex = 0;
    const m = re.exec(src);
    if (m) {
      console.error('[check-dist] ' + name + ' in ' + path.basename(file) + ' at ' + m.index + ': ' + JSON.stringify(src.slice(Math.max(0, m.index - 40), m.index + 40)));
      failures++;
    }
  }
}
const sw = path.join(dist, 'sw.js');
if (!fs.existsSync(sw) || !fs.readFileSync(sw, 'utf8').includes('var VERSION = "bm-')) { console.error('[check-dist] missing/invalid dist/sw.js'); failures++; }
if (failures) { console.error('[check-dist] FAILED (' + failures + ')'); process.exit(1); }
console.log('[check-dist] OK — ' + files.length + ' JS files + sw.js are ES2017-clean; sw.js present');
