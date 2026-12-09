// Probe GetYourGuide tour ids in the widget frame (dead ids are silently swapped for other tours).
// usage: node tools/gyg-probe.mjs <pools.json> <out.json>   pools.json = { theme: [ids] }
// The partner id comes from .env and is never printed.
import fs from 'node:fs';

const [poolFile, outFile] = process.argv.slice(2);
const env = Object.fromEntries(
  fs.readFileSync('.env', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]),
);
const PARTNER = env.PUBLIC_GYG_PARTNER_ID;
const pools = JSON.parse(fs.readFileSync(poolFile, 'utf8'));
const out = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, 'utf8')) : {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const all = [...new Set(Object.values(pools).flat().map(String))];
const todo = all.filter((id) => !out[id]?.ok);
let i = 0;

async function probe(id) {
  for (let t = 0; t < 4; t++) {
    try {
      const r = await fetch(
        `https://widget.getyourguide.com/default/activities.frame?partner_id=${PARTNER}&number_of_items=1&locale_code=en-US&currency=EUR&tour_ids=${id}`,
        { headers: { 'User-Agent': 'Mozilla/5.0' } },
      );
      const h = (await r.text()).replace(/&quot;/g, '"');
      const m = h.match(/"tourId":\[0,(\d+)\]/);
      if (m) return { ok: m[1] === String(id), title: (h.match(/"title":\[0,"((?:[^"\\]|\\.)*)"\]/) || [])[1] || '' };
    } catch {}
    await sleep(2000 * (t + 1));
  }
  return { ok: false, title: '' };
}

async function worker() {
  while (i < todo.length) {
    const id = todo[i++];
    out[id] = await probe(id);
    await sleep(700);
  }
}

await Promise.all([worker(), worker()]);
fs.writeFileSync(outFile, JSON.stringify(out));
console.log('ids', all.length, 'live', all.filter((id) => out[id]?.ok).length);
for (const id of all) if (!out[id]?.ok) console.log('dead', id);
for (const [k, v] of Object.entries(pools)) console.log(k, v.filter((id) => out[String(id)]?.ok).length);
