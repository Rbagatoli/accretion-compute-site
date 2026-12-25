// Builds the accreoncompute.com version of the site into tools/accreon/dist, from the finished pages of the main site.
// Run: node tools/accreon/build.mjs        (Cloudflare Pages runs the same command for the second project)
//
// Nothing is written twice: pages, styles, scripts, films and pictures all come from the main site as committed. This step
//   1. changes the name, the web and email address and the logo files (brand.mjs says to what),
//   2. adds the files that have the name drawn into them: logos, share images, sizing PDFs (tools/accreon/assets, sizings),
//   3. points search engines at one of the two addresses (brand.searchAddress),
//   4. checks the result and stops with an error when the old name, a dead link or an out-of-date copy is found.
// So a page fix is made once, in src/, built with node tools/build.mjs, and reaches both sites with the same push.

import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, linkSync, copyFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brand as B } from './brand.mjs';

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..', '..'), out = join(here, 'dist');
const F = B.from, own = B.searchAddress === B.domain;           // own: the new address is the one search engines list
const problems = [], stop = (m) => problems.push(m);
const rx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const sha = (b) => createHash('sha256').update(b).digest('hex');
const read = (p) => readFileSync(p, 'utf8');
if (!own && B.searchAddress !== F.domain) throw new Error('brand.searchAddress must be one of the two addresses');

