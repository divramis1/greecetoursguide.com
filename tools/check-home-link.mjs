// Build gate (user 2026-12-05 "we should have it under the second paragraph ... rule it"): on every page with tours,
// the paragraph directly under paragraph 2 links to the homepage with the anchor "Greece Tours" or "Tours in Greece".
// The build FAILS, so nothing deploys, if one page misses it. No bypass.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { slugs, isDraft } from './density-lib.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const paragraph = /<p\b[^>]*>[\s\S]*?<\/p>/g;
const homeLink = /<a href="\/"[^>]*>(Greece Tours|Tours in Greece)<\/a>/;
const bad = [];
let checked = 0;
// tour pages and area pages from content, plus the all-tours page (src/pages/tours.astro)
for (const slug of [...slugs().filter((s) => s !== 'index' && !isDraft(s)), 'tours']) {
  const html = fs.readFileSync(`dist/${slug}/index.html`, 'utf8');
  const art = (html.match(/<article[\s\S]*?<\/article>/i) || [''])[0];
  const second = [...art.matchAll(paragraph)][1];
  const next = second ? art.slice(second.index + second[0].length).trimStart() : '';
  const para = (next.match(/^<p\b[^>]*>[\s\S]*?<\/p>/) || [''])[0];
  checked += 1;
  if (!homeLink.test(para)) bad.push(slug);
}

if (bad.length) {
  console.error(`HOMEPAGE LINK GATE FAILED (under paragraph 2): ${bad.length} page(s)\n  ${bad.join('\n  ')}`);
  process.exit(1);
}
console.log(`homepage link gate: ${checked} tour pages link home under paragraph 2`);
