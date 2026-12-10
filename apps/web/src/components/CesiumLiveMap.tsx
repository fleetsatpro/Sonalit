/**
 * CesiumLiveMap — 3D globe for the live GPS tracking page.
 * Loop 01: RenderGovernor + EntityRegistry (semantic selection identity).
 */
import React, { useEffect, useRef, useState } from 'react';
import * as Cesium from 'cesium';
import 'cesium/Build/Cesium/Widgets/widgets.css';
import { Map, Globe, Layers } from 'lucide-react';
import {
  RenderGovernor,
  EntityRegistry,
} from '@sonalit/spatial-intelligence';
import { createAiCesiumImageryProvider } from '../lib/imageryAiCesium.js';
import { operationalMarkerSvg } from '../lib/operationalMapMarkers.js';
import { isDeviceSeenRecently, isGpsFixFresh, latestTimestamp } from '../lib/gpsFreshness.js';

export interface DeviceLocation {
  device_id: string;
  vehicle_id: string | null;
  lat: number;
  lng: number;
  speed: number | null;
  heading: number | null;
  timestamp: string;
}

export interface RawGeofence {
  id: string;
  name: string;
  type: string;
  coordinates: unknown;
  radius: number | null;
  active: boolean;
}

export interface GuardianDevice {
  id: string;
  name: string;
  status: string;
  panic_active: boolean;
  last_lat: number | null;
  last_lng: number | null;
  last_speed: number | null;
  last_seen: string | null;
  last_checkin_at?: string | null;
  telemetry_at?: string | null;
  last_fix_at?: string | null;
}

interface Props {
  locations: DeviceLocation[];
  vehicleMap: Map<string, string>;
  selectedId: string | null;
  onSelect: (deviceId: string) => void;
  onDeselect: () => void;
  geofences?: RawGeofence[];
  guardianDevices?: GuardianDevice[];
}

type MapMode = 'map' | 'satellite' | 'earth' | 'hybrid';

const MAP_URL        = 'https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png';
const SAT_URL        = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const REF_PLACES_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';
const REF_ROADS_URL  = 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}';
const GIBS_TRUE_COLOR_URL = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/' + new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10) + '/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg';

const NEXT_MODE:  Record<MapMode, MapMode>  = { map: 'satellite', satellite: 'earth', earth: 'hybrid', hybrid: 'map' };
const MODE_LABEL: Record<MapMode, string>   = { map: 'Map', satellite: 'Satellite', earth: 'Earth Observation', hybrid: 'Hybrid' };

const ORANGE        = Cesium.Color.fromCssColorString('#ff9040');
const GREEN         = Cesium.Color.fromCssColorString('#4ade80');
const RED           = Cesium.Color.fromCssColorString('#ef4444');
const WHITE         = Cesium.Color.WHITE;
const GEO_ORANGE    = Cesium.Color.fromCssColorString('#f97316');
const GEO_BLUE      = Cesium.Color.fromCssColorString('#38bdf8');

function makePoint(color: Cesium.Color, size: number): Cesium.PointGraphics {
  return new Cesium.PointGraphics({
    pixelSize: size,
    color,
    outlineColor: WHITE,
    outlineWidth: 2,
    heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
    disableDepthTestDistance: Number.POSITIVE_INFINITY,
  });
}

const DEVICE_IMAGE = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(operationalMarkerSvg('vehicle'));
const GUARDIAN_IMAGE = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(operationalMarkerSvg('guardian'));
const TRACKER_IMAGE = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(operationalMarkerSvg('tracker'));

function makeDeviceBillboard(kind: 'vehicle' | 'guardian' | 'tracker', color: Cesium.Color, heading: number | null): Cesium.BillboardGraphics {
  return new Cesium.BillboardGraphics({
    image: kind === 'guardian' ? GUARDIAN_IMAGE : kind === 'tracker' ? TRACKER_IMAGE : DEVICE_IMAGE,
    width: 34,
    height: 34,
    color,
    rotation: heading == null ? 0 : Cesium.Math.toRadians(-heading),
    horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
    verticalOrigin: Cesium.VerticalOrigin.CENTER,
    heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
    scaleByDistance: new Cesium.NearFarScalar(80_000, 1.2, 8_000_000, 0.52),
    disableDepthTestDistance: Number.POSITIVE_INFINITY,
  });
}

