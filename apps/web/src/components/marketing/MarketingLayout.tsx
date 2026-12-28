import Seo from '../seo/Seo.js';

import SiteFooter from './SiteFooter.js';
import SiteHeader from './SiteHeader.js';

import type { PageSeo } from '../../lib/seo/pages.js';

/**
 * Shared, statically prerendered chrome for Sonalit's public pages.
 * Every public style is scoped under .site so it cannot alter authenticated
 * workspace screens or their theme tokens.
 */
export default function MarketingLayout({
  page,
  children,
}: {
  page: PageSeo;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div className="site">
      <Seo page={page} />
      <a href="#main" className="s-skip">
        Skip to main content
      </a>
      <SiteHeader currentPath={page.path} />
      <main id="main">{children}</main>
      <SiteFooter />
    </div>
  );
}
