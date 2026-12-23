import React from 'react';
import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import { ContentSection, ContactBand, DetailList, InlineProductLinks, PageIntro, ProcessFlow } from '../../components/marketing/PublicPageParts.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/convoy-management');

export default function ConvoyManagement(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <div className="redesign-detail-page">
        <PageIntro eyebrow="PRODUCT / 02 — CONVOY MANAGEMENT" title="Keep the convoy tied to its plan, people and proof."
          description="Build a convoy around a defined corridor, assigned vehicles and field responsibilities. Then compare the recorded journey with the plan and retain the evidence created along the way."
          marker="ROUTE & FIELD COORDINATION" />
        <ContentSection id="convoy-planning" index="01" eyebrow="PLAN" title="Give the movement a clear plan before departure."
          description="The dispatch record brings the route, corridor, waypoints and schedule into one planning view. Where route-risk information is available, it can inform the choice before the convoy is released.">
          <div className="detail-columns">
            <div><h3>Route and corridor planning</h3><p>Set the intended corridor and waypoints, review available route alternatives and record the timing assumptions used by dispatch. That becomes the reference for later review.</p></div>
            <DetailList items={['Planned route, corridor geometry and waypoints', 'Risk-ranked route alternatives before dispatch where available', 'Departure and estimated arrival context', 'Time-aware corridor evaluation for schedule and off-route deviation']} />
          </div>
        </ContentSection>
        <ContentSection id="convoy-monitoring" index="02" eyebrow="MONITOR" title="See where the journey follows—or leaves—the plan."
          description="A variance is a reason to look closer, not a verdict. Review the position age, device condition, corridor geometry and schedule before deciding what an exception means.">
          <div className="detail-columns">
            <div><h3>Corridor monitoring</h3><p>Compare available GPS updates with the planned route and expected timing. A stale or missing position should remain visible as a data limitation, not be mistaken for proof of a vehicle event.</p></div>
            <DetailList items={['Planned route compared with recorded movement', 'Corridor adherence and route-deviation events', 'Schedule variance and exception review', 'Position age and data quality considered with deviations']} />
          </div>
        </ContentSection>
        <ContentSection id="convoy-field" index="03" eyebrow="FIELD COORDINATION" title="Keep field checks beside the convoy timeline."
          description="Field officers work against assigned movements and day plans. Their checkpoint updates and submitted evidence can then be reviewed by dispatch alongside the planned journey.">
          <div className="detail-columns">
            <div><h3>Field workflow</h3><p>A checkpoint is more useful when the desk can see who recorded it, which truck it concerned and what supporting evidence was submitted.</p></div>
            <DetailList items={['Convoy Field Officer (CFO) assignments and day plans', 'Checkpoint and waypoint status updates with photographs', 'Seal checks and evidence recorded per convoy truck', 'Operational broadcasts, escalation and daily convoy reports']} />
          </div>
        </ContentSection>
        <section className="connected-note">
          <p className="public-eyebrow">REVIEW & FOLLOW-THROUGH</p>
          <h2>Keep the record intact after the convoy moves.</h2>
          <p>Reports are built from recorded updates, events and evidence. They describe what was entered during the operation—not events that were never observed or recorded.</p>
          <InlineProductLinks links={[{ href: '/fleet-management', label: 'Fleet Management' }, { href: '/security-operations', label: 'Security Operations' }]} />
        </section>
        <ProcessFlow items={[
          { title: 'Plan', detail: 'Compare route options, corridor and schedule.' },
          { title: 'Dispatch', detail: 'Assign convoy vehicles and field officers.' },
          { title: 'Verify', detail: 'Record checkpoints, photos and per-truck seal checks.' },
          { title: 'Reconstruct', detail: 'Review deviations, daily reports and supporting evidence.' },
        ]} heading="From route plan to reviewed convoy record." caption="Illustrative convoy workflow; the sequence is not a live dispatch or proof that an event occurred." />
        <ContactBand title="Review your convoy planning and field-control requirements." />
      </div>
    </MarketingLayout>
  );
}
