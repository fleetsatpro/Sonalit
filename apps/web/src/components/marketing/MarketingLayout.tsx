import Seo from '../seo/Seo.js';
import SiteFooter from './SiteFooter.js';
import SiteHeader from './SiteHeader.js';
import '../../styles/marketing-inner-pages.css';
import type { PageSeo } from '../../lib/seo/pages.js';

/**
 * Shared, statically prerendered chrome for Sonalit's public pages.
 * The site-redesign class scopes the new marketing system so it cannot alter
 * authenticated workspace surfaces or their theme tokens.
 */
export default function MarketingLayout({ page, children }: {
  page: PageSeo; children: React.ReactNode;
}): React.ReactElement {
  return (
    <div className="sonalit-public site-redesign" data-page-tone="neutral" data-page-kind={page.path === '/' ? 'home' : 'detail'}>
      <Seo page={page} />
      <div className="bg-base" aria-hidden="true" />
      <div className="page">
        <a href="#main" className="skip">Skip to main content</a>
        <SiteHeader currentPath={page.path} />
        <main id="main">{children}</main>
        <SiteFooter />
      </div>
    </div>
  );
}
