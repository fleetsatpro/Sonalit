import BrandMark from './BrandMark.js';
import {
  COMPANY_LINKS,
  OPERATIONS_EMAIL,
  PLATFORM_LINKS,
  SUPPORT_EMAIL,
  TECHNOLOGY_LINK,
} from './nav.js';

export default function SiteFooter(): React.ReactElement {
  const year = new Date().getFullYear();
  return (
    <footer className="s-footer">
      <div className="s-wrap s-footer-grid">
        <div className="s-footer-col">
          <a href="/" className="s-brand" aria-label="Sonalit home">
            <BrandMark />
          </a>
          <p>Software for fleet, convoy, container and security operations.</p>
        </div>
        <nav className="s-footer-col" aria-labelledby="footer-platform">
          <h2 id="footer-platform">Platform</h2>
          {[...PLATFORM_LINKS, TECHNOLOGY_LINK].map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>
        <nav className="s-footer-col" aria-labelledby="footer-company">
          <h2 id="footer-company">Company</h2>
          {COMPANY_LINKS.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
          <a href="/login">Access platform</a>
        </nav>
        <div className="s-footer-col">
          <h2>Operations enquiries</h2>
          <a href={`mailto:${OPERATIONS_EMAIL}`}>{OPERATIONS_EMAIL}</a>
          <h2>Product support</h2>
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        </div>
      </div>
      <div className="s-wrap">
        <p className="s-footer-base">© {year} Sonalit</p>
      </div>
    </footer>
  );
}
