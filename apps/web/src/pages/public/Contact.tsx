import React from 'react';
import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/contact');

export default function Contact(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <div className="redesign-detail-page contact-page">
        <header className="public-page-intro contact-intro">
          <div className="public-page-intro-copy">
            <p className="public-eyebrow">COMPANY / CONTACT</p>
            <h1>Start with the operation you need to manage.</h1>
            <p className="public-lead">Tell us what moves, who is involved and where your teams need better operational context. Choose the contact route that matches your enquiry.</p>
          </div>
        </header>
        <section className="contact-route-list" aria-label="Contact channels">
          <article className="contact-route">
            <span className="contact-route-number">01 / OPERATIONS</span>
            <div><h2>Business and platform enquiries</h2>
              <p>For product enquiries, operational discussions, demonstration conversations and platform access requests.</p>
              <a className="contact-email" href="mailto:ops@sonalit.io">ops@sonalit.io <span aria-hidden="true">↗</span></a>
            </div>
          </article>
          <article className="contact-route">
            <span className="contact-route-number">02 / PRODUCT SUPPORT</span>
            <div><h2>Existing product support</h2>
              <p>For troubleshooting and help using Sonalit day to day.</p>
              <a className="contact-email" href="mailto:support@sonalit.com">support@sonalit.com <span aria-hidden="true">↗</span></a>
            </div>
          </article>
          <article className="contact-route">
            <span className="contact-route-number">03 / EXISTING CUSTOMERS</span>
            <div><h2>Access the platform</h2>
              <p>Existing users should use the established sign-in route. Teams without credentials can use the access-request pathway on the sign-in screen.</p>
              <a className="btn btn-primary" href="/login">Access Platform <span aria-hidden="true">↗</span></a>
            </div>
          </article>
        </section>
        <section className="contact-guidance">
          <p className="public-eyebrow">HELP US UNDERSTAND THE REQUIREMENT</p>
          <h2>A few practical details make the first conversation more useful.</h2>
          <ul className="detail-list">
            <li>The vehicles, convoys or containers involved.</li>
            <li>The countries, corridors, yards or ports relevant to the operation.</li>
            <li>Which teams need to use the platform.</li>
            <li>The systems or manual processes you use today.</li>
            <li>The part of the workflow that needs better visibility or accountability.</li>
          </ul>
        </section>
      </div>
    </MarketingLayout>
  );
}
