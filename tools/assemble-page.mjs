// Join drafts/<slug>/NN.md into src/content/pages/<slug>.md.
// usage: node tools/assemble-page.mjs <slug>
// Frontmatter and the comparison table come from tools/pages/<slug>.json, the GYG pool from briefs/<slug>.gyg.json.
import fs from 'node:fs';

const slug = process.argv[2];
const meta = JSON.parse(fs.readFileSync(`tools/pages/${slug}.json`, 'utf8'));
const dir = `drafts/${slug}`;
const parts = fs.readdirSync(dir).filter((f) => /^\d\d\.md$/.test(f)).sort();
let body = parts.map((f) => fs.readFileSync(`${dir}/${f}`, 'utf8').replace(/\r/g, '').trim()).join('\n\n');

const home = meta.homeLink || '';
if (!home.includes('[Greece Tours](/)') && !home.includes('[Tours in Greece](/)')) throw new Error(`${slug}: tools/pages json needs homeLink with [Greece Tours](/)`);
// homepage link under the second paragraph, then the quick comparison table
const table = [meta.table[0], meta.table[0].map(() => '---'), ...meta.table.slice(1)].map((r) => `| ${r.join(' | ')} |`).join('\n');
const blocks = body.split(/\n{2,}/);
let paras = 0;
for (let i = 0; i < blocks.length; i++) {
  if (/^(#|[-*] |\d+\. |\|)/.test(blocks[i])) continue;
  paras += 1;
  if (paras === 2) { blocks.splice(i + 1, 0, meta.homeLink, table); break; } // homepage link directly under paragraph 2
}
body = blocks.join('\n\n');

const gyg = JSON.parse(fs.readFileSync(`briefs/${slug}.gyg.json`, 'utf8'));
const q = (s) => JSON.stringify(s);
const img = (k) => `${k}:\n  src: ${meta[k].src}\n  alt: ${q(meta[k].alt)}\n  width: 1100\n  height: 578`;
const fm = [
  '---',
  `title: ${q(meta.title)}`,
  `seoTitle: ${q(meta.seoTitle)}`,
  `description: ${q(meta.description)}`,
  `keyword: ${meta.keyword}`,
  `role: ${meta.role || 'spoke'}`,
  ...(meta.match ? [`match: ${meta.match}`] : []),
  `destination: ${meta.destination}`,
  `video:\n  id: ${meta.video.id}\n  title: ${q(meta.video.title)}`,
  `map:\n  q: ${q(meta.map.q)}\n  z: ${meta.map.z}\n  label: ${q(meta.map.label)}`,
  img('hero'),
  `${img('inline')}\n  section: ${meta.inline.section}`,
  `gyg:\n  grids:\n${gyg.grids.map((g) => `    - [${g.join(', ')}]`).join('\n')}\n  avail: [${gyg.avail.join(', ')}]`,
  '---',
].join('\n');
fs.writeFileSync(`src/content/pages/${slug}.md`, `${fm}\n${body}\n`);
console.log(`${slug}: assembled ${parts.length} parts; ${(body.match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) || []).length} body words`);
