import React from 'react';

import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import ProductShot from '../../components/marketing/ProductShot.js';
import {
  Columns,
  CtaBand,
  FeatureRow,
  Hero,
  Section,
  Steps,
} from '../../components/marketing/PublicPageParts.js';
import { SHOTS } from '../../components/marketing/shots.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/convoy-management');

export default function ConvoyManagement(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <Hero
        title="Plan each convoy and follow every truck."
        lead="Set the route and schedule, assign trucks and field officers, then watch each convoy against its plan."
        secondary={{ href: '#field', label: 'What field officers record' }}
      >
        <ProductShot
          shot={SHOTS.convoys}
          priority
          sizes="(max-width: 1248px) 100vw, 1200px"
          caption="Convoys and their progress, shown with demonstration data."
        />
      </Hero>

      <Section id="plan" title="Before departure" mist>
        <Columns
          items={[
            {
              title: 'Route',
              text: 'Set the origin, destination and the waypoints the convoy should follow.',
            },
            {
              title: 'Trucks and officers',
              text: 'Add trucks from your fleet register and assign Convoy Field Officers.',
            },
            {
              title: 'Client and schedule',
              text: 'Record who the movement is for, its priority and when it should arrive.',
            },
          ]}
        />
      </Section>

      <Section id="road" title="On the road">
        <div className="s-rows">
          <FeatureRow
            title="Every truck against the plan"
            text="The control room sees which trucks need attention without reading through each one."
            facts={[
              'Trucks shown as live, delayed, off route or stale',
              'Arrival time and checkpoints for each convoy',
              'Route alerts that carry the convoy they belong to',
            ]}
          >
            <ProductShot shot={SHOTS.command} caption="Active convoys in the Command Centre." />
          </FeatureRow>
        </div>
      </Section>

      <Section id="field" title="In the field" mist>
        <div className="s-flows">
          <Steps
            title="What a Convoy Field Officer records from their phone"
            items={[
              { name: 'Start of day', detail: 'Photos before the trucks move' },
              { name: 'Checkpoints', detail: 'Each one as the convoy passes it' },
              { name: 'Cargo seals', detail: 'Photographed truck by truck' },
              { name: 'End of day', detail: 'Closing photos' },
            ]}
          />
        </div>
        <p className="s-note">
          Daily convoy reports with photos are produced as PDFs, with a full archive report when the
          convoy completes.
        </p>
      </Section>

      <CtaBand />
    </MarketingLayout>
  );
}
