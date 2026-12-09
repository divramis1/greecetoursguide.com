// Widget ids for a tour page. usage: node tools/page-widgets.mjs <slug> placeholder|fill
// placeholder: dummy grids so the build shows how many slots the text needs.
// fill: count the slots in dist/, then lay 4 live ids per slot from briefs/pool-<slug>.json
// (best earners in the first grid and the bottom grid). Live check results: briefs/pages-probed.json (tools/gyg-probe.mjs).
import fs from 'node:fs';

const [slug, mode] = process.argv.slice(2);
const out = `briefs/${slug}.gyg.json`;
if (mode === 'placeholder') {
  const grids = Array.from({ length: 45 }, (_, g) => [0, 1, 2, 3].map((n) => String(100000 + g * 4 + n)));
  fs.writeFileSync(out, JSON.stringify({ grids, avail: [] }));
} else {
  const html = fs.readFileSync(`dist/${slug}/index.html`, 'utf8');
  const slots = (html.match(/<article[\s\S]*?<\/article>/i)[0].match(/<div[^>]*class="gyg-slot/g) || []).length;
  const probed = JSON.parse(fs.readFileSync('briefs/pages-probed.json', 'utf8'));
  const ids = JSON.parse(fs.readFileSync(`briefs/pool-${slug}.json`, 'utf8')).map((g) => g.id).filter((id) => probed[id]?.ok);
  if (ids.length < slots * 4) throw new Error(`${slug}: ${slots} slots need ${slots * 4} live ids, have ${ids.length}`);
  const chunks = Array.from({ length: slots }, (_, i) => ids.slice(i * 4, i * 4 + 4));
  const grids = slots > 2 ? [chunks[0], ...chunks.slice(2), chunks[1]] : chunks;
  fs.writeFileSync(out, JSON.stringify({ grids, avail: [] }));
  console.log(`${slug}: ${slots} grids, ${slots * 4} ids of ${ids.length} live`);
}
