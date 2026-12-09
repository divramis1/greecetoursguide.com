import { getCollection, type CollectionEntry } from 'astro:content';
import map from '../data/topical-map.json';

const published = async () => (await getCollection('pages')).filter((p) => !p.data.draft && p.id !== 'index');
const link = (p: CollectionEntry<'pages'>) => ({ href: `/${p.id}/`, title: p.data.title, img: p.data.hero?.src });
const byTitle = (a: { title: string }, b: { title: string }) => a.title.localeCompare(b.title);

/** Area pages and tour pages per destination, in topical-map order: the footer menu. */
export async function toursByDestination() {
  const pages = await published();
  return map.destinations
    .map((d) => {
      const here = pages.filter((p) => p.data.destination === d.slug);
      return {
        ...d,
        hub: here.some((p) => p.id === `${d.slug}-tours`) ? `/${d.slug}-tours/` : undefined,
        otherHubs: here.filter((p) => p.data.role === 'hub' && p.id !== `${d.slug}-tours`).map(link).sort(byTitle),
        tours: here.filter((p) => p.data.role !== 'hub').map(link).sort(byTitle),
      };
    })
    .filter((d) => d.hub || d.otherHubs.length > 0 || d.tours.length > 0);
}

export type Crumb = { label: string; href?: string };

/** Breadcrumb trail of a content page: Home, its destination's area page (when it is not that page), then the page itself. */
export async function crumbsOf(entry: CollectionEntry<'pages'>): Promise<Crumb[]> {
  const { destination, title } = entry.data;
  const parentId = destination ? `${destination}-tours` : undefined;
  const parent = parentId && parentId !== entry.id ? (await published()).find((p) => p.id === parentId) : undefined;
  return [{ label: 'Home', href: '/' }, ...(parent ? [{ label: parent.data.title, href: `/${parent.id}/` }] : []), { label: title }];
}

/** The tour pages listed on one area page. */
export async function toursOfHub(hub: CollectionEntry<'pages'>) {
  const { match, destination } = hub.data;
  return (await published())
    .filter((p) => p.data.role !== 'hub' && (match ? p.id.includes(match) : p.data.destination === destination))
    .map(link)
    .sort(byTitle);
}
