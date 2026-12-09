// Shared keyword-density measure (user 2026-12-03: every keyword page 1% to 4%).
// density = exact page-keyword count / words x 100, same word count as koray-score.
import fs from 'node:fs';

export const MIN_DENSITY = 1;
export const MAX_DENSITY = 4;
export const DIR = 'src/content/pages';

export const slugs = () => fs.readdirSync(DIR).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
export const frontmatter = (slug) => (fs.readFileSync(`${DIR}/${slug}.md`, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/) || ['', ''])[1];
export const keywordOf = (slug) => (frontmatter(slug).match(/^keyword:\s*["']?(.+?)["']?\s*$/m) || [])[1];
export const isDraft = (slug) => /^draft:\s*true\s*$/m.test(frontmatter(slug));

export function measureHtml(h, kw) {
  const t = h.replace(/<(script|style|noscript|svg|header|footer|nav)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'");
  const words = (t.match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) || []).length;
  const count = t.replace(/\s+/g, ' ').toLowerCase().split(kw.toLowerCase()).length - 1;
  return { words, count, density: words ? (100 * count) / words : 0 };
}

export const inBand = (density) => density >= MIN_DENSITY && density <= MAX_DENSITY;
export const cell = (r) => `${r.density.toFixed(2)}% (${r.count})`;
