import React from 'react';

import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import ProductShot from '../../components/marketing/ProductShot.js';
import {
  Columns,
  CtaBand,
  Hero,
  Section,
  Steps,
} from '../../components/marketing/PublicPageParts.js';
import { SHOTS } from '../../components/marketing/shots.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/security-operations');

export default function SecurityOperations(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <Hero
        title="Turn alerts into a coordinated response."
        lead="Alerts arrive in one queue. Your team decides what they mean, responds and keeps the record."
        secondary={{ href: '#signals', label: 'How lost signals are handled' }}
      >
        <ProductShot
          shot={SHOTS.alerts}
          priority
          sizes="(max-width: 1248px) 100vw, 1200px"
          caption="The alert queue, shown with demonstration data."
        />
      </Hero>

      <Section id="response" title="From alert to closed incident">
        <div className="s-flows">
          <Steps
            title="After an alert, people decide what happens next"
            items={[
              { name: 'Alert', detail: 'Raised automatically or from the field' },
              { name: 'Acknowledged', detail: 'Someone takes it on' },
              { name: 'Incident', detail: 'Opened by a person, never automatically' },
              { name: 'Response', detail: 'A crew dispatched from the Command Centre' },
              { name: 'Closed', detail: 'Resolved, with the notes kept' },
            ]}
          />
        </div>
      </Section>

      <Section id="sources" title="What raises an alert" mist>
        <Columns
          items={[
            {
              title: 'People in the field',
              text: 'A panic button and a Dead Man’s Switch on Guardian Android devices.',
            },
            {
              title: 'Movement',
              text: 'Speeding, leaving a geofence and drifting off a planned route.',
            },
            { title: 'Signal', text: 'A tracked device that stops reporting.' },
          ]}
        />
      </Section>

      <Section
        id="signals"
        title="A lost signal is a question, not a verdict"
        intro="Sonalit shows these two problems separately, so your team can check the right thing."
      >
        <Columns
          two
          items={[
            {
              title: 'The device has gone quiet',
              text: 'Nothing has arrived for a while. It could be coverage, power or something worse.',
            },
            {
              title: 'The GPS has frozen',
              text: 'The device is still talking, but its position has stopped changing.',
            },
          ]}
        />
        <p className="s-note">Either one is a reason to check. Neither is proof of an incident.</p>
      </Section>

      <Section id="evidence" title="Go back over what happened" mist>
        <Columns
          two
          items={[
            {
              title: 'Device timeline',
              text: 'For a Guardian device, replay panic alerts, captures, voice messages and movement in order.',
            },
            {
              title: 'Incident record',
              text: 'Severity, status, assignment and notes stay with the incident.',
            },
          ]}
        />
      </Section>

      <CtaBand />
    </MarketingLayout>
  );
}
