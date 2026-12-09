// Build gate (user 2026-12-03 "hardcode first the rule of 1% to 4% keyword density"): the build FAILS, so nothing
// deploys, if any keyword page (homepage included) is under 1% or over 4%. No bypass.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { slugs, keywordOf, isDraft, measureHtml, inBand, cell } from './density-lib.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const bad = [];
let checked = 0;
for (const slug of slugs()) {
  if (isDraft(slug)) continue;
  const kw = keywordOf(slug);
  if (!kw) { bad.push(`${slug}: no keyword in frontmatter`); continue; }
  const file = slug === 'index' ? 'dist/index.html' : `dist/${slug}/index.html`;
  if (!fs.existsSync(file)) { bad.push(`${slug}: ${file} missing`); continue; }
  const r = measureHtml(fs.readFileSync(file, 'utf8'), kw);
  checked += 1;
  if (!inBand(r.density)) bad.push(`${slug}: ${cell(r)} of ${r.words} words, "${kw}"`);
}

if (bad.length) {
  console.error(`KEYWORD DENSITY GATE FAILED (1% to 4%): ${bad.length} page(s)\n  ${bad.join('\n  ')}`);
  process.exit(1);
}
console.log(`keyword density gate: ${checked} pages within 1% to 4%`);
