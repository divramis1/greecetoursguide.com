// Local copy of the owner's Koray heuristic (mythailandtours.org tools/pipeline/measure-row.ps1, max 80) run on a built HTML file.
// usage: node tools/koray-score.mjs dist/index.html "greece tours"
import fs from 'node:fs';
const [file, kw = 'tours'] = process.argv.slice(2);
const h = fs.readFileSync(file, 'utf8');
const hedRx = /\b(should|might|could|would|may|several|various|likely|generally|perhaps|usually|typically|approximately|numerous|occasionally|often|many|probably)\b/gi;
const flRx = /\b(stunning|breathtaking|magical|unforgettable|amazing|incredible|perfect|iconic|hidden gem|must-see)\b/gi;
const h2 = [...h.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
const b = h.replace(/<(script|style|noscript|svg|header|footer|nav)[^>]*>[\s\S]*?<\/\1>/gi, ' ');
const t = b.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'");
const w = (t.match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) || []).length;
const q = h2.filter((x) => /\?\s*$/.test(x)).length;
const hed = (t.match(hedRx) || []).length, fl = (t.match(flRx) || []).length;
const lists = (b.match(/<li/gi) || []).length;
const kwc = t.toLowerCase().split(kw.toLowerCase()).length - 1;
let s = 10;
if (h2.length) s += Math.round((25 * q) / h2.length);
if (w > 0) { s += Math.max(0, 15 - Math.round(((1000 * hed) / w) * 1.5)); s += Math.max(0, 10 - Math.round(((1000 * fl) / w) * 2)); }
if (lists > 3) s += 5; if (h2.length >= 6) s += 5; if (w >= 1500) s += 5; if (kwc >= 3) s += 5;
console.log(`koray=${s}/80 words=${w} h2=${h2.length} (questions ${q}) hedge=${hed} fluff=${fl} lists=${lists} kw=${kwc}`);
