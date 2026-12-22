export interface NavLink {
  href: string; label: string; short: string; icon: string; blurb: string;
}

export const PLATFORM_LINKS: NavLink[] = [
  { href: '/fleet-management', label: 'Fleet Management', short: 'Fleet', icon: 'fleet', blurb: 'Vehicle, driver, device and movement records.' },
  { href: '/convoy-management', label: 'Convoy Management', short: 'Convoy', icon: 'convoy', blurb: 'Routes, corridors and field coordination.' },
  { href: '/container-delivery', label: 'Container Delivery System', short: 'Container', icon: 'container', blurb: 'Bookings, trips, custody and delivery records.' },
  { href: '/security-operations', label: 'Security Operations', short: 'Security', icon: 'security', blurb: 'Alerts, incidents and coordinated response.' },
];

export const COMPANY_LINKS: NavLink[] = [
  { href: '/about', label: 'About Sonalit', short: 'About', icon: 'company', blurb: 'What Sonalit is and the work it supports.' },
  { href: '/contact', label: 'Contact', short: 'Contact', icon: 'contact', blurb: 'Speak with the operations or support team.' },
];

export const TECHNOLOGY_LINK: NavLink = {
  href: '/technology', label: 'Technology', short: 'Technology', icon: 'technology', blurb: 'Platform architecture and the 8D World Model.',
};

export const NAV_LINKS: NavLink[] = [...PLATFORM_LINKS, TECHNOLOGY_LINK, ...COMPANY_LINKS];

export function relatedLinks(currentPath: string, limit = 3): NavLink[] {
  return NAV_LINKS.filter((link) => link.href !== currentPath).slice(0, limit);
}