function makeDeviceLabel(text: string, color: Cesium.Color, selected: boolean): Cesium.LabelGraphics {
  return new Cesium.LabelGraphics({
    text,
    font: selected ? '700 13px Inter, sans-serif' : '650 12px Inter, sans-serif',
    fillColor: color.withAlpha(0.98),
    outlineColor: Cesium.Color.fromCssColorString('#030914'),
    outlineWidth: 3,
    style: Cesium.LabelStyle.FILL_AND_OUTLINE,
    pixelOffset: new Cesium.Cartesian2(0, -24),
    verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
    heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
    disableDepthTestDistance: Number.POSITIVE_INFINITY,
    distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 6_000_000),
    scaleByDistance: new Cesium.NearFarScalar(80_000, 1.05, 6_000_000, 0.72),
    showBackground: true,
    backgroundColor: Cesium.Color.fromCssColorString('#071321').withAlpha(0.9),
    backgroundPadding: new Cesium.Cartesian2(8, 5),
  });
}

function ModeIcon({ mode }: { mode: MapMode }): React.ReactElement {
  if (mode === 'satellite' || mode === 'earth') return <Globe className="w-3.5 h-3.5" />;
  if (mode === 'hybrid')    return <Layers className="w-3.5 h-3.5" />;
  return <Map className="w-3.5 h-3.5" />;
}

