import React from 'react';

import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import ProductShot, { type Pin } from '../../components/marketing/ProductShot.js';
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

const PAGE = getPageSeo('/');

const COMMAND_PINS: Pin[] = [
  {
    left: 1.6,
    top: 12.4,
    text: 'Vehicles reporting, active convoys, open incidents and open alerts.',
  },
  { left: 1.6, top: 22.6, text: 'Each convoy with its route, arrival time and checkpoints.' },
  { left: 24.1, top: 22.6, text: 'Reported vehicle positions on a regional map.' },
  { left: 70.9, top: 22.6, text: 'Alerts waiting for someone to acknowledge and act.' },
];

const PRODUCTS = [
  {
    title: 'Fleet Management',
    href: '/fleet-management',
    label: 'See fleet management',
    shot: SHOTS.liveMap,
    text: 'A live map of vehicles and field devices, backed by a register of vehicles, drivers and documents.',
    facts: [
      'Filter by moving, idle, stopped, SOS or offline',
      'Insurance and inspection expiry dates for each vehicle',
      'Trip replay, maintenance, fuel and claims records',
    ],
  },
  {
    title: 'Convoy Management',
    href: '/convoy-management',
    label: 'See convoy management',
    shot: SHOTS.convoys,
    text: 'Plan the route, then follow every truck until it arrives.',
    facts: [
      'Each truck shown as live, delayed, off route or stale',
      'Convoy Field Officers log checkpoints and cargo-seal photos',
      'Client, priority and schedule for each convoy',
    ],
  },
  {
    title: 'Container Delivery System',
    href: '/container-delivery',
    label: 'See container delivery',
    shot: SHOTS.containers,
    text: 'Bookings, port clearance, trips and electronic locks in one place.',
    facts: [
      'Delayed trips and pending unclamps on one screen',
      'Yard and port apps queue updates when offline',
      'Custody records checked for later edits',
    ],
  },
  {
    title: 'Security Operations',
    href: '/security-operations',
    label: 'See security operations',
    shot: SHOTS.alerts,
    text: 'Alerts queue up for a person to acknowledge, escalate and act on.',
    facts: [
      "Panic button and Dead Man's Switch on Guardian Android devices",
      'Dispatch a response crew from the Command Centre',
      'A lost connection is shown separately from frozen GPS',
    ],
  },
];

export default function Home(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <Hero
        title="One platform for fleets, convoys, containers and security."
        lead="Sonalit shows where your vehicles are, how each convoy is running, where each container is and which alerts need someone to act."
        secondary={{ href: '#platform', label: 'See the platform' }}
      >
        <ProductShot
          shot={SHOTS.command}
          pins={COMMAND_PINS}
          priority
          sizes="(max-width: 1248px) 100vw, 1200px"
          caption="The Command Centre, shown with demonstration data."
        />
      </Hero>

      <Section id="platform" title="What you can run on Sonalit" mist>
        <div className="s-rows">
          {PRODUCTS.map((product) => (
            <FeatureRow
              key={product.href}
              title={product.title}
              text={product.text}
              facts={product.facts}
              link={{ href: product.href, label: product.label }}
            >
              <ProductShot shot={product.shot} />
            </FeatureRow>
          ))}
        </div>
      </Section>

      <Section id="records" title="How the records connect">
        <div className="s-flows">
          <Steps
            title="On the road"
            items={[
              { name: 'Vehicle', detail: 'From your fleet register' },
              { name: 'Convoy', detail: 'Its trucks, route and client' },
              { name: 'Alert', detail: 'Linked to the vehicle and convoy' },
              { name: 'Incident', detail: 'Raised from the alert' },
            ]}
          />
          <Steps
            title="For containers"
            items={[
              { name: 'Booking', detail: 'The customer and containers' },
              { name: 'Trip', detail: 'Truck, driver and electronic lock' },
              { name: 'Delivery', detail: 'Delivery time and lock removal recorded' },
            ]}
          />
        </div>
      </Section>

      <Section id="people" title="For the control room, the field and your customers" mist>
        <Columns
          items={[
            {
              title: 'Control room',
              text: 'The Command Centre, live map, convoy board and alert queue, in a web browser.',
            },
            {
              title: 'Field teams',
              text: 'Apps for Convoy Field Officers, yard and port teams and response crews.',
            },
            {
              title: 'Cargo owners',
              text: 'A portal to follow their own shipments, with documents and proof of delivery.',
            },
          ]}
        />
        <p className="s-note">
          Access is set by role, and each organisation&rsquo;s records are kept separate.{' '}
          <a className="s-link" href="/technology">
            How Sonalit handles operational data
          </a>
        </p>
      </Section>

      <CtaBand />
    </MarketingLayout>
  );
}
