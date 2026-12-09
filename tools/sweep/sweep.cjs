// Fresh GYG "booked yesterday" badge sweep for Greece. Resumable per day, paced for GYG's rate limit
// (429 after ~800 fast calls: a 429 pauses ALL workers 25 s and the query is retried, never cached as empty).
// Run: node tools/sweep/sweep.cjs [--workers 3]   Output: scratch/sweep/cache-<yyyy-mm-dd>.json
const fs = require('fs');
const path = require('path');
const parse = require('./parse.cjs');

const PARTNER = '7H3C4QG';
const day = new Date().toLocaleDateString('sv-SE');
const OUT = path.resolve(__dirname, '../../scratch/sweep', `cache-${day}.json`);
const WORKERS = +(process.argv[process.argv.indexOf('--workers') + 1] || 3) || 3;
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const cache = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};

const places = fs
  .readFileSync(path.join(__dirname, 'greek-places.txt'), 'utf8')
  .split(/\r?\n/)
  .map((l) => l.match(/^([a-z0-9 -]+)=(.+)$/))
  .filter((m) => m && m[1] !== 'cyprus')
  .map((m) => m[1].replace(/-/g, ' '));

const landmarks = ['acropolis', 'parthenon', 'acropolis museum', 'ancient agora', 'cape sounion', 'temple of poseidon', 'delphi', 'meteora', 'mycenae epidaurus', 'ancient olympia', 'corinth canal', 'knossos', 'spinalonga', 'balos gramvousa', 'elafonisi', 'samaria gorge', 'santorini volcano', 'santorini caldera', 'delos', 'blue caves', 'navagio shipwreck', 'melissani', 'lindos acropolis', 'symi', 'antipaxos', 'vikos gorge', 'mount olympus', 'lycabettus', 'plaka', 'monastiraki', 'akrotiri', 'oia sunset', 'caldera cruise', 'athens riviera', 'athens food tour', 'athens cooking class', 'athens walking tour', 'athens airport transfer', 'athens city pass', 'athens hop on hop off', 'santorini catamaran', 'santorini wine tour', 'santorini sunset cruise', 'santorini private tour', 'mykonos boat tour', 'mykonos delos', 'crete boat trip', 'crete jeep safari', 'rhodes boat trip', 'corfu boat trip', 'zakynthos boat trip', 'knossos tickets', 'ferry santorini', 'ferry mykonos', 'ferry crete', 'ferry aegina', 'cruise port athens', 'piraeus shore excursion', 'katakolo shore excursion', 'esim greece', 'greece day trip', 'greece tours', 'greece'];

const templates = ['{0} tour', '{0} tickets', '{0} boat tour', '{0} day trip', '{0} private tour', '{0} skip the line', '{0} sunset cruise', '{0} small group tour', '{0} with lunch', '{0} half day tour', '{0} full day tour', '{0} food', '{0} wine', '{0} transfer', '{0} experiences', '{0} activities', '{0} excursions', '{0} from cruise port'];

// best-seller order: bare places and landmarks first, then every template
const queries = [...new Set([...places, ...landmarks, ...places.flatMap((p) => templates.map((t) => t.replace('{0}', p)))])];
const todo = queries.filter((k) => !cache[k]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pause = 0;
const stat = {};
async function ask(k) {
  const u = `https://widget.getyourguide.com/default/activities.frame?partner_id=${PARTNER}&q=${encodeURIComponent(k)}&number_of_items=25&locale_code=en-US&currency=EUR`;
  for (let a = 0; a < 6; a++) {
    while (Date.now() < pause) await sleep(1000);
    try {
      const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      stat[r.status] = (stat[r.status] || 0) + 1;
      if (r.status === 200) return parse((await r.text()).replace(/&quot;/g, '"'));
      pause = Date.now() + 25000;
    } catch (e) {
      stat.err = (stat.err || 0) + 1;
      await sleep(2500);
    }
  }
  return null;
}

let done = 0;
const save = () => fs.writeFileSync(OUT, JSON.stringify(cache));
async function worker() {
  while (todo.length) {
    const k = todo.shift();
    const got = await ask(k);
    if (got) cache[k] = got;
    done += 1;
    if (done % 100 === 0) {
      save();
      console.log(new Date().toLocaleTimeString('sv-SE'), `${done}/${done + todo.length} queries`, JSON.stringify(stat));
    }
    await sleep(500 + Math.random() * 600);
  }
}

(async () => {
  console.log(`${day}: ${queries.length} queries, ${todo.length} to do, ${WORKERS} workers`);
  await Promise.all(Array.from({ length: WORKERS }, worker));
  save();
  const failed = queries.filter((k) => !cache[k]).length;
  console.log('DONE', new Date().toLocaleTimeString('sv-SE'), 'answered', Object.keys(cache).length, 'unanswered', failed, JSON.stringify(stat));
})();
