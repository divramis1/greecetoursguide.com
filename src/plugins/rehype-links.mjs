// Internal links resolve against the topical map.
// - slug not in the map            -> build error (typo guard)
// - slug in the map, page not yet written -> the link is dropped to plain text (no dead links)
// - slug published                  -> link stays
import fs from 'node:fs';
import path from 'node:path';

const map = JSON.parse(fs.readFileSync(path.resolve('src/data/topical-map.json'), 'utf8'));
const inMap = new Set(map.nodes.map((n) => n.slug));
const dir = path.resolve('src/content/pages');
const published = () =>
  new Set(fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)) : []);

function walk(node, parent, fn) {
  (node.children || []).forEach((c, i) => {
    walk(c, node, fn);
    fn(c, node, i);
  });
}

export default function rehypeLinks() {
  return (tree, file) => {
    const live = published();
    const where = file.path || 'page';
    const seen = new Set();
    walk(tree, null, (n, parent, i) => {
      if (n.type !== 'element' || n.tagName !== 'a') return;
      const href = String(n.properties?.href || '');
      if (!href.startsWith('/')) return;
      const slug = href.replace(/^\/|\/$/g, '');
      if (slug === '') return;
      if (!inMap.has(slug)) throw new Error(`[links] ${where}: "${href}" is not a node of the topical map`);
      if (seen.has(slug)) throw new Error(`[links] ${where}: "${href}" linked twice`);
      seen.add(slug);
      if (!live.has(slug)) parent.children.splice(i, 1, ...n.children);
    });
    if (file.data?.astro?.frontmatter) file.data.astro.frontmatter.internalLinks = [...seen].filter((s) => live.has(s)).length;
  };
}
