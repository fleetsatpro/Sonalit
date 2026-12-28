import BrandMark from './BrandMark.js';
import { COMPANY_LINKS, PLATFORM_LINKS, TECHNOLOGY_LINK, type NavLink } from './nav.js';

const BAR_LINKS: NavLink[] = [
  ...PLATFORM_LINKS,
  TECHNOLOGY_LINK,
  ...COMPANY_LINKS.filter((link) => link.href === '/about'),
];
const MENU_LINKS: NavLink[] = [...PLATFORM_LINKS, TECHNOLOGY_LINK, ...COMPANY_LINKS];

/**
 * One header for every public page. Wide screens show the links in the bar;
 * narrower screens show the same destinations in a native <details> menu, so it
 * opens without any JavaScript.
 */
export default function SiteHeader({ currentPath }: { currentPath: string }): React.ReactElement {
  const current = (href: string) => (currentPath === href ? ('page' as const) : undefined);

  return (
    <header className="s-header">
      <div className="s-wrap s-header-row">
        <a href="/" className="s-brand" aria-label="Sonalit home">
          <BrandMark />
        </a>
        <nav className="s-nav" aria-label="Primary">
          {BAR_LINKS.map((link) => (
            <a key={link.href} href={link.href} aria-current={current(link.href)}>
              {link.short}
            </a>
          ))}
        </nav>
        <div className="s-header-actions">
          <a href="/login" className="s-btn s-btn-night">
            Access platform
          </a>
          <a href="/contact" className="s-btn s-btn-gold s-contact">
            Contact us
          </a>
          <details className="nav-menu">
            <summary aria-label="Menu">
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </summary>
            <nav className="s-menu" aria-label="Primary menu">
              {MENU_LINKS.map((link) => (
                <a key={link.href} href={link.href} aria-current={current(link.href)}>
                  {link.label}
                </a>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
