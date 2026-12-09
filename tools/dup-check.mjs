// Near-duplicate gate: the homepage against other pages of the owner's sites (read only).
// Reports the share of our 5-word shingles found there and the number of identical sentences (8+ words).
// usage: node tools/dup-check.mjs <our.md> <other.html|md> [...]
import fs from 'node:fs';

const text = (f) => {
  let s = fs.readFileSync(f, 'utf8');
  if (f.endsWith('.md')) s = s.replace(/^---[\s\S]*?\n---\r?\n/, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#>*|`]/g, ' ');
  else s = s.replace(/<div class="contact-bar"[^>]*>[\s\S]*?<\/div>/g, ' ').replace(/<(script|style|noscript|svg|header|footer|nav)[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<\/(p|h\d|li|td)>/gi, '. ').replace(/<[^>]+>/g, ' ');
  return s.replace(/&#8217;|&rsquo;|&#39;/g, "'").replace(/&amp;/g, '&');
};
const words = (s) => s.toLowerCase().match(/[\p{L}\p{N}']+/gu) || [];
const shingles = (w, n = 5) => w.slice(0, Math.max(0, w.length - n + 1)).map((_, i) => w.slice(i, i + n).join(' '));
const sentences = (s) => s.split(/(?<=[.!?])\s+|\n+/).map((x) => words(x).join(' ')).filter((x) => x.split(' ').length >= 8);

const [ours, ...others] = process.argv.slice(2);
const a = text(ours);
const as = shingles(words(a));
const asent = new Set(sentences(a));
for (const o of others) {
  const b = text(o);
  const set = new Set(shingles(words(b)));
  const hit = as.filter((x) => set.has(x));
  const same = sentences(b).filter((x) => asent.has(x));
  console.log(`${o.split(/[\\/]/).pop()}: ${((100 * hit.length) / as.length).toFixed(2)}% shared 5-word runs, ${new Set(same).size} identical sentences, their words ${words(b).length}`);
  if (new Set(same).size) console.log('  SAME: ' + [...new Set(same)].join(' || '));
  if (hit.length) console.log('  e.g. ' + [...new Set(hit)].slice(0, 4).join(' | '));
}
