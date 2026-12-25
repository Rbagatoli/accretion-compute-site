// Forwarding day only: tells Bing and the others that accreoncompute.com is now the address to list.
// Run after the live site shows its own canonicals: node tools/accreon/build.mjs && node tools/accreon/indexnow.mjs
// Stops while brand.searchAddress is still the old address (then the main site's tools/indexnow.mjs is the right one).
import { readFileSync, readdirSync } from 'node:fs';
import { brand } from './brand.mjs';

if (brand.searchAddress !== brand.domain) { console.error(`Search engines still list ${brand.searchAddress}. Nothing sent.`); process.exit(1); }
const dist = new URL('./dist/', import.meta.url), keyFile = readdirSync(dist).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
const urlList = [...readFileSync(new URL('sitemap.xml', dist), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const other = urlList.filter((u) => !u.startsWith(`https://${brand.domain}/`));
if (!keyFile || !urlList.length || other.length) { console.error('Key file or sitemap is not right. Nothing sent.', other.slice(0, 3)); process.exit(1); }
if (process.argv.includes('--dry')) { console.log(`would send ${urlList.length} addresses of ${brand.domain}`); process.exit(0); }
const r = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: brand.domain, key: keyFile.slice(0, -4), keyLocation: `https://${brand.domain}/${keyFile}`, urlList })
});
console.log(`IndexNow: sent ${urlList.length} addresses, HTTP ${r.status} ${r.statusText}`);
