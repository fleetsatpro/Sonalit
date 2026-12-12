import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./FleetMap.tsx', import.meta.url), 'utf8');
const markerSource = readFileSync(new URL('../../../lib/operationalMapMarkers.ts', import.meta.url), 'utf8');

describe('GEV 2D basemap contract', () => {
  it('keeps device map captions compact and preserves GPS and health age in marker details', () => {
    expect(source).toContain('function formatFixAge(secondsAgo: number)');
    expect(source).toContain("'GPS FIX ' + gpsAge + ' AGO'");
    expect(source).toContain("'SOS · ALERT ACTIVE'");
    expect(source).toContain("'STATIONARY') + batteryDetail");
    expect(source).not.toContain("'ONLINE · STATIONARY'");
  });

  it('fits initial fleet geometry and remembers the operator camera', () => {
    expect(source).toContain('initialFitDoneRef.current');
    expect(source).toContain('map.fitBounds(');
    expect(source).toContain("sonalit:gps-map-view:v1");
  });

  it('limits detailed HTML markers to the visible map viewport', () => {
    expect(source).toContain('bounds.contains([v.lng, v.lat])');
    expect(source).toContain('zoom > 8.0 ? vehicles.filter');
    expect(source).toContain("const opacity = '1'");
    expect(source).toContain('[vehicles, selectedId, mapReady, viewportRevision]');
  });

  it('publishes map zoom, camera and visible unit IDs to the command surface', () => {
    expect(source).toContain('interface FleetMapViewportSnapshot');
    expect(source).toContain('onVisibleVehiclesChange?: (snapshot: FleetMapViewportSnapshot) => void');
    expect(source).toContain('getFleetMapViewportSnapshot(m, vehiclesRef.current)');
    expect(source).toContain('getFleetMapViewportSnapshot(map, vehicles)');
  });

  it('restores saved workspace cameras and zooms directly into selected regions', () => {
    expect(source).toContain('cameraRequest?:');
    expect(source).toContain('map.easeTo({');
    expect(source).toContain('focusBoundsRequest?:');
    expect(source).toContain('map.fitBounds([[west, south], [east, north]]');
    expect(source).toContain('maxZoom: 9.0');
    expect(source).toContain('padding: { top: 72, right: 64, bottom: 96, left: 64 }');
  });

  it('exports and restores map mode, traffic and world-context settings', () => {
    expect(source).toContain('export interface FleetMapSettings');
    expect(source).toContain('onMapSettingsChange?: (settings: FleetMapSettings) => void');
    expect(source).toContain('onMapSettingsChangeRef.current?.({ mapMode, trafficOn, worldSpatialOn })');
    expect(source).toContain('mapSettingsRequest?: { settings: FleetMapSettings; revision: number }');
    expect(source).toContain('setTrafficOn(request.settings.trafficOn)');
    expect(source).toContain('setWorldSpatialOn(request.settings.worldSpatialOn)');
  });

  it('exposes stable map-idle state for visual acceptance and responsive resize', () => {
    expect(source).toContain("m.on('idle', () => setMapIdle(true))");
    expect(source).toContain("m.on('resize', () => setMapIdle(false))");
    expect(source).toContain('data-map-ready={mapReady ? \'true\' : \'false\'}');
    expect(source).toContain('data-map-idle={mapIdle ? \'true\' : \'false\'}');
  });

  it('supports an explicit fit-to-fleet request without refitting on every telemetry update', () => {
    expect(source).toContain('fitToFleetRevision = 0');
    expect(source).toContain('lastFitRevisionRef.current');
    expect(source).toContain('fitFleetMapToVehicles(map, vehicles)');
  });

  it('keeps stale GPS distinct from a live device heartbeat and exposes measured accuracy', () => {
    expect(source).toContain("accuracyMeters: v.accuracy_m");
    expect(source).toContain("latitude: v.lat");
    expect(source).toContain("'GPS ACCURACY ±'");
    expect(source).toContain("'HEARTBEAT ONLINE · GPS FIX AGED'");
  });

  it('uses truthful point clustering before revealing individual devices at regional zoom', () => {
    expect(source).toContain("sourceId = 'lf-operational-devices'");
    expect(source).toContain('cluster: true');
    expect(source).toContain('clusterRadius: 40');
    expect(source).toContain('clusterMaxZoom: 8');
    expect(source).toContain("getClusterExpansionZoom(clusterId)");
    expect(source).toContain("item.id");
    expect(source).toContain("zoom <= 8.2 ? 'none' : ''");
    expect(source).toContain("source.setData({ type: 'FeatureCollection', features })");
  });


  it('separates vehicle and Guardian counts and crossfades overview markers by zoom', () => {
    expect(source).toContain("guardian_count: ['+', ['case', ['==', ['get', 'kind'], 'guardian'], 1, 0]]");
    expect(source).toContain("vehicle_count: ['+', ['case', ['==', ['get', 'kind'], 'vehicle'], 1, 0]]");
    expect(source).toContain("kind: item.kind");
    expect(source).toContain('const markerOpacity = String(Math.max(0, Math.min(1, (zoom - 8.2) / 0.85)))');
    expect(source).toContain("'circle-opacity': ['interpolate', ['linear'], ['zoom'], 0, 0.98, 16, 0.9]");
  });

  it('uses distinct map glyphs for vehicles and Guardians with collision-managed device identities', () => {
    expect(source).toContain('function createGpsMapGlyphImage(kind:');
    expect(source).toContain("id: 'lf-operational-device-glyphs'");
    expect(source).toContain("id: 'lf-operational-device-labels'");
    expect(source).toContain("'text-field': ['get', 'label']");
    expect(source).toContain("'text-font': ['Noto Sans Regular']");
    expect(source).toContain('minzoom: 8.25');
    expect(source).toContain("'circle-stroke-width': 2.2");
    expect(source).toContain('label: String(item.kind === \'guardian\'');
    expect(source).toContain('text-optional');
    expect(source).toContain('text-variable-anchor');
  });

  it('provides a labelled hybrid satellite layer and exposes the vector street map as Streetwise', () => {
    expect(source).toContain('World_Reference_Overlay/MapServer/tile/');
    expect(source).toContain('World_Transportation/MapServer/tile/');
    expect(source).toContain("'transport-layer'");
    expect(source).toContain("mapMode === 'dark' ? 'Streetwise'");
    expect(source).toContain("mapMode === 'satellite' ? 'Hybrid'");
    expect(source).toContain('tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf');
  });

  it('keeps vector points visible and caps rich DOM markers for dense viewport workloads', () => {
    expect(source).toContain('selectDetailedGpsMarkerCandidates(positioned, selectedId, 72)');
    expect(source).toContain("map.getLayoutProperty(pointLayer, 'visibility') !== 'visible'");
    expect(source).toContain("map.setLayoutProperty(pointLayer, 'visibility', 'visible')");
    expect(source).toContain("'circle-opacity': ['interpolate', ['linear'], ['zoom'], 0, 0.98, 16, 0.9]");
  });

  it('limits marker density work to completed zoom gestures and batches GeoJSON updates', () => {
    expect(source).toContain("map.on('zoomend', refreshDensity)");
    expect(source).not.toContain("map.on('zoom', refreshDensity)");
    expect(source).toContain('requestAnimationFrame(() => {');
    expect(source).toContain('el.dataset.renderSignature !== signature');
    expect(source).toContain('if (currentPosition.lng !== v.lng || currentPosition.lat !== v.lat)');
    expect(source).not.toContain("setPaintProperty('rz-glow'");
    expect(source).not.toContain('const animate = (time: number)');
  });


  it('scopes the enhanced GPS marker treatment without changing other Sonalit maps', () => {
    expect(source).toContain("profile: 'gps' as const");
    expect(markerSource).toContain("profile?: 'gps'");
    expect(markerSource).toContain("button.dataset.profile = options.profile ?? 'default'");
    expect(markerSource).toContain('.sml-device-marker[data-profile="gps"][data-density="regional"] .sml-device-marker__icon-shell');
    expect(markerSource).toContain("button.dataset.profile === 'gps' ? (selected ? 34 : 29) : (selected ? 13 : 10)");
    expect(markerSource).toContain("button.dataset.profile === 'gps' ? (selected ? 44 : 38) : (selected ? 30 : 27)");
    expect(markerSource).toContain("button.dataset.profile === 'gps' ? (selected ? 26 : 20) : (selected ? 9 : 7)");
    expect(markerSource).toContain('.sml-device-marker[data-state="moving"] .sml-device-marker__ring');
    expect(markerSource).toContain('.sml-device-marker[data-profile="gps"][data-state="moving"] .sml-device-marker__ring');
  });


  it('keeps panic-active devices above ordinary markers even when their motion status is unchanged', () => {
    expect(source).toContain("const markerPriority = v.panic_active || v.status === 'sos' ? 'sos' : v.status");
    expect(source).toContain('el.style.zIndex = zFor(markerPriority)');
  });

  it('fits only geographic coordinates and expands coincident bounds safely', () => {
    expect(source).toContain('Number(v.lat) >= -90 && Number(v.lat) <= 90');
    expect(source).toContain('Number(v.lng) >= -180 && Number(v.lng) <= 180');
    expect(source).toContain('const longitudePad = east - west < 0.001 ? 0.001 : 0');
    expect(source).toContain('const latitudePad = north - south < 0.001 ? 0.001 : 0');
  });

  it('uses the zoom-resilient shared vector basemap and caps Esri satellite tiles', () => {
    expect(source).toContain("import { STREET_STYLE } from '../../../lib/mapStyles.js'");
    expect(source).toContain('style: STREET_STYLE');
    expect(source).toContain("next === 'dark' ? STREET_STYLE");
    expect(source).not.toContain('World_Street_Map/MapServer/tile/');
    expect(source).toContain("anchor: 'center'");
    expect(source).toContain('subpixelPositioning: true');
    expect(source).not.toContain("anchor: 'left', offset: [-20, 0]");
    expect(source).toContain('maxzoom: 19');
    expect(source).not.toContain('maxzoom: 16');
    expect(source).not.toContain('maxzoom: 14');
  });
});
