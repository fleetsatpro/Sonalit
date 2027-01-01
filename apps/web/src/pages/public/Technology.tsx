import React from 'react';

import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import { Columns, CtaBand, Hero, Section } from '../../components/marketing/PublicPageParts.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/technology');

const STATES = [
  {
    kind: 'Observed',
    meaning: 'Received from a device or recorded by a person, with its source and time.',
    example: 'A GPS position, or a checkpoint logged by a field officer.',
  },
  {
    kind: 'Modelled',
    meaning: 'Calculated from other data.',
    example: 'A satellite’s position worked out from its orbit.',
  },
  {
    kind: 'Inferred',
    meaning: 'A conclusion drawn from the data, for a person to check.',
    example: 'A finding that a GPS signal has frozen.',
  },
  {
    kind: 'Predicted',
    meaning: 'An estimate of what comes next.',
    example: 'An estimated arrival time.',
  },
];

/* Pairs of dimensions, in the order the XD Live Surveillance view names them. */
const DIMENSIONS = [
  {
    group: 'Where and when',
    items: [
      ['Space', 'Coordinates, routes, corridors and risk areas.'],
      ['Time', 'When things were seen, schedules and playback.'],
    ],
  },
  {
    group: 'Who and how it moves',
    items: [
      ['Identity', 'Vehicles, devices, drivers, convoys and shipments.'],
      ['Motion', 'Speed, heading, progress and deviation.'],
    ],
  },
  {
    group: 'How far to trust it',
    items: [
      ['Integrity', 'Where data came from and how fresh it is.'],
      ['Security', 'Risk zones, incidents, checkpoints and lock state.'],
    ],
  },
  {
    group: 'Proof and outlook',
    items: [
      ['Evidence', 'Photos, scans, device readings and audit records.'],
      ['Future state', 'Expected positions, kept apart from observed ones.'],
    ],
  },
];

export default function Technology(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <Hero
        title="How Sonalit handles operational data."
        lead="Where information comes from, how certain it is and who can see it."
        secondary={{ href: '#states', label: 'The four kinds of information' }}
      />

      <Section
        id="states"
        title="Not everything on a screen is equally certain"
        mist
        intro="Sonalit keeps four kinds of information apart. In the app, positions are labelled live, delayed, stale or modelled."
      >
        <table className="s-table">
          <thead>
            <tr>
              <th scope="col">Kind</th>
              <th scope="col">What it means</th>
              <th scope="col">For example</th>
            </tr>
          </thead>
          <tbody>
            {STATES.map((state) => (
              <tr key={state.kind}>
                <th scope="row">{state.kind}</th>
                <td>{state.meaning}</td>
                <td>{state.example}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section
        id="world-model"
        title="Eight dimensions of one operating picture"
        intro="XD Live Surveillance, Sonalit’s corridor view, organises what it shows along eight dimensions."
      >
        <div className="s-dims">
          {DIMENSIONS.map((pair) => (
            <div key={pair.group} className="s-dim-group">
              <p>{pair.group}</p>
              <ul>
                {pair.items.map(([name, detail]) => (
                  <li key={name}>
                    <h3>{name}</h3>
                    <span>{detail}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="s-note">
          What you see in each dimension depends on the data your devices and teams provide.
        </p>
      </Section>

      <Section id="records" title="Who can see what, and what people decide" mist>
        <Columns
          two
          items={[
            {
              title: 'Access by role',
              text: 'What each person can see and do is set by their role.',
            },
            {
              title: 'Separate organisations',
              text: 'Each organisation’s records are kept apart from every other’s.',
            },
            {
              title: 'Container custody',
              text: 'Custody entries are chained together and can be checked for later changes.',
            },
            {
              title: 'People decide',
              text: 'Analysis is there to advise. Incidents are opened by people, not by software.',
            },
          ]}
        />
      </Section>

      <CtaBand />
    </MarketingLayout>
  );
}
