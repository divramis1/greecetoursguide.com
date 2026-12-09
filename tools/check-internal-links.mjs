// Build gate (user 2026-12-06 "we need also to do internal linking with every page rule it as we have done with mythailandtours.net"):
// every tour page and area page links at least 10 OTHER pages of the site inside its text (paragraphs), each once,
// never itself, never /tours/ (the menu and footer carry that one), and every page is linked from at least 3 other pages.
// The homepage link is the other gate (check-home-link.mjs). The build FAILS, so nothing deploys. No bypass.
// New page: add it to tools/il-registry.json, run `node tools/interlink.mjs plan`, write the bridges, apply, assemble.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { slugs, isDraft } from './density-lib.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
let MIN_OUT = 10; // full strength; scaled down while the site has fewer pages than that
let MIN_IN = 3;
const REG = JSON.parse(fs.readFileSync('tools/il-registry.json', 'utf8'));
const pages = slugs().filter((s) => s !== 'index' && !isDraft(s));
// a young site cannot link 10 other pages before they exist: the demand is min(10, other pages) and min(3, other pages)
MIN_OUT = Math.min(MIN_OUT, Math.max(0, pages.length - 1));
MIN_IN = Math.min(MIN_IN, Math.max(0, pages.length - 1));
const bad = [];
const inbound = Object.fromEntries(pages.map((s) => [s, 0]));
const out = {};
for (const slug of pages) {
  if (!REG[slug]) { bad.push(`${slug}: not in tools/il-registry.json`); continue; }
  const html = fs.readFileSync(`dist/${slug}/index.html`, 'utf8');
  const art = (html.match(/<article[\s\S]*?<\/article>/i) || [''])[0];
  const hrefs = [...art.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/g)].flatMap((p) => [...p[0].matchAll(/<a\b[^>]*href="([^"#?]*)"/g)].map((m) => m[1]));
  const sib = hrefs.filter((h) => h.startsWith('/') && h !== '/' && h !== '/tours/').map((h) => h.replace(/^\/|\/$/g, ''));
  const distinct = new Set(sib);
  out[slug] = distinct;
  if (distinct.size !== sib.length) bad.push(`${slug}: a page is linked twice in the text`);
  if (distinct.has(slug)) bad.push(`${slug}: links itself`);
  if (hrefs.includes('/tours/')) bad.push(`${slug}: links /tours/ in the text (menu and footer only)`);
  if (distinct.size < MIN_OUT) bad.push(`${slug}: ${distinct.size} page links in the text, needs ${MIN_OUT}`);
}
for (const [slug, set] of Object.entries(out)) for (const t of set) if (inbound[t] !== undefined && t !== slug) inbound[t] += 1;
for (const [slug, n] of Object.entries(inbound)) if (n < MIN_IN) bad.push(`${slug}: linked from ${n} pages, needs ${MIN_IN}`);

if (bad.length) {
  console.error(`INTERNAL LINK GATE FAILED (${MIN_OUT} page links per page, ${MIN_IN} inbound): ${bad.length} problem(s)\n  ${bad.join('\n  ')}`);
  process.exit(1);
}
const outs = Object.values(out).map((s) => s.size);
console.log(`internal link gate: ${pages.length} pages, ${Math.min(...outs)} to ${Math.max(...outs)} page links each, ${Math.min(...Object.values(inbound))} to ${Math.max(...Object.values(inbound))} inbound`);