export default function CesiumLiveMap({
  locations,
  vehicleMap,
  selectedId,
  onSelect,
  onDeselect,
  geofences,
  guardianDevices,
}: Props): React.ReactElement {
  const containerRef      = useRef<HTMLDivElement>(null);
  const viewerRef         = useRef<Cesium.Viewer | null>(null);
  const entitiesRef       = useRef<globalThis.Map<string, Cesium.Entity>>(new globalThis.Map());
  const geofenceIdsRef    = useRef<string[]>([]);
  const guardianRef       = useRef<globalThis.Map<string, Cesium.Entity>>(new globalThis.Map());
  const handlerRef        = useRef<Cesium.ScreenSpaceEventHandler | null>(null);
  const governorRef       = useRef<RenderGovernor | null>(null);
  const registryRef       = useRef<EntityRegistry | null>(null);
  const [mapMode, setMapMode]     = useState<MapMode>('map');
  const [initFailed, setInitFailed] = useState(false);
  const [freshnessNow, setFreshnessNow] = useState(() => Date.now());

  // Re-evaluate marker freshness when no websocket event is received.
  useEffect(() => {
    const timer = window.setInterval(() => setFreshnessNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const onSelectRef = useRef(onSelect);
  const onDeselectRef = useRef(onDeselect);
  onSelectRef.current = onSelect;
  onDeselectRef.current = onDeselect;

  useEffect(() => {
    if (!containerRef.current) return;

    let viewer: Cesium.Viewer | undefined;
    let handler: Cesium.ScreenSpaceEventHandler | undefined;
    let governor: RenderGovernor | undefined;
    let registry: EntityRegistry | undefined;

    try {
      Cesium.Ion.defaultAccessToken =
        (import.meta.env['VITE_CESIUM_ION_TOKEN'] as string | undefined) ?? '';

      const cartoProvider = new Cesium.UrlTemplateImageryProvider({
        url: MAP_URL,
        credit: new Cesium.Credit('© Carto, © OpenStreetMap contributors', false),
        maximumLevel: 14,
      });

      viewer = new Cesium.Viewer(containerRef.current, {
        baseLayer: new Cesium.ImageryLayer(cartoProvider),
        terrainProvider: new Cesium.EllipsoidTerrainProvider(),
        animation: false,
        baseLayerPicker: false,
        fullscreenButton: false,
        geocoder: false,
        homeButton: false,
        infoBox: false,
        sceneModePicker: false,
        selectionIndicator: false,
        timeline: false,
        navigationHelpButton: false,
        navigationInstructionsInitiallyVisible: false,
        creditContainer: document.createElement('div'),
      });

      viewer.clock.shouldAnimate = true;
      viewerRef.current = viewer;

      governor = new RenderGovernor();
      governor.install(viewer);
      governorRef.current = governor;

      registry = new EntityRegistry();
      registryRef.current = registry;

      handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
      handler.setInputAction((click: Cesium.ScreenSpaceEventHandler.PositionedEvent) => {
        const picked = viewer!.scene.pick(click.position);
        if (Cesium.defined(picked) && picked.id instanceof Cesium.Entity) {
          const eid = String(picked.id.id);
          const desc = registryRef.current?.resolvePick(eid);
          if (
            desc &&
            desc.domain === 'sonalit' &&
            desc.entityType !== 'geofence'
          ) {
            onSelectRef.current(desc.id);
            registryRef.current?.select(desc, {
              x: click.position.x,
              y: click.position.y,
            });
          } else {
            onDeselectRef.current();
            registryRef.current?.select(null);
          }
        } else {
          onDeselectRef.current();
          registryRef.current?.select(null);
        }
        governorRef.current?.requestRender('selection');
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
      handlerRef.current = handler;
    } catch {
      setInitFailed(true);
      return;
    }

    return () => {
      handler?.destroy();
      handlerRef.current = null;
      entitiesRef.current.clear();
      guardianRef.current.clear();
      geofenceIdsRef.current = [];
      registry?.clear();
      registryRef.current = null;
      governor?.destroy();
      governorRef.current = null;
      if (viewer && !viewer.isDestroyed()) viewer.destroy();
      viewerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    viewer.imageryLayers.removeAll();

    if (mapMode === 'map') {
      viewer.imageryLayers.addImageryProvider(
        new Cesium.UrlTemplateImageryProvider({
          url: MAP_URL,
          credit: new Cesium.Credit('© Carto, © OpenStreetMap contributors', false),
          maximumLevel: 19,
        }),
      );
    } else if (mapMode === 'earth') {
      viewer.imageryLayers.addImageryProvider(
        createAiCesiumImageryProvider(
          GIBS_TRUE_COLOR_URL,
          'NASA EOSDIS GIBS',
          9,
          7,
        ),
      );
      viewer.imageryLayers.addImageryProvider(
        new Cesium.UrlTemplateImageryProvider({
          url: REF_PLACES_URL,
          credit: new Cesium.Credit('© Esri Reference Overlay', false),
          maximumLevel: 19,
        }),
      );
    } else {
      viewer.imageryLayers.addImageryProvider(
        createAiCesiumImageryProvider(
          SAT_URL,
          '© Esri, Maxar, Earthstar Geographics',
          23,
          14,
        ),
      );
      if (mapMode === 'hybrid') {
        viewer.imageryLayers.addImageryProvider(
          new Cesium.UrlTemplateImageryProvider({
            url: REF_ROADS_URL,
            credit: new Cesium.Credit('© Esri', false),
            maximumLevel: 19,
          }),
        );
      }
      viewer.imageryLayers.addImageryProvider(
        new Cesium.UrlTemplateImageryProvider({
          url: REF_PLACES_URL,
          credit: new Cesium.Credit('© Esri', false),
          maximumLevel: 19,
        }),
      );
    }
    governorRef.current?.requestRender('imagery-mode');
  }, [mapMode]);

  useEffect(() => {
    const viewer = viewerRef.current;
    const registry = registryRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    const incoming = new Set(locations.map(l => l.device_id));

    for (const [id, entity] of entitiesRef.current) {
      if (!incoming.has(id)) {
        viewer.entities.remove(entity);
        entitiesRef.current.delete(id);
        registry?.unregister(id);
      }
    }

    const needsFly = entitiesRef.current.size === 0 && locations.length > 0;

    for (const loc of locations) {
      const pos = Cesium.Cartesian3.fromDegrees(loc.lng, loc.lat, 0);
      const isSelected = loc.device_id === selectedId;
      const existing = entitiesRef.current.get(loc.device_id);

      const label = loc.vehicle_id
        ? (vehicleMap.get(loc.vehicle_id) ?? loc.device_id.slice(0, 8))
        : loc.device_id.slice(0, 8);
      const markerKind = loc.vehicle_id ? 'vehicle' as const : 'tracker' as const;

      if (existing) {
        (existing.position as Cesium.ConstantPositionProperty).setValue(pos);
        existing.point = makePoint(isSelected ? GREEN : ORANGE, isSelected ? 8 : 6);
        existing.billboard = makeDeviceBillboard(markerKind, isSelected ? GREEN : ORANGE, loc.heading);
        existing.label = makeDeviceLabel(label, isSelected ? GREEN : ORANGE, isSelected);
      } else {
        const entity = viewer.entities.add({
          id: loc.device_id,
          position: pos,
          point: makePoint(isSelected ? GREEN : ORANGE, isSelected ? 8 : 6),
          billboard: makeDeviceBillboard(markerKind, isSelected ? GREEN : ORANGE, loc.heading),
          label: makeDeviceLabel(label, isSelected ? GREEN : ORANGE, isSelected),
        });
        entitiesRef.current.set(loc.device_id, entity);
      }

      registry?.register({
        id: loc.device_id,
        domain: 'sonalit',
        entityType: 'device',
        cesiumId: loc.device_id,
        label,
        vehicleId: loc.vehicle_id ?? undefined,
        summary: {
          speed: loc.speed,
          heading: loc.heading,
          timestamp: loc.timestamp,
        },
        source: 'sonalit',
      });
    }

    if (needsFly && entitiesRef.current.size > 0) {
      void viewer.flyTo(viewer.entities, {
        duration: 1.5,
        offset: new Cesium.HeadingPitchRange(0, Cesium.Math.toRadians(-50), 0),
      });
    }

    governorRef.current?.requestRender('locations-sync');
  }, [locations, selectedId, vehicleMap]);

  useEffect(() => {
    const viewer = viewerRef.current;
    const registry = registryRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    for (const id of geofenceIdsRef.current) {
      const e = viewer.entities.getById(id);
      if (e) viewer.entities.remove(e);
      const semanticId = id.startsWith('geo_') ? id.slice(4) : id;
      registry?.unregister(semanticId);
    }
    geofenceIdsRef.current = [];

    if (!geofences || geofences.length === 0) {
      governorRef.current?.requestRender('geofences-clear');
      return;
    }

    for (const geo of geofences) {
      if (!geo.active) continue;
      const entityId = `geo_${geo.id}`;

      if (geo.type === 'circle' && geo.radius != null) {
        const coords = geo.coordinates as { lat?: number; lng?: number };
        if (typeof coords?.lat !== 'number' || typeof coords?.lng !== 'number') continue;
        viewer.entities.add({
          id: entityId,
          position: Cesium.Cartesian3.fromDegrees(coords.lng, coords.lat),
          ellipse: new Cesium.EllipseGraphics({
            semiMajorAxis: geo.radius,
            semiMinorAxis: geo.radius,
            material: new Cesium.ColorMaterialProperty(GEO_ORANGE.withAlpha(0.18)),
            outline: true,
            outlineColor: GEO_ORANGE.withAlpha(0.85),
            outlineWidth: 2,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          }),
          label: new Cesium.LabelGraphics({
            text: geo.name,
            font: '10px sans-serif',
            fillColor: GEO_ORANGE,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 2,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          }),
        });
        geofenceIdsRef.current.push(entityId);
        registry?.register({
          id: geo.id,
          domain: 'sonalit',
          entityType: 'geofence',
          cesiumId: entityId,
          label: geo.name,
          source: 'sonalit',
        });
      } else if (geo.type === 'corridor' || geo.type === 'linear') {
        const coords = geo.coordinates as { path?: [number, number][]; buffer_m?: number };
        if (!Array.isArray(coords?.path) || coords.path.length < 2) continue;
        const positions = coords.path.map(([lat, lng]) =>
          Cesium.Cartesian3.fromDegrees(lng ?? 0, lat ?? 0, 0),
        );
        const mid = positions[Math.floor(positions.length / 2)]!;
        const bufferM = typeof coords.buffer_m === 'number' ? coords.buffer_m : 300;
        viewer.entities.add({
          id: entityId,
          position: mid,
          corridor: new Cesium.CorridorGraphics({
            positions,
            width: bufferM * 2,
            material: new Cesium.ColorMaterialProperty(GEO_BLUE.withAlpha(0.18)),
            outline: true,
            outlineColor: GEO_BLUE.withAlpha(0.85),
            outlineWidth: 2,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          }),
          label: new Cesium.LabelGraphics({
            text: geo.name,
            font: '10px sans-serif',
            fillColor: GEO_BLUE,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 2,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          }),
        });
        geofenceIdsRef.current.push(entityId);
        registry?.register({
          id: geo.id,
          domain: 'sonalit',
          entityType: 'geofence',
          cesiumId: entityId,
          label: geo.name,
          source: 'sonalit',
        });
      } else if (geo.type === 'polygon') {
        const pts = geo.coordinates as [number, number][];
        if (!Array.isArray(pts) || pts.length < 3) continue;
        const positions = pts.map(([lat, lng]) => Cesium.Cartesian3.fromDegrees(lng ?? 0, lat ?? 0, 0));
        viewer.entities.add({
          id: entityId,
          polygon: new Cesium.PolygonGraphics({
            hierarchy: new Cesium.PolygonHierarchy(positions),
            material: new Cesium.ColorMaterialProperty(GEO_ORANGE.withAlpha(0.18)),
            outline: true,
            outlineColor: GEO_ORANGE.withAlpha(0.85),
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
          }),
        });
        geofenceIdsRef.current.push(entityId);
        registry?.register({
          id: geo.id,
          domain: 'sonalit',
          entityType: 'geofence',
          cesiumId: entityId,
          label: geo.name,
          source: 'sonalit',
        });
      }
    }
    governorRef.current?.requestRender('geofences-sync');
  }, [geofences]);

  useEffect(() => {
    const viewer = viewerRef.current;
    const registry = registryRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    for (const [id, entity] of guardianRef.current) {
      viewer.entities.remove(entity);
      registry?.unregister(id);
    }
    guardianRef.current.clear();

    const devices = guardianDevices ?? [];
    for (const device of devices) {
      if (device.last_lat == null || device.last_lng == null) continue;
      const pos = Cesium.Cartesian3.fromDegrees(device.last_lng, device.last_lat, 0);

      const lastActivity = latestTimestamp(device.last_seen, device.last_checkin_at, device.telemetry_at);
      const linkFresh = isDeviceSeenRecently(lastActivity, freshnessNow);
      const gpsFresh = isGpsFixFresh(device.last_fix_at, freshnessNow);
      const gpsState = gpsFresh ? 'GPS FRESH' : device.last_fix_at ? 'GPS STALE' : 'NO GPS FIX';
      const offline = !linkFresh;
      const gpsStale = linkFresh && !gpsFresh;
      const color = device.panic_active
        ? RED
        : offline
          ? Cesium.Color.fromCssColorString('#94a3b8')
          : gpsStale
            ? ORANGE
            : GREEN;
      const labelText = device.panic_active
        ? 'SOS · ' + device.name
        : offline
          ? 'OFFLINE · ' + device.name
          : gpsStale
            ? gpsState + ' · ' + device.name
            : device.name;
      const cesiumId = `guardian_${device.id}`;
      const entity = viewer.entities.add({
        id: cesiumId,
        position: pos,
        point: makePoint(color, 7),
        billboard: makeDeviceBillboard('guardian', color, null),
        label: makeDeviceLabel(labelText, color, false),
        description: [device.name, device.panic_active ? 'SOS ACTIVE' : offline ? 'DEVICE OFFLINE' : 'CONNECTED', gpsState, lastActivity ? 'Last contact ' + lastActivity : 'Last contact unavailable', device.last_fix_at ? 'Last GPS fix ' + device.last_fix_at : 'GPS fix unavailable', device.last_speed == null ? '' : 'Last reported speed ' + device.last_speed].filter(Boolean).join(' · '),
      });
      guardianRef.current.set(device.id, entity);
      registry?.register({
        id: device.id,
        domain: 'sonalit',
        entityType: 'guardian',
        cesiumId,
        label: device.name,
        summary: {
          status: device.status,
          connectivity: offline ? 'offline' : 'online',
          gps_state: gpsState,
          panic_active: device.panic_active,
          last_seen: lastActivity ?? null,
          last_fix_at: device.last_fix_at ?? null,
        },
        source: 'sonalit',
      });
    }
    governorRef.current?.requestRender('guardian-sync');
  }, [guardianDevices, freshnessNow]);

  if (initFailed) {
    return (
      <div className="flex items-center justify-center w-full h-full bg-gray-950 text-gray-500 text-sm">
        3D map unavailable
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      <button
        onClick={() => setMapMode(m => NEXT_MODE[m])}
        className="absolute bottom-4 left-4 z-10 flex items-center gap-1.5 bg-gray-900/90 hover:bg-gray-800 text-white text-xs font-medium px-3 py-2 rounded-lg border border-gray-700 shadow-lg transition-colors"
        title={`Switch to ${MODE_LABEL[NEXT_MODE[mapMode]]}`}
      >
        <ModeIcon mode={mapMode} />
        {MODE_LABEL[mapMode]}
      </button>
    </div>
  );
}
