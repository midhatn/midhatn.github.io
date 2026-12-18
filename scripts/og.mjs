import { chromium } from 'playwright-core';
import fs from 'node:fs';
const siteSrc = fs.readFileSync('src/data/site.ts', 'utf8');
const NAME = siteSrc.match(/name: '([^']+)'/)[1];
const SITE = siteSrc.match(/url: '([^']+)'/)[1];
const GH = siteSrc.match(/href: '([^']+)', short: 'GH'/)[1];
const XURL = siteSrc.match(/href: '([^']+)', short: 'X'/)[1];
const b64 = (p) => fs.readFileSync(p).toString('base64');
const archivo = b64('node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2');
const serif = b64('node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2');
const mono = b64('node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2');
const html = `<!doctype html><html><head><style>
@font-face{font-family:'Archivo';src:url(data:font/woff2;base64,${archivo}) format('woff2');font-weight:100 900;font-stretch:62% 125%;font-style:normal;font-display:block}
@font-face{font-family:'Instrument';src:url(data:font/woff2;base64,${serif}) format('woff2');font-weight:400;font-style:italic;font-display:block}
@font-face{font-family:'JBMono';src:url(data:font/woff2;base64,${mono}) format('woff2');font-weight:100 800;font-display:block}
*{box-sizing:border-box}
html,body{margin:0;background:#05080b;width:1200px;height:630px;overflow:hidden}
.card{position:relative;width:1200px;height:630px;overflow:hidden;background:#05080b;color:#f1ede4;font-family:'Archivo',sans-serif;padding:42px 52px 34px;display:flex;flex-direction:column;justify-content:space-between}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(241,237,228,.055) 1px,transparent 1px),linear-gradient(90deg,rgba(241,237,228,.055) 1px,transparent 1px);background-size:72px 72px;-webkit-mask-image:radial-gradient(ellipse 82% 100% at 70% 50%,#000,transparent 82%)}
.g1{position:absolute;right:-8%;top:-55%;width:760px;height:760px;background:radial-gradient(circle,rgba(127,233,255,.3),transparent 62%);filter:blur(16px)}
.g2{position:absolute;left:-10%;bottom:-75%;width:700px;height:700px;background:radial-gradient(circle,rgba(244,199,123,.22),transparent 64%)}
.top{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;font-family:'JBMono',monospace;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#b8c1c9}
.top b{color:#f1ede4;font-weight:500}.dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#7fe9ff;margin-right:9px;box-shadow:0 0 14px #7fe9ff}
.mid{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:24px;margin-top:8px}
h1{margin:0;font-weight:800;font-stretch:121%;font-size:139px;line-height:.79;letter-spacing:-.055em;text-transform:uppercase;text-shadow:0 16px 70px rgba(5,8,11,.6)}
h1 em{display:block;font-family:'Instrument',serif;font-style:italic;font-weight:400;text-transform:none;font-size:.76em;line-height:.84;color:#f4c77b;letter-spacing:-.025em;margin-left:.075em;margin-top:.015em;text-shadow:0 0 70px rgba(244,199,123,.25)}
.tagline{font-family:'JBMono',monospace;font-size:11px;letter-spacing:.15em;text-transform:uppercase;color:#b8c1c9;margin-top:26px;line-height:2.05}
.tagline b{color:#7fe9ff;font-weight:500}.tagline i{color:#f4c77b;font-style:normal}
.right{position:relative;flex:none;width:350px;height:330px;margin-right:8px}
.rings{position:absolute;inset:2px;border-radius:50%;border:1px solid rgba(127,233,255,.34)}
.rings:before{content:'';position:absolute;inset:36px;border-radius:50%;border:1px dashed rgba(244,199,123,.42)}
.rings:after{content:'';position:absolute;inset:82px;border-radius:50%;border:1px solid rgba(127,233,255,.22)}
.mn{position:absolute;inset:0;display:grid;place-items:center;font-weight:800;font-stretch:118%;font-size:128px;letter-spacing:-.06em;color:rgba(241,237,228,.055)}
.chip{position:absolute;left:50%;top:50%;width:154px;height:154px;margin:-77px 0 0 -77px;border-radius:28px;border:1px solid rgba(244,199,123,.78);background:linear-gradient(145deg,#172a35,#070d12);box-shadow:0 0 58px rgba(127,233,255,.3),0 28px 60px rgba(0,0,0,.65),inset 0 0 0 8px rgba(244,199,123,.06);display:flex;flex-direction:column;align-items:center;justify-content:center;transform:rotate(-8deg)}
.chip b{font-weight:800;font-stretch:120%;font-size:52px;letter-spacing:-.05em;color:#f4c77b;line-height:1}
.chip span{font-family:'JBMono',monospace;font-size:8px;letter-spacing:.22em;color:#7fe9ff;margin-top:6px}
.chip:before,.chip:after{content:'';position:absolute;width:19px;height:19px;border:2px solid #7fe9ff}
.chip:before{left:-8px;top:-8px;border-right:0;border-bottom:0}.chip:after{right:-8px;bottom:-8px;border-left:0;border-top:0}
.tick{position:absolute;font-family:'JBMono',monospace;font-size:8.5px;letter-spacing:.18em;color:#9aa6b0;text-transform:uppercase}
.t1{left:12px;top:6px}.t2{right:12px;top:6px}.t3{left:12px;bottom:6px}.t4{right:12px;bottom:6px}
.foot{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(241,237,228,.15);padding-top:15px;font-family:'JBMono',monospace;font-size:9.5px;letter-spacing:.13em;text-transform:uppercase;color:#8e99a3}
.foot b{color:#f4c77b;font-weight:500}
</style></head><body><div class="card"><div class="grid"></div><div class="g1"></div><div class="g2"></div>
<div class="top"><span><span class="dot"></span><b>${NAME.toUpperCase()}</b> &nbsp;—&nbsp; BARE METAL</span><span>PORTFOLIO / 2026</span></div>
<div class="mid"><div><h1>Bare<br/>Metal<br/><em>intelligence.</em></h1><div class="tagline"><b>HAND-ASSEMBLED</b> INFERENCE &nbsp;·&nbsp; ON-DEVICE NPUs<br/><b>POST-QUANTUM</b> CRYPTO &nbsp;·&nbsp; <i>LEAN 4</i> PROOFS</div></div><div class="right"><div class="mn">MN</div><div class="rings"></div><div class="chip"><b>MN</b><span>26</span></div><span class="tick t1">SILICON / 01</span><span class="tick t2">FIG. 01 — CORE</span><span class="tick t3">BARE METAL</span><span class="tick t4">REV 26</span></div></div>
<div class="foot"><span>${SITE.replace('https://', '')} &nbsp;/&nbsp; ${GH.replace('https://', '')} &nbsp;/&nbsp; ${XURL.replace('https://', '')}</span><span>FROM <b>SILICON</b> TO SIGNAL</span></div>
</div></body></html>`;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/home/ws2/.local/bin/chromium', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(350);
await page.screenshot({ path: 'public/og-image.jpg' });
await browser.close();
console.log('OG card generated for', NAME, SITE);
