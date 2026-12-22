import React from 'react';
import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import { ContentSection, ContactBand, DetailList, InlineProductLinks, PageIntro, ProcessFlow } from '../../components/marketing/PublicPageParts.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/convoy-management');

export default function ConvoyManagement(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <div className="redesign-detail-page">
        <PageIntro eyebrow="PRODUCT / 02 — CONVOY MANAGEMENT" title="Coordinate the convoy with the route and field in view."
          description="Plan vehicle movements, evaluate corridor adherence and bring field-team updates into the operational picture."
          marker="ROUTE & FIELD COORDINATION" />
        <ContentSection id="convoy-planning" index="01" eyebrow="PLAN" title="Start with a route that has operating context."
          description="Convoy workflows include a planned route and corridor, schedule information and route-risk context for planning and dispatch.">
          <div className="detail-columns">
            <div><h3>Route and corridor planning</h3><p>Define the intended movement before departure and retain the parameters used to review it.</p></div>
            <DetailList items={['Planned route and corridor definition', 'Departure and estimated arrival information', 'Time-aware corridor and schedule evaluation', 'Risk context and alternative-route review where available']} />
          </div>
        </ContentSection>
        <ContentSection id="convoy-monitoring" index="02" eyebrow="MONITOR" title="Compare the movement with the plan."
          description="Route deviation and schedule variance are operational observations to review in context, not automatic proof of a security incident.">
          <div className="detail-columns">
            <div><h3>Corridor monitoring</h3><p>Use available position data to review progress against route geometry and timing.</p></div>
            <DetailList items={['Planned route compared with recorded movement', 'Corridor adherence and route-deviation events', 'Schedule variance and exception review', 'Position age and data quality considered with deviations']} />
          </div>
        </ContentSection>
        <ContentSection id="convoy-field" index="03" eyebrow="FIELD COORDINATION" title="Keep field activity in the same journey record."
          description="Convoy Field Officers have a dedicated workflow for assigned movements and field updates.">
          <div className="detail-columns">
            <div><h3>Field workflow</h3><p>Checks and updates made by field teams can be reviewed by the operational desk alongside the planned movement.</p></div>
            <DetailList items={['Convoy Field Officer assignments and day plans', 'Waypoints, field status updates and photographs', 'Seal checks and per-vehicle evidence', 'Operational communications and escalation workflows']} />
          </div>
        </ContentSection>
        <section className="connected-note">
          <p className="public-eyebrow">REVIEW & FOLLOW-THROUGH</p>
          <h2>Recorded checks, events and reports help preserve the movement history.</h2>
          <p>Reporting is based on information recorded during the operation. It should not be read as proof of an event that was never observed or entered.</p>
          <InlineProductLinks links={[{ href: '/fleet-management', label: 'Fleet Management' }, { href: '/security-operations', label: 'Security Operations' }]} />
        </section>
        <ProcessFlow items={[
          { title: 'Plan', detail: 'Route, corridor and schedule.' },
          { title: 'Coordinate', detail: 'Vehicles and field officers.' },
          { title: 'Review', detail: 'Deviations, checks and reports.' },
        ]} caption="Illustrative convoy workflow; the sequence is not a live journey or dispatch status." />
        <ContactBand title="Discuss your convoy and corridor requirements." />
      </div>
    </MarketingLayout>
  );
}
