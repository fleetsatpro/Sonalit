import BrandMark from './BrandMark.js';
import { COMPANY_LINKS, PLATFORM_LINKS } from './nav.js';

function isCurrent(currentPath: string, href: string): boolean {
  return currentPath === href;
}

export default function SiteHeader({ currentPath }: { currentPath: string }): React.ReactElement {
  return (
    <nav className="nav" aria-label="Primary">
      <a href="/" className="logo" aria-label="Sonalit — home"><BrandMark /></a>
      <ul className="nav-links">
        <li><details className="nav-dropdown">
          <summary>Platform <span aria-hidden="true">⌄</span></summary>
          <div className="nav-flyout">
            {PLATFORM_LINKS.map((link) => <a key={link.href} href={link.href} aria-current={isCurrent(currentPath, link.href) ? 'page' : undefined}><strong>{link.label}</strong><span>{link.blurb}</span></a>)}
          </div>
        </details></li>
        <li><a href="/technology" aria-current={isCurrent(currentPath, '/technology') ? 'page' : undefined}>Technology</a></li>
        <li><details className="nav-dropdown">
          <summary>Company <span aria-hidden="true">⌄</span></summary>
          <div className="nav-flyout nav-flyout-compact">
            {COMPANY_LINKS.map((link) => <a key={link.href} href={link.href} aria-current={isCurrent(currentPath, link.href) ? 'page' : undefined}><strong>{link.label}</strong><span>{link.blurb}</span></a>)}
          </div>
        </details></li>
      </ul>
      <div className="nav-right">
        <a href="/contact" className="nav-contact">Contact</a>
        <a href="/login" className="btn btn-primary nav-access">Access Platform</a>
        <details className="nav-menu">
          <summary aria-label="Open site navigation">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3.5 7h17M3.5 12h17M3.5 17h17" strokeLinecap="round" /></svg>
          </summary>
          <div className="nav-panel">
            <span className="nav-panel-label">PLATFORM</span>
            {PLATFORM_LINKS.map((link) => <a key={link.href} href={link.href}>{link.label}</a>)}
            <a href="/technology" aria-current={isCurrent(currentPath, '/technology') ? 'page' : undefined}>Technology</a>
            <span className="nav-panel-label">COMPANY</span>
            {COMPANY_LINKS.map((link) => <a key={link.href} href={link.href}>{link.label}</a>)}
            <a href="/login" className="nav-panel-cta">Access Platform</a>
          </div>
        </details>
      </div>
    </nav>
  );
}
