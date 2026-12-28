import React from 'react';

import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import { Columns, CtaBand, Hero, Section } from '../../components/marketing/PublicPageParts.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/about');

export default function About(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <Hero
        title="Software for teams that move cargo and keep it safe."
        lead="Sonalit is one platform for fleet management, convoy coordination, container delivery and security operations."
        secondary={{ href: '#products', label: 'What it covers' }}
      />

      <Section
        id="problem"
        title="The problem it works on"
        mist
        intro="One moving load involves a control room, drivers, field officers, yard and port staff, security teams and the cargo owner. When each keeps its own records, nobody sees the whole movement."
      >
        <p className="s-note">Sonalit puts their work on one platform, with access set by role.</p>
      </Section>

      <Section id="products" title="What it covers">
        <Columns
          two
          items={[
            {
              title: 'Fleet Management',
              text: 'Vehicles, drivers, documents, positions and history.',
              link: { href: '/fleet-management', label: 'See fleet management' },
            },
            {
              title: 'Convoy Management',
              text: 'Routes, trucks, field officers and convoy reports.',
              link: { href: '/convoy-management', label: 'See convoy management' },
            },
            {
              title: 'Container Delivery System',
              text: 'Bookings, port clearance, trips and electronic locks.',
              link: { href: '/container-delivery', label: 'See container delivery' },
            },
            {
              title: 'Security Operations',
              text: 'Alerts, incidents, response and device health.',
              link: { href: '/security-operations', label: 'See security operations' },
            },
          ]}
        />
      </Section>

      <Section id="people" title="Who it is for" mist>
        <Columns
          two
          items={[
            {
              title: 'Fleet and transport managers',
              text: 'Keeping vehicles and drivers in order.',
            },
            {
              title: 'Control room and security teams',
              text: 'Watching movements and handling alerts.',
            },
            {
              title: 'Field officers, yard and port staff',
              text: 'Recording what happens where it happens.',
            },
            { title: 'Cargo owners', text: 'Following their own shipments and documents.' },
          ]}
        />
        <p className="s-note">
          <a className="s-link" href="/technology">
            How Sonalit handles operational data
          </a>
        </p>
      </Section>

      <CtaBand />
    </MarketingLayout>
  );
}
