// Ranked on-topic tour ids per page (tier first, then price x booked yesterday, then reviews).
// usage: node tools/gyg-pools.mjs <slug> [<slug> ...]   -> briefs/pool-<slug>.json
// Page topics live in tools/pages/<slug>.json: pool = { queries: [...], tiers: [regex, ...], not: regex }
// A regex is tested against "<title> | <city>". The partner id comes from .env and is never printed.
import fs from 'node:fs';

const env = Object.fromEntries(
  fs.readFileSync('.env', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]),
);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#0?39;|&#x27;/g, "'").replace(/\\u0026/g, '&');
const pick = (s, re) => (s.match(re) || [])[1] || '';
const foreign = /istanbul|turkey|cappadocia|cyprus|egypt|cairo|rome|venice|dubai|london|paris|jordan|petra|thailand|bali/i;

// today's badge sweep (tools/sweep/sweep.cjs): every gig seen, best booked-yesterday value per id
const sweepFile = fs.readdirSync('scratch/sweep').filter((f) => /^cache-.*\.json$/.test(f)).sort().pop();
const swept = new Map();
for (const list of Object.values(JSON.parse(fs.readFileSync(`scratch/sweep/${sweepFile}`, 'utf8')))) {
  for (const g of list) {
    const o = swept.get(g.id);
    if (!o || g.b24 > o.booked) swept.set(g.id, { id: g.id, title: g.title, city: g.loc, price: g.price, reviews: g.rev, booked: g.b24 });
  }
}
const sweep = [...swept.values()];

async function search(q) {
  for (let t = 0; t < 4; t++) {
    await sleep(t ? 3000 * t : 350);
    try {
      const r = await fetch(
        `https://widget.getyourguide.com/default/activities.frame?partner_id=${env.PUBLIC_GYG_PARTNER_ID}&q=${encodeURIComponent(q)}&number_of_items=50&locale_code=en-US&currency=EUR`,
        { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(40000) },
      );
      const h = unescape(await r.text());
      if (!h.includes('"tourId"')) continue;
      return h.split('"price":[0,{"startingPrice"').slice(1).map((c) => ({
        id: pick(c, /"tourId":\[0,(\d+)\]/),
        title: pick(c, /"title":\[0,"((?:[^"\\]|\\.)*)"\]/),
        city: pick(c, /getyourguide\.com\/([a-z0-9-]+)-l\d+\//),
        price: +pick(c, /^:\[0,([\d.]+)\]/) || 0,
        reviews: +pick(c, /"reviewCount":\[0,(\d+)\]/) || 0,
        booked: +pick(c, /"bookedIn24HoursValue"\],"label":\[0,"(\d+)"/) || 0,
      })).filter((g) => g.id);
    } catch {}
  }
  return [];
}

for (const slug of process.argv.slice(2)) {
  const { pool } = JSON.parse(fs.readFileSync(`tools/pages/${slug}.json`, 'utf8'));
  const all = new Map(sweep.map((g) => [g.id, g]));
  for (const q of pool.queries) {
    for (const g of await search(q)) {
      const prev = all.get(g.id);
      if (!prev) all.set(g.id, g);
      else prev.booked = Math.max(prev.booked, g.booked);
    }
  }
  const not = pool.not ? new RegExp(pool.not, 'i') : null;
  const tiers = pool.tiers.map((t) => new RegExp(t, 'i'));
  const ranked = [...all.values()]
    .map((g) => ({ ...g, tier: tiers.findIndex((t) => t.test(`${g.title} | ${g.city}`)) }))
    .filter((g) => g.tier >= 0 && !foreign.test(`${g.title} ${g.city}`) && !(not && not.test(`${g.title} | ${g.city}`)))
    .sort((a, b) => a.tier - b.tier || b.price * b.booked - a.price * a.booked || b.reviews - a.reviews);
  fs.mkdirSync('briefs', { recursive: true });
  fs.writeFileSync(`briefs/pool-${slug}.json`, JSON.stringify(ranked));
  console.log(slug, 'ids', ranked.length, 'per tier', tiers.map((_, i) => ranked.filter((g) => g.tier === i).length).join('/'));
}
