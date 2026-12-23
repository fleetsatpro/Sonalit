import React from 'react';
import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import { PageIntro } from '../../components/marketing/PublicPageParts.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/contact');

export default function Contact(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <div className="redesign-detail-page contact-page">
        <PageIntro
          eyebrow="COMPANY / CONTACT"
          title="Tell us where the operation loses context."
          description="Start with the movement, the teams involved and the hand-offs that are difficult to track. We will direct the enquiry to the right conversation."
          marker="CONTACT & ACCESS"
        />
        <section className="contact-route-list" aria-label="Contact channels">
          <article className="contact-route">
            <span className="contact-route-number">01 / OPERATIONS</span>
            <div><h2>Talk through an operation</h2>
              <p>For fleet, convoy, container or security workflows—and for teams evaluating the platform.</p>
              <a className="contact-email" href="mailto:ops@sonalit.com">ops@sonalit.com <span aria-hidden="true">↗</span></a>
            </div>
          </article>
          <article className="contact-route">
            <span className="contact-route-number">02 / PRODUCT SUPPORT</span>
            <div><h2>Support for existing users</h2>
              <p>For access problems, product issues and help with an established Sonalit workflow.</p>
              <a className="contact-email" href="mailto:support@sonalit.com">support@sonalit.com <span aria-hidden="true">↗</span></a>
            </div>
          </article>
          <article className="contact-route">
            <span className="contact-route-number">03 / EXISTING CUSTOMERS</span>
            <div><h2>Already have an account?</h2>
              <p>Use the platform sign-in to reach your authorised workspace. New users can request access from the sign-in screen.</p>
              <a className="btn btn-primary" href="/login">Access Platform <span aria-hidden="true">↗</span></a>
            </div>
          </article>
        </section>
        <section className="contact-guidance">
          <p className="public-eyebrow">A USEFUL FIRST BRIEF</p>
          <h2>Give us the operating detail that matters.</h2>
          <ul className="detail-list">
            <li>The vehicles, convoys, containers or assets involved.</li>
            <li>The countries, corridors, yards or ports where the work takes place.</li>
            <li>The teams who need to plan, monitor, record or review the work.</li>
            <li>The tools, systems or manual hand-offs you rely on today.</li>
            <li>The point where information is late, fragmented or difficult to verify.</li>
          </ul>
        </section>
      </div>
    </MarketingLayout>
  );
}
