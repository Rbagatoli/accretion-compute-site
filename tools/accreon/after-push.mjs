// After EVERY push: do both addresses show this version? Mail with a new link may go only after this says yes.
//   node tools/accreon/after-push.mjs                  the last commit on origin/main
//   node tools/accreon/after-push.mjs --from <commit>  everything since that commit (when several commits went out together)
// It waits until accreoncompute.com reports the pushed commit (build.txt, written by build.mjs), then opens every page and PDF that
// is new or changed, on both addresses. When the second build failed, that address keeps its last version: this says so.
// The old address may show the page itself or forward (301) to the same page on the new one.
// Answers: "yes" (0), "CAREFUL" (2: nothing new was pushed, or finished files were left out of the commit), "NO" (1).
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }).trim();
const opt = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const NEW = opt('--new', 'https://accreoncompute.com'), OLD = opt('--old', 'https://accretioncompute.com'), MIN = Number(opt('--minutes', 12));
if (!process.argv.includes('--here')) git('fetch', '-q', 'origin', 'main');
const want = git('rev-parse', process.argv.includes('--here') ? 'HEAD' : 'origin/main'), from = opt('--from', `${want}~1`);
const get = async (u, how = 'GET') => { try { const r = await fetch(u, { method: how, redirect: 'manual', signal: AbortSignal.timeout(30000), headers: { 'cache-control': 'no-cache', 'user-agent': 'accreon-after-push' } }); return { s: r.status, to: r.headers.get('location'), t: how === 'GET' ? await r.text() : '' }; } catch (e) { return { s: e.cause?.code || 'no answer', t: '' }; } };

const end = Date.now() + MIN * 60000; let seen = '';
for (;;) { const r = await get(`${NEW}/build.txt?${Date.now()}`); seen = r.s === 200 ? r.t.trim().split(' ')[0] : `answer ${r.s}`; if (seen === want || Date.now() > end) break; await new Promise((ok) => setTimeout(ok, 20000)); }
if (seen !== want) {
  console.error(`NO: ${NEW} does not show commit ${want.slice(0, 7)} after ${MIN} minutes (it shows ${seen.slice(0, 12)}).\nIts build failed or is still running: Cloudflare > accreon-compute-site > Deployments > open the log. Usual reason: tools/accreon was not committed with the new files.\nDo not send mail with new links until this says yes.`);
  process.exitCode = 1;
} else {
const files = git('diff', '--name-only', '--diff-filter=AMR', from, want).split('\n').filter((f) => /^((guides|sizings)\/[^/]+|[^/]+)\.(html|pdf)$/.test(f) && f !== '404.html'); let bad = 0;
for (const f of files) {
  const p = '/' + (f === 'index.html' ? '' : f.replace(/\.html$/, '')), a = await get(NEW + p, f.endsWith('.pdf') ? 'HEAD' : 'GET'), b = await get(OLD + p, 'HEAD');
  const why = [a.s !== 200 && `new address: ${a.s}`, b.s !== 200 && !(b.s === 301 && b.to === NEW + p) && `old address: ${b.s}`, f.endsWith('.html') && a.s === 200 && !a.t.includes('Accreon Compute') && 'new name missing'].filter(Boolean);
  if (why.length) { bad++; console.log(`FAIL ${p}  ${why.join(', ')}`); }
}
// what this PC has and the pushed commit has not: no address shows it. Files git does not know at all count only when they are guide or sizing pages
const loose = git('status', '--short', '--untracked-files=all').split('\n').map((l) => /^\s*(\S+)\s+(.+)$/.exec(l)).filter((m) => m && (m[1] === '??' ? /^(guides|sizings)\/[^/]+\.(html|pdf)$/ : /^((guides|sizings)\/[^/]+\.(html|pdf)|[^/]+\.html|(sitemap\.xml|llms\.txt|styles\.css|site\.js)|(src|assets|tools\/accreon)\/.+)$/).test(m[2])).map((m) => m[2]);
const but = [!files.length && 'the pushed commit holds no new or changed page. Several commits pushed together? Then: --from <the commit before the first of them>', loose.length && `${loose.length} file(s) of the site are new or changed on this PC and were NOT pushed, so neither address shows them: ${loose.slice(0, 8).join(', ')}${loose.length > 8 ? ' ...' : ''}`].filter(Boolean);
if (bad) console.log(`\nNO: ${bad} of ${files.length} new or changed pages are not right.`);
else if (but.length) console.log(`CAREFUL: both addresses show commit ${want.slice(0, 7)}, but:\n${but.map((x) => '  - ' + x).join('\n')}`);
else console.log(`yes: both addresses show commit ${want.slice(0, 7)}; ${files.length} new or changed page(s) and PDF(s) open on both.`);
process.exitCode = bad ? 1 : but.length ? 2 : 0;
}
