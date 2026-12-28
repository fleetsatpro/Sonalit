export interface NavLink {
  href: string;
  label: string;
  short: string;
  icon: string;
  blurb: string;
}

/** Operations enquiries and product support are separate inboxes; keep them that way. */
export const OPERATIONS_EMAIL = 'ops@sonalit.com';
export const SUPPORT_EMAIL = 'support@sonalit.com';

export const PLATFORM_LINKS: NavLink[] = [
  {
    href: '/fleet-management',
    label: 'Fleet Management',
    short: 'Fleet',
    icon: 'fleet',
    blurb: 'Vehicles, drivers and positions.',
  },
  {
    href: '/convoy-management',
    label: 'Convoy Management',
    short: 'Convoys',
    icon: 'convoy',
    blurb: 'Routes, trucks and field officers.',
  },
  {
    href: '/container-delivery',
    label: 'Container Delivery System',
    short: 'Containers',
    icon: 'container',
    blurb: 'Bookings, trips and electronic locks.',
  },
  {
    href: '/security-operations',
    label: 'Security Operations',
    short: 'Security',
    icon: 'security',
    blurb: 'Alerts, incidents and response.',
  },
];

export const COMPANY_LINKS: NavLink[] = [
  {
    href: '/about',
    label: 'About Sonalit',
    short: 'About',
    icon: 'company',
    blurb: 'What Sonalit is and who it is for.',
  },
  {
    href: '/contact',
    label: 'Contact',
    short: 'Contact',
    icon: 'contact',
    blurb: 'Operations enquiries and product support.',
  },
];

export const TECHNOLOGY_LINK: NavLink = {
  href: '/technology',
  label: 'Technology',
  short: 'Technology',
  icon: 'technology',
  blurb: 'How the platform handles operational data.',
};

export const NAV_LINKS: NavLink[] = [...PLATFORM_LINKS, TECHNOLOGY_LINK, ...COMPANY_LINKS];

export function relatedLinks(currentPath: string, limit = 3): NavLink[] {
  return NAV_LINKS.filter((link) => link.href !== currentPath).slice(0, limit);
}
