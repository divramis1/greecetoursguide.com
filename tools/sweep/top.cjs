// Rank today's Greece gigs by income = starting price x booked yesterday (badge), never reviews.
// Run: node tools/sweep/top.cjs [--date yyyy-mm-dd] [--top 100]
// Output: reports/booked-all-<date>.csv (every badged Greek gig) and reports/TOP100-BOOKED-INCOME-<date>.md
const fs = require('fs');
const path = require('path');

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const day = arg('--date', new Date().toLocaleDateString('sv-SE'));
const TOP = +arg('--top', 100);
const root = path.resolve(__dirname, '../..');
const cache = JSON.parse(fs.readFileSync(path.join(root, 'scratch/sweep', `cache-${day}.json`), 'utf8'));

// place of a gig: GYG location slug + title against tools/sweep/greek-places.txt (Greece only)
const P = {};
for (const l of fs.readFileSync(path.join(__dirname, 'greek-places.txt'), 'utf8').split(/\r?\n/)) {
  const m = l.match(/^([a-z0-9 -]+)=(.+)$/);
  if (m && m[1] !== 'cyprus') P[m[1]] = new RegExp(`(^|[^a-z])(${m[2].replace(/-/g, '[\\s-]')})([^a-z]|$)`, 'i');
}
const placeOf = (t) => Object.keys(P).find((k) => P[k].test(t)) || '';
const bad = /florida|hawaii|mauna|keys,|miami|bahamas|nassau|cyprus|paphos|limassol|larnaca|turkey|istanbul|cappadocia/i;

const pool = new Map();
for (const list of Object.values(cache)) for (const g of list) {
  const o = pool.get(g.id);
  if (!o || g.b24 > o.b24) pool.set(g.id, g);
}
const greek = [];
for (const g of pool.values()) {
  if (bad.test(g.title)) continue;
  const place = placeOf(`${g.loc.replace(/-/g, ' ')} ${g.title}`);
  if (place) greek.push({ ...g, place });
}
const badged = greek.filter((g) => g.b24 > 0).map((g) => ({ ...g, income: Math.round(g.price * g.b24) }))
  .sort((a, b) => b.income - a.income || b.b24 - a.b24);

fs.mkdirSync(path.join(root, 'reports'), { recursive: true });
const q = (s) => `"${s.replace(/"/g, "'").replace(/\s+/g, ' ').trim()}"`;
fs.writeFileSync(path.join(root, 'reports', `booked-all-${day}.csv`),
  ['id,title,place,price,booked_yesterday,income,reviews', ...badged.map((g) => [g.id, q(g.title), g.place, g.price, g.b24, g.income, g.rev].join(','))].join('\n') + '\n');

const rows = badged.slice(0, TOP);
const md = [
  `# TOP ${TOP} GREECE GYG GIGS BY BOOKED INCOME, ${day}`, '',
  `Queries answered: ${Object.keys(cache).length}. Greek gigs seen: ${greek.length}. With a booked-yesterday badge: ${badged.length}. Income = starting price x booked yesterday (EUR), no reviews.`, '',
  '| # | GYG | Gig | Place | Price | Booked yesterday | Income |', '|--:|---|---|---|--:|--:|--:|',
  ...rows.map((g, i) => `| ${i + 1} | [${g.id}](https://www.getyourguide.com/-t${g.id}/?partner_id=7H3C4QG) | ${g.title.replace(/\|/g, '/').replace(/\s+/g, ' ').trim()} | ${g.place} | ${g.price} | ${g.b24} | ${g.income} |`),
  '',
].join('\n');
fs.writeFileSync(path.join(root, 'reports', `TOP100-BOOKED-INCOME-${day}.md`), md);
console.log(`queries ${Object.keys(cache).length} | Greek gigs ${greek.length} | badged ${badged.length} | listed ${rows.length}`);
