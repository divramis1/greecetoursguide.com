// Inline image after the 2nd paragraph of H2 section N (frontmatter inline.section, default 3).
// Video embed after the 3rd paragraph of the body, map embed 3 paragraphs after the video (house rule).
// Frontmatter: video: { id, title }  map: { q, z, label }. Real iframes, lazy loaded, 16:9 boxes with reserved height.
const iframe = (cls, props) => ({
  type: 'element',
  tagName: 'div',
  properties: { className: ['embed', cls] },
  children: [{ type: 'element', tagName: 'iframe', properties: { loading: 'lazy', allowFullScreen: true, ...props }, children: [] }],
});

const figure = (img) => ({
  type: 'element',
  tagName: 'figure',
  properties: { className: ['inline-img'] },
  children: [{ type: 'element', tagName: 'img', properties: { src: img.src, alt: img.alt, width: img.width, height: img.height, loading: 'lazy', decoding: 'async' }, children: [] }],
});

export default function rehypeEmbeds() {
  return (tree, file) => {
    const fm = file.data?.astro?.frontmatter || {};
    if (fm.draft || (!fm.video && !fm.map && !fm.inline)) return;
    const where = file.path || 'page';
    const out = [];
    let p = 0, videoAt = -1, mapAt = -1, h2n = 0, inSec = 0, inlineDone = false;
    for (const b of tree.children) {
      out.push(b);
      if (b.type === 'element' && b.tagName === 'h2') { h2n += 1; inSec = 0; }
      if (b.type !== 'element' || b.tagName !== 'p') continue;
      p += 1;
      inSec += 1;
      if (fm.inline && !inlineDone && h2n === (fm.inline.section ?? 3) && inSec === 2) { out.push(figure(fm.inline)); inlineDone = true; }
      if (fm.video && videoAt < 0 && p === 3) {
        videoAt = p;
        out.push(iframe('embed-video', {
          src: `https://www.youtube.com/embed/${fm.video.id}`,
          title: fm.video.title,
          width: 1200,
          height: 675,
          allow: 'accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
          referrerPolicy: 'strict-origin-when-cross-origin',
        }));
      } else if (fm.map && videoAt > 0 && mapAt < 0 && p === videoAt + 3) {
        mapAt = p;
        out.push(iframe('embed-map', {
          src: `https://maps.google.com/maps?q=${encodeURIComponent(fm.map.q)}&z=${fm.map.z}&output=embed`,
          title: `Map of ${fm.map.label}`,
          width: 1200,
          height: 675,
          referrerPolicy: 'no-referrer-when-downgrade',
        }));
      }
    }
    if (fm.inline && !inlineDone) throw new Error(`[embeds] ${where}: no 2nd paragraph in H2 section ${fm.inline.section ?? 3} for the inline image`);
    if (fm.video && videoAt < 0) throw new Error(`[embeds] ${where}: fewer than 3 paragraphs, no place for the video`);
    if (fm.map && mapAt < 0) throw new Error(`[embeds] ${where}: fewer than 6 paragraphs, no place for the map`);
    tree.children = out;
  };
}
