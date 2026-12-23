import React from 'react';
import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import { ContentSection, ContactBand, DetailList, InlineProductLinks, PageIntro, ProcessFlow } from '../../components/marketing/PublicPageParts.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/fleet-management');

export default function FleetManagement(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <div className="redesign-detail-page">
        <PageIntro eyebrow="PRODUCT / 01 — FLEET MANAGEMENT" title="Know the vehicle. Read the movement."
          description="A usable fleet record links each vehicle to its driver, tracking device, journey and day-to-day running history. That is the context behind every position and assignment."
          marker="FLEET OPERATIONS" />
        <ContentSection id="fleet-visibility" index="01" eyebrow="MOVEMENT" title="A position needs a history."
          description="A map pin is only the latest point in a longer record. Review available GPS updates against the vehicle, timestamp and journey trail; use replay and geofence events to understand the sequence.">
          <div className="detail-columns">
            <div><h3>Movement visibility</h3><p>Follow a vehicle across map views, examine the recorded trail and step back through journey history. Geofence entries and exits add a geographic event to that timeline; signal freshness helps explain gaps.</p></div>
            <DetailList items={['Map-based GPS position review when device data is available', 'Historical journey records, trails and replay', 'Geofence entry and exit events for route context', 'Device and signal condition considered alongside position age']} />
          </div>
        </ContentSection>
        <ContentSection id="fleet-identity" index="02" eyebrow="IDENTITY" title="Keep the vehicle, driver and device connected."
          description="A location update becomes actionable when the desk can identify the asset and the people responsible for it. Vehicle, driver and device records form that operational link.">
          <div className="detail-columns">
            <div><h3>Fleet records</h3><p>Match the registration and vehicle type to the assigned driver and tracking device. Shift assignments keep that relationship current as vehicles move between people and jobs.</p></div>
            <DetailList items={['Vehicle records, registration and vehicle type', 'Driver records and assignment information', 'Tracking-device association and device status', 'Shift planning and driver assignment workflows']} />
          </div>
        </ContentSection>
        <ContentSection id="fleet-upkeep" index="03" eyebrow="UPKEEP & REPORTING" title="Bring the work around the vehicle into view."
          description="The fleet record should explain more than where a vehicle went. Maintenance, fuel and claims history gives managers a wider view of how the asset is being used and looked after.">
          <div className="detail-columns">
            <div><h3>Operational administration</h3><p>Review the records that sit around vehicle deployment: service intervals, workshop history, fuel entries and claims. These records complement movement history; they do not replace physical inspection.</p></div>
            <DetailList items={['Maintenance schedules and service records', 'Fuel entries associated with vehicles', 'Claims and incident records', 'Fleet reporting and utilisation review']} />
          </div>
        </ContentSection>
        <section className="connected-note">
          <p className="public-eyebrow">CONNECTED OPERATIONS</p>
          <h2>The vehicle record travels with the operation.</h2>
          <InlineProductLinks links={[{ href: '/convoy-management', label: 'Convoy Management' }, { href: '/security-operations', label: 'Security Operations' }]} />
        </section>
        <ProcessFlow items={[
          { title: 'Assign', detail: 'Connect the vehicle, driver and tracking device.' },
          { title: 'Observe', detail: 'Review available position and geofence events.' },
          { title: 'Reconstruct', detail: 'Use journey history and replay to examine movement.' },
          { title: 'Maintain', detail: 'Keep shifts, maintenance, fuel and claims with the fleet record.' },
        ]} heading="From assignment to a usable fleet history." caption="Illustrative fleet workflow; availability and history depend on device connectivity and recorded source data." />
        <ContactBand title="Put fleet records and movement history in the same conversation." />
      </div>
    </MarketingLayout>
  );
}
