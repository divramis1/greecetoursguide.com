// Koray rules checker (subset of the 55 rules the KB marks machine-checkable).
// usage: node tools/koray-check.mjs <file.md> [--strict]   -> prints a report, exit 1 on AUTO-FAIL
import fs from 'node:fs';

const KB = 'C:/Claude OS/Claude OS/TOPICAL-AUTHORITY-KORAY-TUGBERK/knowledge_base/koray_rules.json';
const R = JSON.parse(fs.readFileSync(KB, 'utf8'));
const d = (k) => (R[k]?._default ?? R[k] ?? []).map((s) => s.toLowerCase());
const T = R.thresholds;
const file = process.argv[2];
const raw = fs.readFileSync(file, 'utf8').replace(/\r/g, '');
const body = raw.replace(/^---[\s\S]*?\n---\n/, '');
const WORD = /[\p{L}\p{N}][\p{L}\p{N}'-]*/gu;
const wc = (s) => (s.match(WORD) || []).length;
const plain = (s) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`>#]/g, '');

const blocks = body.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
const out = { fail: [], warn: [] };
const heads = blocks.filter((b) => /^#{1,6} /.test(b)).map((b) => ({ lvl: b.match(/^#+/)[0].length, t: plain(b.replace(/^#+ /, '')) }));
const paras = blocks.filter((b) => !/^#{1,6} /.test(b));

const h1 = heads.filter((h) => h.lvl === 1).length;
if (h1 !== 0) out.fail.push(`body holds ${h1} H1 (the layout renders the one H1 from frontmatter title)`);
let prev = 1;
for (const h of heads) { if (h.lvl > prev + 1) out.warn.push(`heading skip before "${h.t}"`); prev = h.lvl; }

const qw = d('question_words');
const h2 = heads.filter((h) => h.lvl === 2);
const notQ = h2.filter((h) => !(h.t.trim().endsWith('?') && qw.includes(h.t.trim().split(/\s+/)[0].toLowerCase())));
if (notQ.length) out.warn.push(`${notQ.length}/${h2.length} H2 not a question: ${notQ.slice(0, 3).map((h) => h.t).join(' | ')}`);

// answer block after every H2
let badAns = [];
for (let i = 0; i < blocks.length; i++) {
  if (/^## /.test(blocks[i])) {
    const nxt = blocks[i + 1];
    if (!nxt || /^#{1,6} /.test(nxt)) { badAns.push(blocks[i].slice(3, 50)); continue; }
    const n = wc(plain(nxt));
    if (n < 25 || n > T.answer_block_max_words) badAns.push(`${blocks[i].slice(3, 40)} (${n}w)`);
  }
}
if (badAns.length) out.warn.push(`answer block not 25-${T.answer_block_max_words} words: ${badAns.length} (${badAns.slice(0, 4).join(' | ')})`);

const text = paras.map(plain).join('\n\n');
const count = (list) => {
  const hits = {};
  for (const w of list) {
    // "May" (the month) is capitalised; the hedge "may" is lowercase, so that one word matches case-sensitively
    const m = text.match(new RegExp(`(?<![\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, w === 'may' ? 'gu' : 'giu'));
    if (m) hits[w] = m.length;
  }
  return hits;
};
const fmt = (o) => Object.entries(o).map(([k, v]) => `${k}x${v}`).join(', ');
const hed = count(d('hedges')); if (Object.keys(hed).length) out.warn.push('hedges: ' + fmt(hed));
const vag = count(d('vague_quantifiers')); if (Object.keys(vag).length) out.warn.push('vague quantifiers: ' + fmt(vag));
const op = count(d('opinion_markers')); if (Object.keys(op).length) out.warn.push('opinion markers: ' + fmt(op));

const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
const long = sentences.filter((s) => wc(s) > T.long_sentence_word_limit);
if (long.length) out.warn.push(`${long.length} sentences over ${T.long_sentence_word_limit} words (e.g. "${long[0].slice(0, 70)}...")`);
const cond = new Set(d('conditional_openers')), fill = d('filler_first_words');
const condHits = sentences.filter((s) => cond.has((s.match(WORD) || [''])[0].toLowerCase()));
if (condHits.length) out.warn.push(`${condHits.length} sentences open with a conditional (e.g. "${condHits[0].slice(0, 60)}...")`);
const fillHits = paras.map(plain).filter((p) => fill.some((f) => p.toLowerCase().startsWith(f + ' ') || p.toLowerCase().startsWith(f + ',')));
if (fillHits.length) out.warn.push(`${fillHits.length} paragraphs open with filler`);
const bigP = paras.map(plain).filter((p) => !/^[-*\d]/.test(p) && wc(p) > T.max_paragraph_words);
if (bigP.length) out.warn.push(`${bigP.length} paragraphs over ${T.max_paragraph_words} words`);

const years = text.match(/\b(19|20)\d{2}\b/g);
if (years) out.fail.push('year tokens: ' + [...new Set(years)].join(', '));
if (/application\/ld\+json|"@context"/.test(body)) out.fail.push('in-body JSON-LD');

const links = [...body.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)];
const ban = d('banned_anchors');
const badA = links.filter((l) => ban.includes(l[1].trim().toLowerCase()));
if (badA.length) out.fail.push('banned anchors: ' + badA.map((l) => l[1]).join(', '));
const internal = links.filter((l) => l[2].startsWith('/'));
const entity = 'greece';
const noEnt = internal.filter((l) => !l[1].toLowerCase().includes(entity) && !/koh|phuket|krabi|bangkok|chiang|pattaya|samui|phi phi|similan|hua hin|khao|ayutthaya|lipe|tao|lanta/i.test(l[1]));
if (internal.length < T.min_internal_links) out.warn.push(`only ${internal.length} internal links`);

const words = wc(text);
const ce = (text.match(/greece tours?/gi) || []).length;
console.log(`FILE ${file}`);
console.log(`words ${words} · H2 ${h2.length} · H3 ${heads.filter((h) => h.lvl === 3).length} · internal links ${internal.length} (${new Set(internal.map((l) => l[2])).size} distinct) · "greece tours" x${ce} · widgets needed ${Math.ceil(words / 400)}`);
for (const f of out.fail) console.log('FAIL ' + f);
for (const w of out.warn) console.log('warn ' + w);
if (!out.fail.length && !out.warn.length) console.log('CLEAN');
process.exit(out.fail.length ? 1 : 0);
