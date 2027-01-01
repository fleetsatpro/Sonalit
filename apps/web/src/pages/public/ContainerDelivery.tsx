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

const PAGE = getPageSeo('/container-delivery');

export default function ContainerDelivery(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <Hero
        title="Follow containers from booking to delivery."
        lead="The Container Delivery System keeps bookings, port clearance, trips and electronic locks in one place."
        secondary={{ href: '#trip', label: 'See the stages of a trip' }}
      >
        <ProductShot
          shot={SHOTS.containers}
          priority
          sizes="(max-width: 1248px) 100vw, 1200px"
          caption="The Container Delivery System overview, shown with demonstration data."
        />
      </Hero>

      <Section
        id="trip"
        title="A trip, stage by stage"
        intro="The overview counts delayed trips, locks still to be removed and average transit time."
      >
        <div className="s-flows">
          <Steps
            title="Each trip moves through recorded stages"
            items={[
              { name: 'Booked', detail: 'Customer and containers' },
              { name: 'Assigned', detail: 'Truck and driver' },
              { name: 'Locked', detail: 'Electronic lock fitted' },
              { name: 'On the road', detail: 'Checkpoints and delays' },
              { name: 'Delivered', detail: 'Timed when the lock is removed at port' },
            ]}
          />
        </div>
      </Section>

      <Section id="yard" title="Booking desk, yard and port" mist>
        <Columns
          items={[
            {
              title: 'Booking desk',
              text: 'Take in bookings and keep a register of containers and transport partners.',
            },
            { title: 'Port clearance', text: 'Track clearance before a container moves.' },
            {
              title: 'Yard and port apps',
              text: 'Teams record departures and lock actions on a phone. Updates queue if the signal drops.',
            },
          ]}
        />
      </Section>

      <Section id="custody" title="Locks, custody and documents">
        <Columns
          items={[
            {
              title: 'Electronic locks',
              text: 'Keep a catalogue of your locks. Each trip records when its lock is fitted and removed.',
            },
            {
              title: 'Custody record',
              text: 'Each entry is chained to the one before, and a check flags entries changed afterwards.',
            },
            {
              title: 'Trip documents',
              text: 'A register of delivery orders, bills of lading and customs declarations.',
            },
          ]}
        />
      </Section>

      <CtaBand />
    </MarketingLayout>
  );
}
