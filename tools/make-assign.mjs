// Write the writer assignments of one page from briefs/spec-<slug>.json.
// usage: node tools/make-assign.mjs <slug>
// spec = { kw, audience, traps, slices: [{ n, lo, hi, uses, facts: ['a','b','c'], h2: [[title, topics]], links: [{ slug, anchor, note }] }] }
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const W = (p) => p.replace(/\//g, '\\');
const slug = process.argv[2];
const spec = JSON.parse(fs.readFileSync(`${ROOT}/briefs/spec-${slug}.json`, 'utf8'));
const KW = spec.kw;
const MODELS = 'Only writer agents use subagent_type "writer" (Sonnet, medium effort). Research, SERP, lookup, media, check and publish agents pass NO model (Haiku), never "sonnet". Never "opus".';
const total = String(spec.slices.length).padStart(2, '0');

for (const s of spec.slices) {
  const nn = String(s.n).padStart(2, '0');
  const facts = s.facts.map((p) => `- Facts: \`${W(ROOT)}\\briefs\\facts-${slug}-${p}.md\` (read it all; never print anything from its "Do not print" table; use the safe wording given there)`).join('\n');
  const others = spec.slices.filter((o) => o.n !== s.n).map((o) => `- slice ${String(o.n).padStart(2, '0')}: ${o.h2.map((h) => h[0]).join(' | ')}`).join('\n');
  const links = s.links?.length
    ? `Place exactly these links, each once, each inside a sentence that tells the reader what the linked page offers (the sentence must read naturally and carry real information; the anchor names the tour or topic). Link nothing else; never link the homepage \`/\`.\n${s.links.map((l) => `- \`[${l.anchor}](/${l.slug}/)\`: ${l.note}`).join('\n')}`
    : 'None in this slice. Do not link anything. Do not mention other pages of the site.';
  const md = `# Assignment: ${slug}, slice ${nn} of ${total}

Agent models line: ${MODELS}

Page KEYWORD: \`${KW}\`
Audience: ${spec.audience}
Language: UK English (travellers, kilometres, colour).

Files (read only these):
- Brief: \`${W(ROOT)}\\tools\\WRITER-BRIEF-PAGES.md\`
${facts}
- Output: \`${W(ROOT)}\\drafts\\${slug}\\${nn}.md\` (create the folder if missing)

Word target: ${s.lo} to ${s.hi} words (about ${Math.round((s.lo + s.hi) / 2 / s.h2.length)} words per H2 section).
Keyword uses: ${s.uses} (the exact phrase \`${KW}\`, no more than 2 above or below), one in every answer block. A heading that holds the phrase counts as a use.
Traps: the words should, need to, may, might, could, would, many, often, usually count as hedges even inside H2 and ### headings; write sub-headings as plain questions ("How do you ...", "What is ...") or labels. A proper noun that equals a hedge word counts too. Never write a price, a currency amount, a start time, a tour duration of one operator or an opening hour. Never write a year. Read brief rules 14 to 17: the page never talks about research or sources, never says what "was not confirmed", never tells the reader to check a named website. Where the facts file marks a fact [1] or lists it under "Do not print", leave it out or use the safe wording. ${spec.traps || ''} Do not use the words amazing, stunning, breathtaking, magical, iconic, perfect or must-see.

## H2 sections (exact text, this order; every H2 starts with its answer block, 35 to 42 words, containing the exact keyword)
${s.h2.map(([t, topics], i) => `${i + 1}. \`## ${t}\`\n   Topics: ${topics}`).join('\n')}

Use \`###\` sub-headings (also questions where natural) and at least one list per slice (3 to 7 items, same part of speech at the start of each item).

## Other slices own (do not repeat their facts)
${others}

## Links
${links}

## Report
One line: file path, word count, keyword count, checker verdict.
`;
  fs.writeFileSync(`${ROOT}/briefs/assign-${slug}-${nn}.md`, md);
}
console.log(`${slug}: ${spec.slices.length} assignments written`);
