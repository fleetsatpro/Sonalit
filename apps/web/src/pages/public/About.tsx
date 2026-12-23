import React from 'react';
import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import {
  ContactBand,
  ContentSection,
  DetailList,
  InlineProductLinks,
  PageIntro,
} from '../../components/marketing/PublicPageParts.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/about');

const PRODUCT_AREAS = [
  ['Fleet Management', 'Vehicle, driver, device and movement records.'],
  ['Convoy Management', 'Planned routes, corridor review and field coordination.'],
  ['Container Delivery System', 'Bookings, trips, yard and port activity, custody and delivery records.'],
  ['Security Operations', 'Alerts, incident chronology and coordinated response.'],
] as const;

export default function About(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <div className="redesign-detail-page">
        <PageIntro
          eyebrow="COMPANY / ABOUT SONALIT"
          title="Built for the decisions between dispatch and delivery."
          description="Sonalit connects fleet movement, convoy coordination, container custody and security response. It gives dispatch, field teams and managers a shared operational record without pretending every source or workflow is the same."
          marker="FLEET · CONVOY · CONTAINER · SECURITY"
        />

        <ContentSection
          id="about-purpose"
          index="01"
          eyebrow="THE OPERATION"
          title="A movement rarely belongs to one team."
          description="A vehicle leaves one team, enters a corridor, carries cargo and passes through field hand-offs. Dispatch, fleet, security and cargo teams each hold part of that story. Sonalit is designed to keep those records related."
        >
          <div className="about-statement">
            <p className="about-statement-large">One movement. Many records. A connected operational story.</p>
            <div>
              <p>A position should identify the vehicle behind it. A route should give the journey context. A hand-over should show where custody changed. And an alert should remain distinct from the response and the decision that followed.</p>
              <p className="editorial-note">The available picture depends on the data sources, workflows and permissions configured for each operation.</p>
            </div>
          </div>
        </ContentSection>

        <ContentSection
          id="about-products"
          index="02"
          eyebrow="THE PLATFORM"
          title="Four product areas. One connected operation."
          description="Fleet, Convoy, Container and Security address different operational responsibilities. Shared intelligence and role-specific application surfaces connect the work across those domains."
        >
          <div className="application-surface-list">
            {PRODUCT_AREAS.map(([title, detail], index) => (
              <div key={title}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <strong>{title}</strong>
                <p>{detail}</p>
              </div>
            ))}
          </div>
          <InlineProductLinks links={[
            { href: '/fleet-management', label: 'Fleet Management' },
            { href: '/convoy-management', label: 'Convoy Management' },
            { href: '/container-delivery', label: 'Container Delivery System' },
            { href: '/security-operations', label: 'Security Operations' },
          ]} />
        </ContentSection>

        <ContentSection
          id="about-people"
          index="03"
          eyebrow="THE PEOPLE"
          title="The same operation looks different from each role."
          description="A dispatcher plans and monitors. A field officer records a checkpoint. A security operator assesses an alert. A cargo owner follows a scoped delivery record. Each role needs a focused surface and the context to hand work to the next team."
        >
          <div className="audience-lines">
            <p><strong>Operations and dispatch</strong><span>Control-room operators, fleet managers and dispatch teams coordinating work.</span></p>
            <p><strong>Field teams</strong><span>Convoy Field Officers, yard and port crews, and response personnel recording activity.</span></p>
            <p><strong>Security teams</strong><span>Operators reviewing alerts, incident context and response chronology.</span></p>
            <p><strong>Cargo owners and clients</strong><span>Users who need scoped visibility into relevant cargo and delivery records.</span></p>
          </div>
          <p className="editorial-note">Available surfaces and information depend on the configured environment and the permissions assigned to each role.</p>
        </ContentSection>

        <ContentSection
          id="about-principles"
          index="04"
          eyebrow="HOW INFORMATION IS HANDLED"
          title="Make it clear what is known—and how it is known."
          description="The source and certainty of a record matter as much as its content. Observations, derived models, analysis and forecasts should never be presented as interchangeable facts."
        >
          <div className="detail-columns">
            <div>
              <h3>Context without false certainty</h3>
              <p>Observed information, derived models, analytical interpretations and predictions should not be presented as though they carry the same level of certainty.</p>
            </div>
            <DetailList items={[
              'Retain source and time context with recorded events',
              'Keep modelled or inferred information identifiable',
              'Separate future estimates from observed movement',
              'Keep consequential operational decisions with authorised people',
            ]} />
          </div>
          <InlineProductLinks links={[{ href: '/technology', label: 'Explore the platform architecture' }]} />
        </ContentSection>

        <ContactBand
          title="Start with the movement your teams need to manage."
          description="Tell us where your operational story begins, which teams take part and where the hand-offs become difficult to see."
        />
      </div>
    </MarketingLayout>
  );
}
