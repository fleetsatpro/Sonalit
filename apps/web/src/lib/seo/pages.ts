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
    'Sonalit builds fleet, convoy and container delivery operations software for logistics and field-security teams.',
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
    title: 'Sonalit | Connected Fleet, Convoy, Container & Security Operations',
    description:
      'One operational platform for fleet management, convoy coordination, container delivery and security operations. Explore Sonalit products and architecture.',
    priority: 1.0,
    changefreq: 'weekly',
    jsonLd: [ORGANIZATION, WEBSITE],
  },
  {
    path: '/fleet-management',
    title: 'Fleet Management Platform | Sonalit',
    description:
      'Run fleet operations from live GPS and journey replay through vehicle, driver and device management, geofences, shifts, maintenance, fuel, claims and reporting.',
    breadcrumb: 'Fleet Management',
    priority: 0.9,
    changefreq: 'monthly',
  },
  {
    path: '/convoy-management',
    title: 'Convoy Management Platform | Sonalit',
    description:
      'Plan convoy routes and corridors, coordinate Convoy Field Officers, review movement exceptions and keep field updates with the operational record.',
    breadcrumb: 'Convoy Management',
    priority: 0.9,
    changefreq: 'monthly',
  },
  {
    path: '/container-delivery',
    title: 'Container Delivery System | Sonalit',
    description:
      'Connect container bookings, trip records, yard and port workflows, electronic-lock events, custody activity and proof-of-delivery records.',
    breadcrumb: 'Container Delivery',
    priority: 0.9,
    changefreq: 'monthly',
  },
  {
    path: '/security-operations',
    title: 'Security Operations Platform | Sonalit',
    description:
      'Review operational alerts with movement, device and geographic context. Coordinate response activity and keep incident chronology and supporting records together.',
    breadcrumb: 'Security Operations',
    priority: 0.9,
    changefreq: 'monthly',
  },
  {
    path: '/technology',
    title: 'Sonalit Technology | Platform Architecture & 8D World Model',
    description: 'Understand how Sonalit connects four product domains, shared intelligence capabilities, role-specific application surfaces and distinct information certainty states.',
    breadcrumb: 'Technology',
    priority: 0.7,
    changefreq: 'monthly',
  },
  {
    path: '/about',
    title: 'About Sonalit | Fleet & Logistics Operations Technology',
    description:
      'Sonalit connects fleet movement, container custody, security and spatial intelligence across control rooms, field teams, Guardian, CDS and cargo-owner portals.',
    breadcrumb: 'About',
    priority: 0.6,
    changefreq: 'monthly',
  },
  {
    path: '/contact',
    title: 'Contact Sonalit | Fleet & Logistics Operations',
    description:
      'Contact Sonalit about fleet, convoy, container delivery, spatial intelligence or security operations, or request access to the operational platform.',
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
