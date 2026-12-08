// Tell IndexNow (Bing, Yandex and others; Bing feeds Yahoo) about the site's pages.
// Run after a deploy is live: `node tools/indexnow.mjs` (every URL in sitemap.xml)
// or `node tools/indexnow.mjs /guides/some-page.html ...` (just those paths).
// The key file at the site root proves we own the host; it is public by design.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const host = 'accretioncompute.com';
const keyFile = readdirSync(root).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) throw new Error('No IndexNow key file (32 hex chars + .txt) at the site root');
const key = keyFile.slice(0, -4);

const args = process.argv.slice(2);
const urlList = args.length
  ? args.map((p) => (p.startsWith('http') ? p : `https://${host}${p.startsWith('/') ? '' : '/'}${p}`))
  : [...readFileSync(join(root, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key, keyLocation: `https://${host}/${keyFile}`, urlList }),
});
console.log(`IndexNow: sent ${urlList.length} URL(s), HTTP ${res.status} ${res.statusText}`);
if (res.status >= 400) console.log(await res.text());
