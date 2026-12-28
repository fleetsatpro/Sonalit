import React from 'react';

import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import ProductShot from '../../components/marketing/ProductShot.js';
import {
  Columns,
  CtaBand,
  FeatureRow,
  Hero,
  Section,
} from '../../components/marketing/PublicPageParts.js';
import { SHOTS } from '../../components/marketing/shots.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/fleet-management');

export default function FleetManagement(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <Hero
        title="See where your vehicles are and who is driving them."
        lead="Fleet Management puts live positions on one map, with each vehicle’s driver, documents and history behind them."
        secondary={{ href: '#register', label: 'See the vehicle register' }}
      >
        <ProductShot
          shot={SHOTS.liveMap}
          priority
          sizes="(max-width: 1248px) 100vw, 1200px"
          caption="The live map, shown with demonstration data."
        />
      </Hero>

      <Section id="register" title="Vehicles, drivers and documents together" mist>
        <div className="s-rows">
          <FeatureRow
            title="One register"
            text="Every vehicle with its registration, type, region, assigned driver and last report."
            facts={[
              'Insurance and inspection expiry dates beside each vehicle',
              'Status: active, idle, in maintenance or offline',
              'Export the register when you need it elsewhere',
            ]}
          >
            <ProductShot shot={SHOTS.fleet} />
          </FeatureRow>
        </div>
      </Section>

      <Section id="history" title="History you can go back to">
        <Columns
          two
          items={[
            { title: 'Trip replay', text: 'Play a vehicle’s recorded journey back on the map.' },
            {
              title: 'Geofences and routes',
              text: 'Record when a vehicle leaves an area, stays too long or drifts off its route.',
            },
            {
              title: 'Maintenance, fuel and claims',
              text: 'Service schedules, fuel entries with anomaly checks, and claims.',
            },
            { title: 'Shifts', text: 'Plan and record driver shifts.' },
          ]}
        />
      </Section>

      <Section id="connected" title="The same vehicle across the platform" mist>
        <Columns
          two
          items={[
            {
              title: 'In convoys',
              text: 'Convoy trucks are added from your vehicle register.',
              link: { href: '/convoy-management', label: 'See convoy management' },
            },
            {
              title: 'In alerts',
              text: 'Speed, geofence and route alerts point back to the vehicle.',
              link: { href: '/security-operations', label: 'See security operations' },
            },
          ]}
        />
      </Section>

      <CtaBand />
    </MarketingLayout>
  );
}
