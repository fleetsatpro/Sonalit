import { SITE_NAME, SITE_ORIGIN, canonicalUrl } from './site.js';

/**
 * Single registry of every crawlable public page.
 *
 * Three consumers read it, which is the whole point of keeping one list:
 *   1. <Seo /> at runtime, so a client-side navigation rewrites the head;
 *   2. scripts/prerender.tsx, which bakes the same tags into static HTML at
 *      build time (social scrapers and non-JS crawlers never run our bundle);
 *   3. the sitemap writer in the same script.
 *
 * Adding a public page means adding it here — nothing else stays in sync by
 * hand. Authenticated application routes are deliberately absent: they are not
 * public, and robots.txt is a crawling hint, never the security boundary.
 */
export interface PageSeo {
  /** Canonical path, no trailing slash (root is exactly '/'). */
  path: string;
  title: string;
  description: string;
  /** Open Graph type — the marketing pages are all `website`. */
  ogType?: string;
  /** Sitemap hints. */
  priority: number;
  changefreq: 'daily' | 'weekly' | 'monthly' | 'yearly';
  /** Extra JSON-LD blocks emitted for this page, beyond the breadcrumb. */
  jsonLd?: Record<string, unknown>[];
  /** Breadcrumb label; omitted on the home page. */
  breadcrumb?: string;
}

const ORGANIZATION = {
  '@type': 'Organization',
  '@id': `${SITE_ORIGIN}/#organization`,
  name: SITE_NAME,
  url: `${SITE_ORIGIN}/`,
  logo: `${SITE_ORIGIN}/icon-512.png`,
  description:
    'Sonalit is a software platform for fleet management, convoy coordination, container delivery and security operations.',
} as const;

const WEBSITE = {
  '@type': 'WebSite',
  '@id': `${SITE_ORIGIN}/#website`,
  name: SITE_NAME,
  url: `${SITE_ORIGIN}/`,
  publisher: { '@id': `${SITE_ORIGIN}/#organization` },
  inLanguage: 'en',
} as const;

export const PUBLIC_PAGES: PageSeo[] = [
  {
    path: '/',
    title: 'Sonalit | Fleet, Convoy, Container and Security Operations',
    description:
      'One platform for fleet management, convoy coordination, container delivery and security operations. See where vehicles and containers are.',
    priority: 1.0,
    changefreq: 'weekly',
    jsonLd: [ORGANIZATION, WEBSITE],
  },
  {
    path: '/fleet-management',
    title: 'Fleet Management | Sonalit',
    description:
      'Live vehicle positions on one map, with drivers, insurance and inspection dates, trip replay, geofences, maintenance, fuel and claims.',
    breadcrumb: 'Fleet Management',
    priority: 0.9,
    changefreq: 'monthly',
  },
  {
    path: '/convoy-management',
    title: 'Convoy Management | Sonalit',
    description:
      'Plan convoy routes and schedules, assign trucks and Convoy Field Officers, follow each truck against the plan and keep photos and reports.',
    breadcrumb: 'Convoy Management',
    priority: 0.9,
    changefreq: 'monthly',
  },
  {
    path: '/container-delivery',
    title: 'Container Delivery System | Sonalit',
    description:
      'Follow containers from booking to delivery, with port clearance, trip stages, electronic locks, custody records and yard and port apps.',
    breadcrumb: 'Container Delivery',
    priority: 0.9,
    changefreq: 'monthly',
  },
  {
    path: '/security-operations',
    title: 'Security Operations | Sonalit',
    description:
      'One alert queue for panic, speed, geofence, route and lost-signal alerts. Acknowledge, open incidents, dispatch crews and keep the record.',
    breadcrumb: 'Security Operations',
    priority: 0.9,
    changefreq: 'monthly',
  },
  {
    path: '/technology',
    title: 'Data, Certainty and Access | Sonalit',
    description:
      'How Sonalit separates observed, modelled, inferred and predicted information, what its corridor view covers, and who can see what.',
    breadcrumb: 'Technology',
    priority: 0.7,
    changefreq: 'monthly',
  },
  {
    path: '/about',
    title: 'About Sonalit',
    description:
      'Sonalit is one platform for teams that move cargo and keep it safe: fleet management, convoys, container delivery and security operations.',
    breadcrumb: 'About',
    priority: 0.6,
    changefreq: 'monthly',
  },
  {
    path: '/contact',
    title: 'Contact Sonalit',
    description:
      'Write to Sonalit operations about fleet, convoy, container and security work, or to product support for help with an existing account.',
    breadcrumb: 'Contact',
    priority: 0.6,
    changefreq: 'monthly',
  },
];

export function getPageSeo(path: string): PageSeo {
  const normalised = path === '/' ? '/' : path.replace(/\/+$/, '');
  const page = PUBLIC_PAGES.find((p) => p.path === normalised);
  if (!page) throw new Error(`No public page metadata registered for "${path}"`);
  return page;
}

/** JSON-LD blocks for a page: its own graph plus a breadcrumb where it has one. */
export function jsonLdFor(page: PageSeo): Record<string, unknown>[] {
  const blocks = [...(page.jsonLd ?? [])];
  if (page.breadcrumb) {
    blocks.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: page.breadcrumb, item: canonicalUrl(page.path) },
      ],
    });
  }
  return blocks;
}
