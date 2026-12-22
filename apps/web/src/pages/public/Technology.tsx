import React from 'react';
import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import { ContactBand, ContentSection, DetailList, PageIntro } from '../../components/marketing/PublicPageParts.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/technology');
const DIMENSIONS = [
  ['01', 'Space', 'Coordinates, route geometry, corridors and geographic context.'],
  ['02', 'Time', 'Observation timestamps, schedules, event chronology and historical playback.'],
  ['03', 'Identity', 'Vehicles, devices, drivers, convoys, clients, shipments and containers.'],
  ['04', 'Motion', 'Position, speed, heading, progress, deviation and estimated arrival.'],
  ['05', 'Integrity', 'Source provenance, freshness, confidence, uncertainty and conflicts.'],
  ['06', 'Security', 'Risk zones, incidents, restricted areas, checkpoints and lock state.'],
  ['07', 'Evidence', 'Telemetry, field reports, photographs, scans, signatures and audit records.'],
  ['08', 'Future state', 'Expected positions and scenarios, always separated from observed facts.'],
] as const;
const APP_SURFACES = [
  ['Control Room', 'Operational movement, alerts, incidents and coordination.'],
  ['Fleet Workspace', 'Vehicles, drivers, devices, shifts and fleet administration.'],
  ['Convoy Workspace', 'Planning, corridor review and field coordination.'],
  ['CDS Command', 'Container bookings, trips, custody and delivery workflows.'],
  ['Yard and Port Field Apps', 'Role-specific field actions and handover records.'],
  ['Guardian Android', 'Field-device and safety workflows.'],
  ['Intelligence Centre', 'Source review, intelligence analysis and publication workflows.'],
  ['Cargo Owner Portal', 'Scoped visibility into relevant cargo and movement records.'],
] as const;

export default function Technology(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <div className="redesign-detail-page technology-page">
        <PageIntro eyebrow="TECHNOLOGY / PLATFORM ARCHITECTURE" title="A shared model for movement, context and evidence."
          description="Sonalit's architecture brings operational records and relevant context into a consistent picture while keeping source observations, derived information and predictions distinct."
          marker="PLATFORM ARCHITECTURE" />

        <ContentSection id="architecture" index="01" eyebrow="PRODUCT HIERARCHY" title="One platform. Four product domains. Shared capabilities."
          description="The product areas describe the operational work. Shared intelligence provides context across those areas. Role-specific application surfaces give each team an appropriate way to work.">
          <div className="architecture-stack">
            <div className="architecture-tier architecture-platform"><span>PLATFORM</span><strong>Sonalit operational platform</strong></div>
            <div className="architecture-tier-grid">
              <div className="architecture-tier"><span>PRODUCT DOMAINS</span><strong>Fleet · Convoy · Container · Security</strong></div>
              <div className="architecture-tier"><span>SHARED CAPABILITIES</span><strong>Spatial context · Decision support · Evidence</strong></div>
            </div>
            <div className="architecture-tier"><span>APPLICATION SURFACES</span><strong>Control Room · Workspaces · Field Apps · Guardian · Intelligence · Cargo Portal</strong></div>
            <div className="architecture-tier architecture-users"><span>OPERATIONAL USERS</span><strong>Dispatch · Fleet · Field · Yard & Port · Security · Cargo owners</strong></div>
          </div>
          <p className="editorial-note">This diagram explains the product hierarchy, not a deployment topology or a guarantee that every surface is enabled for every customer.</p>
        </ContentSection>

        <ContentSection id="world-model" index="02" eyebrow="8D WORLD MODEL" title="Eight dimensions for examining an operation."
          description="The 8D model is a way to organise spatial, temporal, identity, movement and evidence context. It is not a separate customer-facing product.">
          <ol className="dimension-list">
            {DIMENSIONS.map(([number, title, body]) => <li key={number}><span>{number}</span><h3>{title}</h3><p>{body}</p></li>)}
          </ol>
          <p className="editorial-note">The model is an architectural framework. The availability and quality of each dimension depend on source data, configuration and the operational workflow.</p>
        </ContentSection>

        <ContentSection id="information-states" index="03" eyebrow="DATA INTERPRETATION" title="Not every piece of information has the same certainty."
          description="Operators need to know whether information was received from a source, derived from a model, interpreted analytically or estimated for a future state.">
          <div className="certainty-grid">
            <article className="certainty-item certainty-observed"><span>OBSERVED</span><h3>Received or recorded</h3><p>Information received from an operational source or recorded through a field workflow, with its source and time.</p></article>
            <article className="certainty-item certainty-modelled"><span>MODELLED</span><h3>Derived representation</h3><p>A calculated representation, such as geometry or reconciled position, with uncertainty kept visible where available.</p></article>
            <article className="certainty-item certainty-inferred"><span>INFERRED</span><h3>Analytical interpretation</h3><p>A conclusion drawn from available information. It remains an interpretation for operator review.</p></article>
            <article className="certainty-item certainty-predicted"><span>PREDICTED</span><h3>Estimated future state</h3><p>A forecast or scenario. It must never be represented as an observed event or confirmed position.</p></article>
          </div>
        </ContentSection>

        <ContentSection id="application-surfaces" index="04" eyebrow="APPLICATION SURFACES" title="Interfaces shaped around the people doing the work."
          description="The eight surfaces below are not eight separate products. They are ways different roles interact with the wider platform.">
          <div className="application-surface-list">
            {APP_SURFACES.map(([title, detail], index) => <div key={title}><span>{String(index + 1).padStart(2, '0')}</span><strong>{title}</strong><p>{detail}</p></div>)}
          </div>
        </ContentSection>

        <ContentSection id="human-oversight" index="05" eyebrow="HUMAN OVERSIGHT" title="Analysis supports an operator. It does not replace operational authority."
          description="The XD Live Surveillance architecture describes a world-context surface with deterministic spatial processing and specialist analysis. AI-generated interpretations are advisory and should carry source, confidence and uncertainty context.">
          <div className="detail-columns">
            <div><h3>Operational safeguards</h3><p>Raw evidence remains authoritative. Derived information does not silently rewrite the operational record.</p></div>
            <DetailList items={[
              'Deterministic geospatial processing takes precedence over AI interpretation',
              'Forecast and scenario information remains separate from observations',
              'AI-generated findings are interpretations, not telemetry',
              'Consequential operational actions require human approval',
            ]} />
          </div>
        </ContentSection>

        <ContactBand title="Explore the architecture against your requirements." />
      </div>
    </MarketingLayout>
  );
}
