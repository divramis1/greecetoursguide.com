# Writer brief: greecetoursguide.com tour pages (Koray method)

Site: a GetYourGuide affiliate site for tours in Greece. Your assignment names the page KEYWORD.
Readers are English-speaking travellers who plan a trip. You write ONE slice: only the H2 sections in your assignment. Other writers write the other slices in parallel; slices are joined in numeric order.

## Hard rules
1. Output only Markdown for your sections to the output file in your assignment. No frontmatter, no H1, no intro or outro outside the sections, no images, no tables, no HTML.
2. Each section = `## <H2 exactly as assigned>`, then an **answer block** of 35 to 42 words (one paragraph, plain facts, contains the exact keyword), then body paragraphs, `###` sub-sections and lists.
3. Reading level of a 15-year-old: plain everyday words, proper English, no slang. Paragraphs 30 to 60 words, never more than 60. Sentences 8 to 22 words, subject first, active voice, one fact per sentence.
4. Never start a sentence with: if, when, because, although, though, while, since, unless, whereas, as, after, before, until. Never start a paragraph with: however, moreover, additionally, basically, actually, also so, well, now, today.
5. Never write any of these words (the checker counts them in any case): should, need to, needs to, might, may (also the month: write "the fifth month" or "late spring"), could, would, perhaps, maybe, probably, possibly, likely, generally, usually, typically, often, occasionally, approximately, many, several, some, few, various, numerous, multiple, plenty, a lot, lots, much, countless, tons.
6. Never write: amazing, awesome, incredible, wonderful, stunning, breathtaking, magical, unforgettable, perfect, iconic, hidden gem, must-see.
7. Facts: use only the facts file named in your assignment plus plain definitions you are certain of. Never use its "do not print" part. Do not invent a number, name, distance or rule. No prices, no currency amounts, no opening hours or start times, no phone numbers except official emergency numbers in the facts file, no review counts or ratings, no "free cancellation" promise. Price, duration, group size, language and cancellation window are shown on each GetYourGuide listing.
8. No year numbers. Evergreen: no "this year", "recently", "new", "nowadays".
9. Lists: at least one list per slice, 3 to 7 items, every item starting with the same part of speech.
10. Voice: neutral and expert; third person, or "you" for instructions. No "we" or "I", no opinions, no rhetorical questions, no exclamation marks.
11. 100 percent unique wording. Do NOT open any website or any file of another project or site. The only files you read are this brief and your facts file. Each paragraph adds a new fact; no padding, no repeated sentences. Stay inside your own H2 topics; the assignment lists what other slices own.
12. Keyword (hard): the exact keyword phrase (any capitals, the words side by side, no punctuation between them) appears the number of times your assignment states, no more than 2 above or below. One use sits in every answer block; spread the others through paragraphs and `###` headings so each sentence reads naturally. Do not put it twice in one paragraph.
13. Never write an affiliate or commission disclosure.
14. The page speaks to the traveller, never about research. Never write "source", "sources", "this guide", "the facts", "was not confirmed", "recent sources", "no source names", "according to" or any remark about what could not be checked. A fact that is uncertain or marked [1] in the facts file is left out, or written in the safe wording of its "Do not print" row. Never name a website to "check"; write "the official page" or "the listing" instead.
15. Sentence-final punctuation stays on the same line as the last word. A list item never ends with a full stop on its own line, and a list holds plain items without a stray full stop on a new line.
16. Monastery counts: write "six monasteries remain at Meteora" and "visitors can enter them" and never state how many are occupied, active or inactive. Never write the words "occupied", "inactive" or "extant".
17. Every claim is stated with confidence in plain sentences. No "no source", "the facts do not say", "it is not clear" and no advice to "check a map or a satnav".

## Links
Place exactly the links your assignment names, each once, inside a sentence that explains the linked page: `[anchor](/slug/)`. Anchor = a natural phrase that names the tour. Link nothing else. Never "click here". Never link the homepage `/`: the assembler places that link under the second paragraph of the page.

## Self-check (required)
From `c:\Claude OS\Claude OS\TOPICAL-AUTHORITY-KORAY-TUGBERK\greecetoursguide.com` run `node tools/koray-check.mjs <your file>` and fix every FAIL and warn until it prints CLEAN (a warn about fewer than 3 internal links is fine when you were assigned fewer). Count words and keyword uses:
`node -e "const t=require('fs').readFileSync(process.argv[1],'utf8').replace(/\]\([^)]*\)/g,']');console.log('words',t.match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu).length,'kw',t.replace(/[\[\]*#]/g,' ').replace(/\s+/g,' ').toLowerCase().split(process.argv[2]).length-1)" <your file> "<keyword in lower case>"`
Land between your word target and target plus 5 percent.

## Final report
One line only: file path, word count, keyword count, checker verdict.
