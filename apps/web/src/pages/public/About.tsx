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
          title="Connected context for complex logistics operations."
          description="Sonalit is an operational platform designed to connect vehicle movements, convoy coordination, container custody and security response. It brings the records needed by dispatchers, field teams and managers into a shared working picture."
          marker="FLEET · CONVOY · CONTAINER · SECURITY"
        />

        <ContentSection
          id="about-purpose"
          index="01"
          eyebrow="THE OPERATION"
          title="The work crosses teams, assets and systems."
          description="A single movement can involve a vehicle, driver, route, container, field team and response desk. Each group needs useful information without losing the context held by the others."
        >
          <div className="about-statement">
            <p className="about-statement-large">Sonalit brings operational records into one connected view.</p>
            <div>
              <p>Vehicle identity gives a position meaning. Route context helps explain a movement. Custody records show where responsibility changes. Incident chronology keeps an alert and the response that followed it distinct.</p>
              <p className="editorial-note">The available picture depends on the data sources, workflows and permissions configured for each operation.</p>
            </div>
          </div>
        </ContentSection>

        <ContentSection
          id="about-products"
          index="02"
          eyebrow="THE PLATFORM"
          title="Four product areas built around the work."
          description="These are the principal customer-facing product domains. Shared intelligence and role-specific application surfaces support them; they are not additional products competing with the four."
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
          title="Different roles need different working surfaces."
          description="Operational control, field work and customer visibility have different requirements. The platform architecture describes role-specific application surfaces for those responsibilities."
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
          title="Keep evidence, interpretation and decisions distinct."
          description="Operational records are more useful when their origin and certainty remain clear."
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
          title="Tell us how your operation is organised."
          description="Start a conversation about the fleet, cargo movements, field responsibilities and security workflows your teams manage."
        />
      </div>
    </MarketingLayout>
  );
}