// ---------- 1. what the main site publishes ----------
const walk = (d) => readdirSync(join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(posix.join(d, e.name)) : [posix.join(d, e.name)]));
let files;
try { files = execFileSync('git', ['ls-files', '-z', '--', ':/'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0').filter(Boolean); } catch { files = []; }
if (!files.length) files = [...readdirSync(root).filter((f) => statSync(join(root, f)).isFile()), ...['assets', 'guides', 'sizings'].flatMap(walk)];
const PUBLIC = /^(assets|guides|sizings)\/.+|^[^/]+\.(html|css|js|png|ico|webmanifest)$|^(robots|llms|[0-9a-f]{32})\.txt$|^sitemap\.xml$|^_(headers|routes\.json|redirects)$/;
files = files.filter((f) => PUBLIC.test(f) && f !== 'sizings/keep.json' && existsSync(join(root, f)));
const drawn = (f) => f.startsWith(`assets/logos/${F.logoFiles}`) || f === 'assets/og-image.png' || /^assets\/og\/.+\.png$/.test(f) || /^sizings\/.+\.pdf$/.test(f);

// ---------- 2. the name, the addresses, the logo files ----------
const RULES = [
  [new RegExp(rx(F.domain.replace(/\.com$/, '')) + '(?=\\\\?\\.com)', 'g'), B.domain.replace(/\.com$/, '')],
  [new RegExp(rx(F.pagesProject) + '(?=\\.pages\\.dev)', 'g'), B.pagesProject],
  [new RegExp(rx(F.logoFiles) + '(?=horizontal|stacked|wordmark|symbol|email-signature)', 'g'), B.logoFiles],
  [new RegExp(F.name.replace(' ', '(\\s+|&nbsp;|%20|\\+|-)'), 'g'), (_, gap) => B.name.replace(' ', gap)],
  [new RegExp(`\\b${F.word}\\b(?! (?:disk|black hole))`, 'g'), B.name]
];
const swap = (s) => RULES.reduce((t, [a, b]) => t.replace(a, b), s);
const once = (s, a, b, where) => { const n = s.split(a).length - 1; if (n !== 1) stop(`${where}: expected once, found ${n} times: ${String(a).slice(0, 70)}`); return s.replace(a, () => b); };
const only = (s, re, b, where) => { const n = (s.match(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')) || []).length; if (n !== 1) stop(`${where}: expected one ${re}, found ${n}`); return s.replace(re, b); };
const edited = new Set();

function page(f, s) {
  s = swap(s);
  for (const e of B.edits) if (e.page === f) { s = once(s, e.find, e.put, f); edited.add(e); }
  // the forward from the old github.io copy belongs to the main site only
  s = only(s, /^[ \t]*<script>\/\* the old github\.io copy forwards[^\n]*<\/script>\n/m, '', f);
  for (const k of ['wordmark', 'horizontal']) s = s.replaceAll(`width="${F[k][0]}" height="${F[k][1]}"`, `width="${Math.round(B[k][0])}" height="${B[k][1]}"`);
  // One address per page for search engines. A page that is kept out of search anyway (noindex) gets no canonical:
  // the two signals would contradict each other.
  const canon = new RegExp(`^[ \\t]*<link rel="canonical" href="https://${rx(B.domain)}/([^"]*)">\\n`, 'm');
  if (/<meta name="robots" content="noindex">/.test(s)) s = only(s, canon, '', f);
  else s = only(s, canon, (_, p) => `  <link rel="canonical" href="https://${B.searchAddress}/${p}">\n`, f);
  if (B.formerlyLine) s = only(s, /<p class="foot-legal">([^<]*)<\/p>/, (_, t) => `<p class="foot-legal">${t}<br>Formerly ${F.name}.</p>`, f);
  return s;
}
function text(f, s) {
  if (f.endsWith('.html')) return page(f, s);
  s = swap(s);
  if (f.endsWith('.css')) for (const k of ['wordmark', 'horizontal']) s = s.replaceAll(`aspect-ratio: ${F[k][0]} / ${F[k][1]}`, `aspect-ratio: ${B[k][0]} / ${B[k][1]}`);
  if (f === 'robots.txt' && !own) s = only(s, /\n*^Sitemap:.*$\n?/m, '\n', f);
  if (f === '_headers') s = s.replace(/\n*$/, '\n\n# Which version this is (tools/accreon/after-push.mjs reads it).\n/build.txt\n  X-Robots-Tag: noindex\n');
  return s;
}

// ---------- 3. write ----------
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const put = (f, data) => { const p = join(out, f); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, data); };
const same = (from, f) => { const p = join(out, f); mkdirSync(dirname(p), { recursive: true }); try { linkSync(from, p); } catch { copyFileSync(from, p); } };
const changed = new Map(), pages = new Map(), texts = new Map();   // changed: file -> new content stamp
const TEXT = /\.(html|css|js|json|svg|txt|xml|webmanifest)$|^_(headers|routes\.json|redirects)$/;
for (const f of files) {
  if (drawn(f) || (f === 'sitemap.xml' && !own)) continue;
  if (!TEXT.test(f)) { same(join(root, f), f); continue; }
  const was = read(join(root, f)), now = text(f, was);
  if (f.endsWith('.html')) { pages.set(f, now); continue; }
  if (now === was) same(join(root, f), f); else { put(f, now); changed.set(f, sha(now).slice(0, 8)); }
  texts.set(f, now);
}
for (const e of B.edits) if (!edited.has(e)) stop(`${e.page}: page of an edit in brand.mjs is not on the site`);

// the files with the name drawn into them
for (const f of readdirSync(join(here, 'assets/logos'))) same(join(here, 'assets/logos', f), `assets/logos/${f}`);
const book = JSON.parse(read(join(here, 'made-from.json')));
for (const f of files.filter((f) => drawn(f) && !f.startsWith('assets/logos/'))) {
  const mine = join(here, f);
  if (f.endsWith('.pdf') && !pages.has(f.replace(/\.pdf$/, '.html'))) continue;
  if (!existsSync(mine)) { stop(`${f}: no Accreon copy yet. Run: python tools/accreon/copies.py`); continue; }
  if (book[f] !== sha(readFileSync(join(root, f))).slice(0, 16)) stop(`${f}: changed since its Accreon copy was made. Run: python tools/accreon/copies.py`);
  same(mine, f); if (f.endsWith('.png')) changed.set(f, sha(readFileSync(mine)).slice(0, 8));
}

// pages last: files that changed above get their own content stamp (?v=), so no browser keeps an old copy
for (const [f, html] of pages) {
  const s = html.replace(/((?:https:\/\/[a-z.]+\/|\.\.\/|\/)?)([\w./-]+)\?v=[0-9a-f]{8}/g, (all, pre, rel) => {
    const at = pre === '../' ? posix.join(posix.dirname(f), '..', rel) : pre ? rel : posix.join(posix.dirname(f), rel);
    if (!existsSync(join(out, at))) stop(`${f}: ${at} is not on the new site`);
    return changed.has(at) ? `${pre}${rel}?v=${changed.get(at)}` : all;
  });
  pages.set(f, s); put(f, s);
}

// which version this is: the commit Cloudflare builds, or this PC's
let commit = process.env.CF_PAGES_COMMIT_SHA || '';
if (!commit) try { commit = `${execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()} (built on a PC)`; } catch { commit = 'unknown'; }
put('build.txt', `${commit}\n`);

// ---------- 4. check ----------
const body = (s) => s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, ' ');
const visible = (s) => body(s).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
const left = {}, times = (s, re) => (s.match(re) || []).length;
for (const [f, s] of [...pages, ...texts]) {
  for (const m of s.matchAll(/accretion/gi)) {
    const near = s.slice(Math.max(0, m.index - 60), m.index + 50), line = s.slice(s.lastIndexOf('\n', m.index) + 1, (s.indexOf('\n', m.index) + 1 || s.length + 1) - 1);
    const k = B.keep.find((k) => { const at = near.search(k.text); return at >= 0 && at <= Math.min(60, m.index) && at + near.match(k.text)[0].length > Math.min(60, m.index) && (!k.file || k.file === f) && (!k.only || line.includes(`rel="${k.only}"`)); });
    if (!k) { stop(`${f}: old name left: ...${near.replace(/\s+/g, ' ')}...`); continue; }
    (left[k.why] ||= {})[f] = ((left[k.why] || {})[f] || 0) + 1;
  }
  const twice = s.match(/.{0,30}Accreon.{1,12}Compute[^a-z<>]{1,12}Compute.{0,10}/); if (twice) stop(`${f}: the name is doubled: ${twice[0]}`);
  if (!f.endsWith('.html')) continue;
  const bare = visible(s).match(new RegExp(`.{0,30}Accreon(?!\\s+Compute).{0,20}|Compute\\s+Compute`));
  if (bare) stop(`${f}: the name is not written in full: ${bare[0]}`);
  // the old name cut in two by a tag or a soft hyphen: Accre<br>tion
  const glued = body(s).replace(/<[^>]+>|&shy;|&#173;|­|&#8203;|​/g, ''); if (times(glued, /accretion/gi) > times(visible(s), /accretion/gi)) stop(`${f}: the old name is on the page, cut in two by a tag`);
}
const has = (p) => existsSync(join(out, p)) && statSync(join(out, p)).isFile(), spots = new Map();
const hasSpot = (f, id) => { if (!spots.has(f)) spots.set(f, new Set([...pages.get(f).matchAll(/\b(?:id|name)="([^"]+)"/g)].map((m) => m[1]))); return spots.get(f).has(id); };
for (const [f, s] of pages) {
  const refs = new Set([...s.matchAll(/\s(href|src|poster|srcset)="([^"]+)"/g)].flatMap(([, k, v]) => (k === 'srcset' ? v.split(/,\s+/).map((x) => x.trim().split(' ')[0]) : [v])));
  for (const r of refs) {
    if (/^(mailto:|tel:|data:|[a-z]+:)/i.test(r) && !r.startsWith(`https://${B.domain}/`)) continue;
    const p = r.replace(`https://${B.domain}/`, '/').replace(/[?#].*$/, ''), spot = r.includes('#') ? r.split('#')[1] : '';
    let at = p === '' ? f : p.startsWith('/') ? p.slice(1) : posix.join(posix.dirname(f), p); if (at === '.' || at === '' || at === './' || at.endsWith('/')) at = posix.join(at, 'index.html');
    if (!has(at)) at += '.html';
    if (!has(at)) stop(`${f}: dead link ${r}`); else if (spot && pages.has(at) && !hasSpot(at, spot)) stop(`${f}: link to a spot that is not on the page: ${r}`);
  }
}
for (const [f, s] of texts) if (f.endsWith('.css')) for (const [, u] of s.matchAll(/url\(\s*['"]?([^'")]+)/g)) {
  if (/^(data:|#|%23|https?:)/.test(u)) continue;
  const p = u.replace(/[?#].*$/, ''); if (!has(p.startsWith('/') ? p.slice(1) : posix.join(posix.dirname(f), p))) stop(`${f}: picture that is not on the new site: ${u}`);
}
const count = (re) => files.filter((f) => re.test(f)).length;
writeFileSync(join(here, 'dist-report.json'), JSON.stringify({ pages: pages.size, left, problems }, null, 1));
console.log(`${B.name}: ${pages.size} pages (${count(/^sizings\/.+\.html$/)} sizings, ${count(/^guides\//)} guides), ${changed.size} other files changed, search engines list ${B.searchAddress}`);
for (const [why, f] of Object.entries(left)) console.log(`  kept: ${why} (${Object.keys(f).length} files)`);
if (problems.length) { console.error(`\nSTOPPED, ${problems.length} problem(s):\n` + problems.slice(0, 40).map((p) => `  ${p}`).join('\n')); process.exit(1); }
