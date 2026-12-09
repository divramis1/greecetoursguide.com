// Build gate (user 2026-12-07 "we need to enable breadcrumps in every page ... rule it"): every built page except the
// homepage has a visible breadcrumb trail (nav.crumbs, Home first, current page last, not a link) and, except the 404,
// a BreadcrumbList JSON-LD whose items match the trail. The build FAILS, so nothing deploys. No bypass.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const files = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p);
    else if (f.name === 'index.html' || f.name === '404.html') files.push(p);
  }
})('dist');

const bad = [];
let checked = 0;
for (const file of files) {
  const rel = path.relative('dist', file).replace(/\\/g, '/');
  if (rel === 'index.html') continue; // the homepage is the root: nothing above it
  const html = fs.readFileSync(file, 'utf8');
  const nav = (html.match(/<nav class="crumbs" aria-label="Breadcrumb">([\s\S]*?)<\/nav>/) || [])[1];
  checked += 1;
  if (!nav) { bad.push(`${rel}: no breadcrumb nav`); continue; }
  const items = [...nav.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  if (items.length < 2) { bad.push(`${rel}: breadcrumb has ${items.length} item(s), needs Home and the page`); continue; }
  if (!/^<a href="\/">Home<\/a>$/.test(items[0])) bad.push(`${rel}: first crumb is not a Home link to /`);
  if (!/^<span aria-current="page">[^<]+<\/span>$/.test(items[items.length - 1])) bad.push(`${rel}: last crumb is not the current page (plain text, aria-current)`);
  if (items.slice(0, -1).some((i) => !/^<a href="\/[^"]*">[^<]+<\/a>$/.test(i))) bad.push(`${rel}: a crumb before the current page is not a link`);
  if (rel === '404.html') continue;
  const ld = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .map((m) => { try { return JSON.parse(m[1]); } catch { return null; } })
    .find((j) => j && j['@type'] === 'BreadcrumbList');
  if (!ld) { bad.push(`${rel}: no BreadcrumbList JSON-LD`); continue; }
  if (ld.itemListElement.length !== items.length) bad.push(`${rel}: JSON-LD has ${ld.itemListElement.length} items, trail has ${items.length}`);
}

if (bad.length) {
  console.error(`BREADCRUMB GATE FAILED: ${bad.length} problem(s)\n  ${bad.join('\n  ')}`);
  process.exit(1);
}
console.log(`breadcrumb gate: ${checked} pages carry a breadcrumb trail with JSON-LD (homepage exempt)`);
