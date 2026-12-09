// Build gate: one GYG widget for every 400 words of live text. Cannot be bypassed:
// the build FAILS if a page cannot reach ceil(words/400) widgets with distinct ids.
// Widgets are placed at block boundaries so the gap between two widgets is <= wordsPerWidget,
// and the last segment ends in a widget (bottom grid).
import { loadEnv } from 'vite';

const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');
const PARTNER = env.PUBLIC_GYG_PARTNER_ID || '';
const LOCALE = env.PUBLIC_GYG_LOCALE || 'en-US';
const CURRENCY = env.PUBLIC_GYG_CURRENCY || 'EUR';

const WORD = /[\p{L}\p{N}][\p{L}\p{N}'-]*/gu;

function text(node) {
  if (node.type === 'text') return node.value;
  return (node.children || []).map(text).join(' ');
}
const words = (node) => (text(node).match(WORD) || []).length;

function gridNode(ids) {
  return {
    type: 'element',
    tagName: 'div',
    properties: {
      className: ['gyg-slot'],
      dataGygHref: 'https://widget.getyourguide.com/default/activities.frame',
      dataGygTourIds: ids.join(','),
      dataGygLocaleCode: LOCALE,
      dataGygCurrency: CURRENCY,
      dataGygWidget: 'activities',
      dataGygNumberOfItems: '4',
      dataGygPartnerId: PARTNER,
    },
    children: [],
  };
}

function availNode(id) {
  return {
    type: 'element',
    tagName: 'div',
    properties: {
      className: ['gyg-slot', 'gyg-avail'],
      dataGygHref: 'https://widget.getyourguide.com/default/availability.frame',
      dataGygTourId: String(id),
      dataGygLocaleCode: LOCALE,
      dataGygCurrency: CURRENCY,
      dataGygWidget: 'availability',
      dataGygVariant: 'horizontal',
      dataGygPartnerId: PARTNER,
    },
    children: [{ type: 'text', value: 'Powered by GetYourGuide' }],
  };
}

export default function rehypeGyg(opts = {}) {
  const per = opts.wordsPerWidget || 400;
  return (tree, file) => {
    const fm = file.data?.astro?.frontmatter || {};
    if (fm.draft) return;
    const gyg = fm.gyg || {};
    const grids = (gyg.grids || []).map((g) => g.map(String));
    const avail = (gyg.avail || []).map(String);
    const where = file.path || fm.title || 'page';

    // distinct-id gate: no id twice on a page, every grid has exactly 4
    const seen = new Set();
    for (const g of grids) {
      if (g.length !== 4) throw new Error(`[gyg] ${where}: every grid needs 4 ids, got ${g.length}`);
      for (const id of g) {
        if (seen.has(id)) throw new Error(`[gyg] ${where}: id ${id} used twice`);
        seen.add(id);
      }
    }
    for (const id of avail) {
      if (seen.has(id)) throw new Error(`[gyg] ${where}: id ${id} used twice`);
      seen.add(id);
    }

    const blocks = tree.children;
    const total = blocks.reduce((n, b) => n + (b.type === 'element' ? words(b) : 0), 0);
    const needed = Math.max(1, Math.ceil(total / per));
    if (!PARTNER) throw new Error('[gyg] PUBLIC_GYG_PARTNER_ID is empty (set it in .env)');

    // slot supply: grids first (preferred), availability widgets fill the rest
    const supply = [...grids.map((g) => () => gridNode(g)), ...avail.map((id) => () => availNode(id))];

    const out = [];
    let acc = 0;
    let placed = 0;
    const place = () => {
      const make = supply[placed];
      if (!make) {
        throw new Error(
          `[gyg] ${where}: ${total} words need ${needed}+ widgets but only ${supply.length} id slots supplied`,
        );
      }
      const node = make();
      if (placed === 0) node.properties.id = 'book';
      out.push(node);
      placed += 1;
      acc = 0;
    };

    // rule (user 2026-11-19): the first 4-gig grid sits right after the first paragraph, then one at most every `per` words
    let firstDone = false;
    for (const b of blocks) {
      const w = b.type === 'element' ? words(b) : 0;
      if (acc > 0 && acc + w > per) place();
      out.push(b);
      acc += w;
      if (!firstDone && b.type === 'element' && b.tagName === 'p' && w > 0) {
        firstDone = true;
        if (grids.length === 0) throw new Error(`[gyg] ${where}: the first widget (after paragraph 1) must be a 4-gig grid, none supplied`);
        place();
      }
    }
    if (acc > 0) place(); // bottom widget closes the last segment (never two glued)

    if (placed < needed) {
      throw new Error(`[gyg] ${where}: ${placed} widgets < ceil(${total}/${per}) = ${needed}`);
    }
    tree.children = out;
    file.data.astro.frontmatter.gygReport = { words: total, needed, placed };
  };
}
