import React from 'react';

import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import { OPERATIONS_EMAIL, SUPPORT_EMAIL } from '../../components/marketing/nav.js';
import { Columns, Hero, Section } from '../../components/marketing/PublicPageParts.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/contact');

export default function Contact(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <Hero
        title="Tell us about your operation."
        lead="Write to operations about using Sonalit, or to support for help with an account you already have."
        action={false}
      >
        <div className="s-reach">
          <div>
            <h2>Operations enquiries</h2>
            <p>
              Fleet, convoy, container and security work, including if you are evaluating Sonalit.
            </p>
            <a className="s-mail" href={`mailto:${OPERATIONS_EMAIL}`}>
              {OPERATIONS_EMAIL}
            </a>
          </div>
          <div>
            <h2>Product support</h2>
            <p>For existing users: sign-in problems and product issues.</p>
            <a className="s-mail" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
          </div>
        </div>
        <p className="s-note">
          Already have an account?{' '}
          <a className="s-link" href="/login">
            Access platform
          </a>
        </p>
      </Hero>

      <Section id="brief" title="What helps us answer you" mist>
        <Columns
          items={[
            { title: 'What moves', text: 'Vehicles, convoys or containers, and roughly how many.' },
            { title: 'Where', text: 'The countries, routes, yards or ports involved.' },
            { title: 'How you work today', text: 'The tools or manual steps your teams use now.' },
          ]}
        />
      </Section>
    </MarketingLayout>
  );
}
