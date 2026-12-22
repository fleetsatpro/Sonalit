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
            <div><h3>Movement visibility</h3><p>Review available GPS position updates, vehicle trails and journey replay. Geofence and route-related events add context to the movement record.</p></div>
            <DetailList items={['GPS position and map views when device data is available', 'Historical journey records and replay', 'Geofence events and route-related review', 'Device and signal condition shown as operational context']} />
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
          { title: 'Identify', detail: 'Vehicle, driver and device records.' },
          { title: 'Observe', detail: 'Available location and movement data.' },
          { title: 'Review', detail: 'History, events and fleet administration.' },
        ]} caption="Illustrative fleet workflow; the diagram does not represent a live fleet or current device status." />
        <ContactBand title="See how Sonalit can support your fleet workflows." />
      </div>
    </MarketingLayout>
  );
}
