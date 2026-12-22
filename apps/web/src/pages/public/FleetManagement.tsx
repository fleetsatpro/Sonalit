import React from 'react';
import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import { ContentSection, ContactBand, DetailList, InlineProductLinks, PageIntro, ProcessFlow } from '../../components/marketing/PublicPageParts.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/fleet-management');

export default function FleetManagement(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <div className="redesign-detail-page">
        <PageIntro eyebrow="PRODUCT / 01 — FLEET MANAGEMENT" title="Manage fleet movement, identity and upkeep in one view."
          description="Bring vehicle records, driver assignments, device state and movement history together for day-to-day fleet oversight."
          marker="FLEET OPERATIONS" />
        <ContentSection id="fleet-visibility" index="01" eyebrow="MOVEMENT" title="Position with history."
          description="A location is useful when it can be understood alongside its source, time and asset. Fleet screens include GPS positions, journey history and tools for reviewing movement.">
          <div className="detail-columns">
            <div><h3>Movement visibility</h3><p>Review available GPS position updates in map views, compare vehicle trails with journey history and replay recorded movement. Geofence entry and exit events add context to the record.</p></div>
            <DetailList items={['Map-based GPS position review when device data is available', 'Historical journey records, trails and replay', 'Geofence entry and exit events for route context', 'Device and signal condition considered alongside position age']} />
          </div>
        </ContentSection>
        <ContentSection id="fleet-identity" index="02" eyebrow="IDENTITY" title="Know which asset and people a record belongs to."
          description="Fleet information is organised around the relationship between vehicles, drivers, tracking devices and assignments.">
          <div className="detail-columns">
            <div><h3>Fleet records</h3><p>Vehicle and driver records provide the operational identity behind a location update or journey.</p></div>
            <DetailList items={['Vehicle records, registration and vehicle type', 'Driver records and assignment information', 'Tracking-device association and device status', 'Shift planning and driver assignment workflows']} />
          </div>
        </ContentSection>
        <ContentSection id="fleet-upkeep" index="03" eyebrow="UPKEEP & REPORTING" title="Keep routine fleet work alongside movement."
          description="Maintenance, fuel and claims records provide an operating history that extends beyond the map.">
          <div className="detail-columns">
            <div><h3>Operational administration</h3><p>Give fleet and management teams a place to review the records associated with vehicle condition and use.</p></div>
            <DetailList items={['Maintenance schedules and service records', 'Fuel entries associated with vehicles', 'Claims and incident records', 'Fleet reporting and utilisation review']} />
          </div>
        </ContentSection>
        <section className="connected-note">
          <p className="public-eyebrow">CONNECTED OPERATIONS</p>
          <h2>The same vehicle can carry context into a convoy or a security review.</h2>
          <InlineProductLinks links={[{ href: '/convoy-management', label: 'Convoy Management' }, { href: '/security-operations', label: 'Security Operations' }]} />
        </section>
        <ProcessFlow items={[
          { title: 'Assign', detail: 'Connect the vehicle, driver and tracking device.' },
          { title: 'Observe', detail: 'Review available position and geofence events.' },
          { title: 'Reconstruct', detail: 'Use journey history and replay to examine movement.' },
          { title: 'Maintain', detail: 'Keep shifts, maintenance, fuel and claims with the fleet record.' },
        ]} caption="Illustrative fleet workflow; availability and history depend on device connectivity and recorded source data." />
        <ContactBand title="See how Sonalit can support your fleet workflows." />
      </div>
    </MarketingLayout>
  );
}
