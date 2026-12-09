// Site-wide settings.
export const siteName = 'Greece Tours Guide';

/** Homepage pictures: each opens the area page that lists that area's tours. Seeded destinations; the final set follows the top-100 income sweep. */
export const places: { name: string; hub: string; img: string; note: string }[] = [];

/** `match` picks the homepage H2 a footer link points to (first heading that contains it). */
export const menu = [
  { label: 'Itineraries', match: '10 and 14' },
  { label: 'Best time', match: 'best time' },
  { label: 'Booking', match: 'book' },
  { label: 'FAQ', match: 'ask' },
];

export function anchorFor(headings: { depth: number; slug: string; text: string }[], match: string): string {
  const h = headings.find((x) => x.depth === 2 && x.text.toLowerCase().includes(match.toLowerCase()));
  return h ? `#${h.slug}` : '#destinations';
}

/** Contact line shown in the top bar and on the Contact page (same values, one place). Empty email = no email line anywhere. */
export const contact = { whatsapp: '306972364387', phone: '+30 697 236 4387', person: 'Yannis', email: '' };

/** Footer tour list: only these links appear in the footer (/tours/, area pages and the Site Map list every page). Empty until ordered. */
export const footerFrozen = new Set<string>([]);

/** Information pages: footer menu and Site Map, in this order. */
export const infoPages = [
  { href: '/site-map/', label: 'Site Map' },
  { href: '/about-us/', label: 'About Us' },
  { href: '/contact-us/', label: 'Contact' },
  { href: '/cookies-policy/', label: 'Cookies Policy' },
  { href: '/privacy-policy/', label: 'Privacy Policy' },
];
