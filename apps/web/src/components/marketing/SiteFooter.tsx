import BrandMark from './BrandMark.js';
import { COMPANY_LINKS, PLATFORM_LINKS } from './nav.js';

export default function SiteFooter(): React.ReactElement {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <a href="/" className="logo" aria-label="Sonalit — home"><BrandMark size={32} /></a>
          <p>One connected platform for fleet, convoy, container and security operations.</p>
          <a href="mailto:ops@sonalit.com" className="footer-email">ops@sonalit.com</a>
        </div>
        <nav className="footer-column" aria-labelledby="footer-platform-heading">
          <h2 id="footer-platform-heading">Platform</h2>
          {PLATFORM_LINKS.map((link) => <a key={link.href} href={link.href}>{link.label}</a>)}
          <a href="/technology">Technology</a>
        </nav>
        <nav className="footer-column" aria-labelledby="footer-company-heading">
          <h2 id="footer-company-heading">Company</h2>
          {COMPANY_LINKS.map((link) => <a key={link.href} href={link.href}>{link.label}</a>)}
        </nav>
        <div className="footer-column">
          <h2>Customer access</h2>
          <a href="/login">Access Platform</a>
          <a href="mailto:support@sonalit.com">Product support</a>
          <span className="footer-muted">support@sonalit.com</span>
        </div>
      </div>
      <div className="footer-bottom"><span>© {year} Sonalit</span><span>Fleet · Convoy · Container · Security</span></div>
    </footer>
  );
}
