// Verify a built page (dist/<slug>/index.html or a live URL's saved HTML): widget count, first widget after paragraph 1, gap, ids, images, embeds.
// usage: node tools/verify-page.mjs <html-file> "<keyword>"
import fs from 'node:fs';
const [file, kw = ''] = process.argv.slice(2);
const h = fs.readFileSync(file, 'utf8');
const WORD = /[\p{L}\p{N}][\p{L}\p{N}'-]*/gu;
const art = (h.match(/<article[\s\S]*?<\/article>/i) || [h])[0];
// walk top-level blocks of the article in order
const re = /<(p|h[1-6]|ul|ol|div|figure|img|iframe)\b[^>]*>([\s\S]*?)<\/\1>|<(img)\b[^>]*>/gi;
const blocks = [];
let m;
const strip = (s) => s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ');
const rx = /<(p|h[1-6]|ul|ol|figure)\b[^>]*>[\s\S]*?<\/\1>|<div class="gyg-slot[^"]*"[^>]*>[\s\S]*?<\/div>|<div class="embed[^"]*"[^>]*>[\s\S]*?<\/iframe>\s*<\/div>|<img\b[^>]*>/gi;
while ((m = rx.exec(art))) {
  const s = m[0];
  if (/^<div class="gyg-slot/.test(s)) blocks.push({ t: 'gyg', s, w: 0 });
  else if (/^<div class="embed/.test(s)) blocks.push({ t: s.includes('youtube') ? 'video' : 'map', s, w: 0 });
  else if (/^<img/.test(s)) blocks.push({ t: 'img', s, w: 0 });
  else if (/^<figure/.test(s)) blocks.push({ t: 'figure', s, w: 0 });
  else blocks.push({ t: m[1].toLowerCase(), s, w: (strip(s).match(WORD) || []).length });
}
const words = blocks.reduce((n, b) => n + b.w, 0);
const slots = blocks.filter((b) => b.t === 'gyg');
const need = Math.ceil(words / 400);
const firstP = blocks.findIndex((b) => b.t === 'p');
const afterFirstP = blocks[firstP + 1]?.t === 'gyg' && /activities\.frame/.test(blocks[firstP + 1].s);
let gap = 0, maxGap = 0;
for (const b of blocks) { if (b.t === 'gyg') { maxGap = Math.max(maxGap, gap); gap = 0; } else gap += b.w; }
maxGap = Math.max(maxGap, gap);
const glued = blocks.some((b, i) => b.t === 'gyg' && blocks[i + 1]?.t === 'gyg');
const ids = slots.flatMap((b) => (b.s.match(/data-gyg-tour-ids?="([^"]+)"/)?.[1] || '').split(','));
const dup = ids.length - new Set(ids).size;
const gridBad = slots.filter((b) => /activities\.frame/.test(b.s) && (b.s.match(/data-gyg-tour-ids="([^"]+)"/)?.[1] || '').split(',').length !== 4).length;
const lastIsSlot = blocks[blocks.length - 1]?.t === 'gyg';
const pIdx = (t) => blocks.map((b, i) => [b, i]).filter(([b]) => b.t === t).map(([, i]) => i);
const paras = (upto) => blocks.slice(0, upto).filter((b) => b.t === 'p').length;
const vIdx = blocks.findIndex((b) => b.t === 'video'), mIdx = blocks.findIndex((b) => b.t === 'map');
const imgs = [...h.matchAll(/<img\b[^>]*alt="([^"]*)"/gi)].map((x) => x[1]);
const imgOk = imgs.length >= 2 && imgs.slice(0, 2).every((a) => a.toLowerCase().includes(kw.toLowerCase()));
const title = h.match(/<title>([^<]*)/)?.[1] || '';
const desc = h.match(/<meta name="description" content="([^"]*)"/)?.[1] || '';
const analytics = /GetYourGuide Analytics/.test(h.split('</head>')[0]) && /pa\.umd\.production\.min\.js/.test(h.split('</head>')[0]);
const row = (k, v, ok) => console.log(`${ok === false ? 'FAIL' : 'ok  '} ${k}: ${v}`);
row('words (article blocks)', words);
row('widgets', `${slots.length} >= ceil(${words}/400)=${need}`, slots.length >= need);
row('first widget right after paragraph 1 (grid)', afterFirstP, afterFirstP);
row('max gap between widgets', maxGap, maxGap <= 400);
row('widget glued to widget', glued, !glued);
row('bottom widget last', lastIsSlot, lastIsSlot);
row('grids with 4 ids', gridBad === 0, gridBad === 0);
row('id used twice', dup, dup === 0);
row('video after paragraph', vIdx < 0 ? 'none' : paras(vIdx), vIdx >= 0 && paras(vIdx) === 3);
row('map paragraphs after video', mIdx < 0 ? 'none' : paras(mIdx) - paras(vIdx), mIdx >= 0 && paras(mIdx) - paras(vIdx) === 3);
row('images (alt contains keyword)', `${imgs.length}`, imgOk);
row('title / description', `${title.length} / ${desc.length} chars, keyword in description ${desc.toLowerCase().includes(kw.toLowerCase())}`, desc.length >= 110 && desc.length <= 160 && desc.toLowerCase().includes(kw.toLowerCase()));
row('GYG analytics script in head', analytics, analytics);
