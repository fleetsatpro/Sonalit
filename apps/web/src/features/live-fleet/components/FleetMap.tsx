import { spatialPixelRatio, spatialCanvasContextAttributes } from '../../../lib/spatialRendering.js'
import { Activity, Car, Focus, Globe2, Layers3, Minus, Plus, Satellite } from 'lucide-react'
import { STREET_STYLE } from '../../../lib/mapStyles.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import maplibregl from 'maplibre-gl'
import { bindDenseMapLabels } from '../../../lib/mapLabels.js'
import { createOperationalDeviceMarker, setOperationalMarkerDensity, updateOperationalDeviceMarker } from '../../../lib/operationalMapMarkers.js'
import 'maplibre-gl/dist/maplibre-gl.css'
import { api } from '../../../lib/api.js'
import {
  trafficTransformRequest, addTrafficLayers, setTrafficLayersVisible, setTrafficIncidents,
  bboxFromMap, useTrafficIncidents, useTrafficStatus,
} from '../../../lib/trafficLayer.js'
import type { LiveVehicle } from '../types/fleet.js'
import type { ConvoyReplayPosition, ConvoyRoutePoint } from './ConvoyIntegrityPanel.js'
import { selectDetailedGpsMarkerCandidates } from '../utils/fleetViewportModel.js'
import '../../../styles/spatial-command.css'

installOpticalReconMapLibreProtocol()
import { externalWorldFeatures, fetchWorldContext, worldContextEntities, WORLD_CONTEXT_LAYERS } from '../../../lib/spatialClient.js'
import type { SpatialWorldEntity } from '../../../lib/spatialClient.js'
import { buildCorridorSignalOverlay } from '../../../components/geofences/geofenceSegmentSignals.js'
import { fetchOpticalRecon, installOpticalReconMapLibreProtocol, reconStyle, type OpticalReconResult } from '../../../lib/opticalRecon.js'

const SATELLITE_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    sat: {
      type: 'raster',
      tiles: ['sonalit-ai://satellite/{z}/{y}/{x}'],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© Esri, Vantor, Earthstar Geographics, GIS User Community',
    },
    ref: {
      type: 'raster',
      tiles: ['https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Reference_Overlay/MapServer/tile/{z}/{y}/{x}'],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© Esri Reference Overlay',
    },
    transport: {
      type: 'raster',
      tiles: ['https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}'],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© Esri, HERE, Garmin, OpenStreetMap contributors',
    },
  },
  layers: [
    { id: 'sat-layer', type: 'raster', source: 'sat' },
    { id: 'transport-layer', type: 'raster', source: 'transport', paint: { 'raster-opacity': 0.92 } },
    { id: 'ref-layer', type: 'raster', source: 'ref' },
  ],
}

const EARTH_OBSERVATION_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    earth: {
      type: 'raster',
      tiles: ['sonalit-ai://earth/{z}/{y}/{x}'],
      tileSize: 256,
      maxzoom: 9,
      attribution: 'NASA EOSDIS GIBS',
    },
  },
  layers: [{ id: 'earth-layer', type: 'raster', source: 'earth' }],
}

interface Geofence {
  id: string; name: string; type: string
  coordinates: unknown
  corridor_width_km?: number | null
  radius: number | null; lat: number | null; lng: number | null
}
interface RiskZone {
  h3_index: string; name: string; risk_level: string
  center_lat: number; center_lon: number; radius_km: number
}

type GeoRing = [number, number][]
type GeoFC = {
  type: 'FeatureCollection'
  features: Array<{ type: 'Feature'; geometry: { type: 'Polygon'; coordinates: GeoRing[] }; properties: Record<string, string> }>
}

function circlePolygon(lat: number, lng: number, radiusM: number): GeoRing {
  const pts = 48; const out: GeoRing = []
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * 2 * Math.PI
    const dLat = (radiusM * Math.sin(a) / 6371000) * (180 / Math.PI)
    const dLng = (radiusM * Math.cos(a) / 6371000) * (180 / Math.PI) / Math.cos(lat * Math.PI / 180)
    out.push([lng + dLng, lat + dLat])
  }
  return out
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function coordsToPoints(c: any): [number, number][] | null {
  if (!c) return null
  if (typeof c === 'string') { try { return coordsToPoints(JSON.parse(c)) } catch { return null } }
  if (typeof c === 'object' && !Array.isArray(c)) {
    if (Array.isArray(c.coordinates)) return coordsToPoints(c.coordinates)
    // OSRM corridor: {path:[[lat,lng],...]} — swap axes to [lng,lat]
    if (Array.isArray(c.path)) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pts = (c.path as any[]).map((p: any) => Array.isArray(p) ? [Number(p[1]), Number(p[0])] as [number, number] : null).filter((p): p is [number, number] => p !== null)
      return pts.length >= 2 ? pts : null
    }
    return null
  }
  if (!Array.isArray(c) || c.length < 2) return null
  if (Array.isArray(c[0]) && Array.isArray((c[0] as unknown[])[0])) return coordsToPoints(c[0])
  if (Array.isArray(c[0])) return (c as number[][]).map(p => [Number(p[0]), Number(p[1])] as [number, number])
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (c as any[]).map(p => [p.lng ?? p.longitude ?? 0, p.lat ?? p.latitude ?? 0] as [number, number])
}

function isCorridor(g: Geofence): boolean {
  const t = (g.type ?? '').toLowerCase()
  return t === 'corridor' || t === 'linear' || t === 'line' || t === 'linestring' || t === 'route'
}

function corridorBufferMetres(g: Geofence): number {
  let coordinates: unknown = g.coordinates
  if (typeof coordinates === 'string') {
    try { coordinates = JSON.parse(coordinates) } catch { coordinates = null }
  }
  if (coordinates && typeof coordinates === 'object' && !Array.isArray(coordinates)) {
    const value = Number((coordinates as Record<string, unknown>).buffer_m)
    if (Number.isFinite(value) && value > 0) return value
  }
  const width = Number(g.corridor_width_km)
  return Number.isFinite(width) && width > 0 ? width * 1000 : 300
}


function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const r = 6371000
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function hasUsableVehiclePosition(vehicle: LiveVehicle): boolean {
  return vehicle.lat != null && vehicle.lng != null &&
    Number.isFinite(vehicle.lat) && Number.isFinite(vehicle.lng) &&
    vehicle.lat >= -90 && vehicle.lat <= 90 &&
    vehicle.lng >= -180 && vehicle.lng <= 180
}

export interface FleetMapSettings {
  mapMode: 'dark' | 'satellite' | 'earth' | 'latest'
  trafficOn: boolean
  worldSpatialOn: boolean
}

export interface FleetMapViewportSnapshot {
  vehicleIds: string[]
  zoom: number
  center: [number, number]
  bounds: [[number, number], [number, number]]
}

function getFleetMapViewportSnapshot(map: maplibregl.Map, vehicles: LiveVehicle[]): FleetMapViewportSnapshot {
  const bounds = map.getBounds()
  const center = map.getCenter()
  return {
    vehicleIds: vehicles.filter(vehicle =>
      hasUsableVehiclePosition(vehicle) && bounds.contains([vehicle.lng!, vehicle.lat!])
    ).map(vehicle => vehicle.id),
    zoom: map.getZoom(),
    center: [center.lng, center.lat],
    bounds: [[bounds.getWest(), bounds.getSouth()], [bounds.getEast(), bounds.getNorth()]],
  }
}

function fitFleetMapToVehicles(map: maplibregl.Map, vehicles: LiveVehicle[], duration = 650): boolean {
  const positioned = vehicles.filter(hasUsableVehiclePosition)
  if (!positioned.length) return false
  if (positioned.length === 1) {
    const unit = positioned[0]!
    map.flyTo({ center: [unit.lng!, unit.lat!], zoom: Math.max(10, map.getZoom()), duration })
    return true
  }
  const longitudes = positioned.map(vehicle => vehicle.lng!)
  const latitudes = positioned.map(vehicle => vehicle.lat!)
  const west = Math.min(...longitudes), east = Math.max(...longitudes)
  const south = Math.min(...latitudes), north = Math.max(...latitudes)
  const longitudePad = east - west < 0.001 ? 0.001 : 0
  const latitudePad = north - south < 0.001 ? 0.001 : 0
  map.fitBounds(
    [[west - longitudePad, south - latitudePad], [east + longitudePad, north + latitudePad]],
    { padding: { top: 110, right: 110, bottom: 150, left: 110 }, maxZoom: 8.5, duration },
  )
  return true
}

function spatialRadiusFromMap(map: maplibregl.Map): number {
  const center = map.getCenter()
  const bounds = map.getBounds()
  const corners = [bounds.getNorthEast(), bounds.getNorthWest(), bounds.getSouthEast(), bounds.getSouthWest()]
  const radius = Math.max(...corners.map(p => distanceMeters(center.lat, center.lng, p.lat, p.lng))) * 1.15
  return Math.min(100000, Math.max(15000, Number.isFinite(radius) ? radius : 25000))
}

function buildRiskFC(zones: RiskZone[]): GeoFC {
  return { type: 'FeatureCollection', features: zones.filter(z => z.center_lat && z.center_lon).map(z => ({
    type: 'Feature' as const,
    geometry: { type: 'Polygon' as const, coordinates: [circlePolygon(z.center_lat, z.center_lon, z.radius_km * 1000)] },
    properties: { id: z.h3_index, name: z.name, risk_level: z.risk_level },
  }))}
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const riskColorExpr: any = ['case',
  ['==', ['get', 'risk_level'], 'high'],   '#ef4444',
  ['==', ['get', 'risk_level'], 'medium'], '#f97316',
  '#eab308',
]

function weatherConditionLabel(item: SpatialWorldEntity): string {
  return String(item.attributes?.conditions ?? 'weather').replaceAll('_', ' ').toUpperCase()
}

function weatherColor(item: SpatialWorldEntity): string {
  const code = Number(item.attributes?.weatherCode)
  if (Number.isFinite(code) && code >= 95) return '#ff957a'
  if (Number.isFinite(code) && ((code >= 71 && code <= 77) || code === 85 || code === 86)) return '#a6def4'
  if (Number.isFinite(code) && (code === 45 || code === 48)) return '#a9b7c7'
  if (Number.isFinite(code) && ((code >= 51 && code <= 67) || (code >= 80 && code <= 82))) return '#73b5ff'
  if (Number.isFinite(code) && (code === 0 || code === 1)) return '#f4ca76'
  return '#8bd9ca'
}

function makeWeatherMarker(item: SpatialWorldEntity, onSelect: (entity: SpatialWorldEntity) => void): HTMLButtonElement {
  const code = Number(item.attributes?.weatherCode)
  const color = weatherColor(item)
  const condition = weatherConditionLabel(item)
  const temperature = Number(item.attributes?.temperatureC)
  const tempLabel = Number.isFinite(temperature) ? `${Math.round(temperature)}°C` : ''
  const glyph = Number.isFinite(code) && code >= 95
    ? '<path d="M14 2 7 13h5l-2 9 8-13h-5z" fill="currentColor" stroke="none"/>'
    : Number.isFinite(code) && ((code >= 71 && code <= 77) || code === 85 || code === 86)
      ? '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M8 4.5l4 3 4-3M8 19.5l4-3 4 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
      : Number.isFinite(code) && (code === 45 || code === 48)
        ? '<path d="M3 8h18M1 12h16M4 16h17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
        : Number.isFinite(code) && ((code >= 51 && code <= 67) || (code >= 80 && code <= 82))
          ? '<path d="M8 15 6 19M13 15l-2 5M18 15l-2 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'
          : Number.isFinite(code) && (code === 0 || code === 1)
            ? '<circle cx="12" cy="12" r="3.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'
            : '<path d="M7.5 17.5h9a4.3 4.3 0 0 0 .4-8.6A5.5 5.5 0 0 0 6.4 9.8a3.9 3.9 0 0 0 1.1 7.7Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'
  const marker = document.createElement('button')
  marker.type = 'button'
  marker.className = 'lf-weather-marker'
  marker.dataset.weatherCode = Number.isFinite(code) ? String(code) : 'unknown'
  marker.dataset.condition = String(item.attributes?.conditions ?? 'unknown')
  marker.dataset.freshness = String(item.quality?.freshnessClass ?? 'UNKNOWN').toUpperCase()
  marker.style.setProperty('--weather-color', color)
  const phase = Array.from(String(item.id)).reduce((sum, char) => sum + char.charCodeAt(0), 0) % 58
  marker.style.setProperty('--weather-delay', `${(-phase / 10).toFixed(2)}s`)
  marker.title = `${condition}${tempLabel ? ' · ' + tempLabel : ''} · ${item.source ?? 'unknown source'} · ${item.quality?.freshnessClass ?? 'UNKNOWN'}`
  marker.setAttribute('aria-label', `Inspect weather: ${condition}${tempLabel ? ', ' + tempLabel : ''}`)
  const weatherEffect = Number.isFinite(code) && code >= 95
    ? '<span class="lf-weather-fx lf-weather-fx-storm" aria-hidden="true"></span>'
    : Number.isFinite(code) && ((code >= 51 && code <= 67) || (code >= 80 && code <= 82))
      ? '<span class="lf-weather-fx lf-weather-fx-rain" aria-hidden="true"><i></i><i></i><i></i></span>'
      : Number.isFinite(code) && ((code >= 71 && code <= 77) || code === 85 || code === 86)
        ? '<span class="lf-weather-fx lf-weather-fx-snow" aria-hidden="true"><i></i><i></i><i></i></span>'
        : Number.isFinite(code) && (code === 45 || code === 48)
          ? '<span class="lf-weather-fx lf-weather-fx-fog" aria-hidden="true"><i></i><i></i></span>'
          : Number.isFinite(code) && (code === 0 || code === 1)
            ? '<span class="lf-weather-fx lf-weather-fx-sun" aria-hidden="true"></span>'
            : ''
  marker.innerHTML = `
    <span class="lf-weather-ripple" aria-hidden="true"></span>
    <span class="lf-weather-core"><svg viewBox="0 0 24 24" aria-hidden="true">${glyph}</svg>${weatherEffect}</span>
    <span class="lf-weather-label"><b>${condition}</b>${tempLabel ? `<i>${tempLabel}</i>` : ''}</span>
  `
  marker.addEventListener('click', event => { event.stopPropagation(); onSelect(item) })
  return marker
}

function escapeMarkerText(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function naturalEventColor(item: SpatialWorldEntity): string {
  if (item.entityType === 'earthquake') {
    const magnitude = Number(item.attributes?.magnitude)
    return Number.isFinite(magnitude) && magnitude >= 5.5 ? '#ff9b79' : '#e6a66f'
  }
  if (item.entityType === 'natural_event') {
    const category = (String(item.attributes?.categoryId ?? '') + ' ' + String(item.attributes?.categoryTitle ?? '')).toLowerCase()
    if (category.includes('wildfire') || category.includes('fire')) return '#ef996d'
    if (category.includes('storm') || category.includes('hurricane') || category.includes('cyclone')) return '#df8588'
    if (category.includes('flood')) return '#76b9ed'
    if (category.includes('landslide')) return '#c79b78'
    if (category.includes('dust') || category.includes('haze')) return '#d6bf7d'
    return '#a8bfcc'
  }
  const currentAlert = item.attributes?.usgsCurrentAlert as Record<string, unknown> | undefined
  const alertLevel = String(currentAlert?.alertLevel ?? '').toUpperCase()
  const colorCode = String(currentAlert?.colorCode ?? '').toUpperCase()
  if (alertLevel === 'WARNING' || colorCode === 'RED') return '#f17878'
  if (alertLevel === 'WATCH' || colorCode === 'ORANGE') return '#e99c72'
  if (alertLevel === 'ADVISORY' || colorCode === 'YELLOW') return '#e2c16f'
  const reportType = String(item.attributes?.reportType ?? item.status ?? '')
  return reportType.includes('ERUPTIVE') ? '#e99a9a' : '#d9a67e'
}

function makeNaturalEventMarker(item: SpatialWorldEntity, onSelect: (entity: SpatialWorldEntity) => void): HTMLButtonElement {
  const isEarthquake = item.entityType === 'earthquake'
  const isVolcano = item.entityType === 'volcano' || item.entityType === 'volcanic_activity'
  const isEonetEvent = item.entityType === 'natural_event'
  const color = naturalEventColor(item)
  const magnitude = Number(item.attributes?.magnitude)
  const magnitudeLabel = Number.isFinite(magnitude) ? 'M' + magnitude.toFixed(1) : 'M—'
  const currentAlert = item.attributes?.usgsCurrentAlert as Record<string, unknown> | undefined
  const alertLevel = String(currentAlert?.alertLevel ?? '').toUpperCase()
  const colorCode = String(currentAlert?.colorCode ?? '').toUpperCase()
  const categoryTitle = String(item.attributes?.categoryTitle ?? item.attributes?.categoryId ?? 'NATURAL EVENT')
  const detail = isEarthquake
    ? magnitudeLabel + ' · ' + String(item.attributes?.place ?? 'Earthquake')
    : isVolcano && currentAlert
      ? 'USGS ' + alertLevel + ' / ' + colorCode + ' · ' + String(item.attributes?.name ?? '')
      : isVolcano
        ? String(item.attributes?.reportType ?? 'ACTIVITY REPORTED').replaceAll('_', ' ') + ' · ' + String(item.attributes?.country ?? '')
        : categoryTitle.toUpperCase() + ' · ' + String(item.attributes?.title ?? item.attributes?.name ?? 'Open event')
  const marker = document.createElement('button')
  marker.type = 'button'
  marker.className = 'lf-natural-event-marker'
  marker.dataset.eventType = isEarthquake ? 'earthquake' : isVolcano ? 'volcano' : 'natural-event'
  marker.dataset.naturalCategory = String(item.attributes?.categoryId ?? 'natural-event').toLowerCase()
  marker.dataset.alertLevel = alertLevel || 'NONE'
  marker.dataset.freshness = currentAlert
    ? (String(currentAlert.sourceStatus ?? '') === 'STALE_CACHE_FALLBACK' ? 'STALE' : 'LIVE')
    : String(item.quality?.freshnessClass ?? 'UNKNOWN').toUpperCase()
  marker.style.setProperty('--event-color', color)
  const phase = Array.from(String(item.id)).reduce((sum, char) => sum + char.charCodeAt(0), 0) % 48
  marker.style.setProperty('--event-delay', String(-phase / 8) + 's')
  marker.title = detail + ' · ' + String(item.source ?? 'unknown source') + ' · ' + String(item.quality?.freshnessClass ?? 'UNKNOWN')
  marker.setAttribute('aria-label', 'Inspect ' + (isEarthquake ? 'earthquake: ' : isVolcano ? 'volcanic activity: ' : 'natural event: ') + detail)
  const earthquakeGlyph = '<path d="M2 12h4l2.2-5.5 3.4 11 3.1-9 2.1 3.5H22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
  const volcanoGlyph = '<path d="M3.5 19.5 10.2 6.8l2.1 4.1 1.8-2.5 6.4 11.1Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M11.4 4.2c-.7 1-.2 1.8.7 2.1M15.1 3c-.7 1-.4 1.7.2 2.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
  const categoryId = (String(item.attributes?.categoryId ?? '') + ' ' + String(item.attributes?.categoryTitle ?? '')).toLowerCase()
  const eonetGlyph = categoryId.includes('wildfire') || categoryId.includes('fire')
    ? '<path d="M12 22c5 0 8-3.3 7-7.4-.6-2.4-2.3-4.2-4.7-6.8.2 2.8-.9 3.8-2 4.5.2-4-2.2-7.1-4.3-9.3C8.8 8 4.8 10.1 5 15c.1 4.1 3 7 7 7Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>'
    : categoryId.includes('storm') || categoryId.includes('hurricane') || categoryId.includes('cyclone')
      ? '<path d="M5 15.5h11a4 4 0 0 0 .2-8A5.3 5.3 0 0 0 6 9.2a3.2 3.2 0 0 0-1 6.3ZM14 15l-3 5h3l-2 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/>'
      : categoryId.includes('flood')
        ? '<path d="M3 8c2.5-3 4.5 3 7 0s4.5 3 7 0 4.5 3 4 0M3 14c2.5-3 4.5 3 7 0s4.5 3 7 0 4.5 3 4 0M3 20c2.5-3 4.5 3 7 0s4.5 3 7 0 4.5 3 4 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'
        : categoryId.includes('landslide')
          ? '<path d="M3 20 11 5l4 7 2-3 4 11Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m8 20 5-4 3 2" fill="none" stroke="currentColor" stroke-width="1.5"/>'
          : '<path d="M3 9h10M5 13h14M3 17h10M16 7l4 2-4 2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>'
  const category = isEarthquake ? 'EARTHQUAKE' : isVolcano ? currentAlert ? 'VOLCANO ALERT' : 'VOLCANO REPORT' : categoryTitle.toUpperCase()
  const tag = isEarthquake ? magnitudeLabel : isVolcano ? currentAlert ? alertLevel : (item.quality?.freshnessClass === 'STALE' ? 'STALE' : 'REPORTED') : 'OPEN'
  marker.innerHTML = '<span class="lf-natural-event-pulse" aria-hidden="true"></span>' +
    '<span class="lf-natural-event-core"><svg viewBox="0 0 24 24" aria-hidden="true">' + (isEarthquake ? earthquakeGlyph : isVolcano ? volcanoGlyph : eonetGlyph) + '</svg></span>' +
    '<span class="lf-natural-event-label"><b>' + escapeMarkerText(category) + '</b><i>' + escapeMarkerText(tag) + '</i></span>'
  marker.addEventListener('click', event => { event.stopPropagation(); onSelect(item) })
  return marker
}

function formatFixAge(secondsAgo: number): string {
  if (!Number.isFinite(secondsAgo) || secondsAgo < 0) return 'AGE N/A';
  if (secondsAgo < 60) return Math.floor(secondsAgo) + 's';
  if (secondsAgo < 3600) return Math.floor(secondsAgo / 60) + 'm';
  if (secondsAgo < 86400) return Math.floor(secondsAgo / 3600) + 'h';
  return Math.floor(secondsAgo / 86400) + 'd';
}

function markerOptions(v: LiveVehicle, selected: boolean, zoom: number) {
  const isOfficer = v.kind === 'guardian';
  const isSos = v.panic_active || v.status === 'sos';
  const now = Date.now();
  const heartbeatEpoch = v.last_seen_at ? Date.parse(v.last_seen_at) : Number.NaN;
  const heartbeatAge = Number.isFinite(heartbeatEpoch) ? (now - heartbeatEpoch) / 1000 : Number.POSITIVE_INFINITY;
  const heartbeatOnline = heartbeatAge >= -60 && heartbeatAge <= 300;
  const fixIsAged = !Number.isFinite(v.secondsAgo) || v.secondsAgo > 300;
  const state = isSos
    ? 'sos'
    : isOfficer && heartbeatOnline && fixIsAged
      ? 'stale'
      : isOfficer && v.status !== 'offline'
        ? 'online'
        : v.status;
  const activity = v.status === 'move'
    ? (Number.isFinite(v.speed_kmh) ? Math.round(v.speed_kmh) + ' km/h' : 'MOVING')
    : v.status === 'idle' || v.status === 'stop'
      ? 'STATIONARY'
      : v.status === 'offline' ? 'NO RECENT FIX' : 'SOS';
  const gpsAge = formatFixAge(v.secondsAgo);
  const healthTimestamp = v.health_recorded_at ? Date.parse(v.health_recorded_at) : Number.NaN;
  const healthAgeMs = now - healthTimestamp;
  const healthAge = Number.isFinite(healthAgeMs) && healthAgeMs >= 0
    ? healthAgeMs < 60_000 ? Math.round(healthAgeMs / 1000) + 's' : healthAgeMs < 3_600_000 ? Math.floor(healthAgeMs / 60_000) + 'm' : Math.floor(healthAgeMs / 3_600_000) + 'h'
    : 'age n/a';
  const batteryDetail = isOfficer && v.battery_level != null
    ? ' · BAT ' + Math.round(v.battery_level) + '%'
    : '';
  const detail = isSos
    ? 'SOS · ALERT ACTIVE'
    : isOfficer && state === 'stale'
      ? 'HEARTBEAT ONLINE · GPS FIX AGED'
      : v.status === 'offline'
        ? 'OFFLINE · GPS ' + gpsAge
        : isOfficer
          ? (v.status === 'move' ? 'MOVING · ' + activity : 'STATIONARY') + batteryDetail
          : v.status === 'move'
            ? 'MOVING · ' + activity
            : state.toUpperCase().replaceAll('_', ' ');
  const identity = isOfficer ? (v.officer_name || v.registration || 'Field officer') : (v.registration || 'Vehicle');
  const healthSummary = isOfficer && v.battery_level != null
    ? 'BAT ' + Math.round(v.battery_level) + '% · HEALTH ' + healthAge + ' AGO'
    : '';
  const accuracySummary = v.accuracy_m != null && Number.isFinite(v.accuracy_m) && v.accuracy_m > 0
    ? 'GPS ACCURACY ±' + Math.round(v.accuracy_m) + ' M'
    : 'GPS ACCURACY NOT REPORTED';
  return {
    profile: 'gps' as const,
    kind: isOfficer ? 'guardian' as const : 'vehicle' as const,
    identity,
    state,
    detail,
    heading: v.heading,
    accuracyMeters: v.accuracy_m,
    latitude: v.lat,
    selected,
    zoom,
    title: [identity, state.toUpperCase(), activity, 'GPS FIX ' + gpsAge + ' AGO', accuracySummary, isOfficer && heartbeatOnline ? 'HEARTBEAT ONLINE' : '', healthSummary, v.location_desc].filter(Boolean).join(' · '),
  };
}
function createGpsMapGlyphImage(kind: 'vehicle' | 'guardian' | 'tracker'): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('GPS map glyph canvas is unavailable');

  context.fillStyle = '#f7fbff';
  if (kind === 'vehicle') {
    context.beginPath();
    context.moveTo(22, 6);
    context.lineTo(42, 6);
    context.quadraticCurveTo(48, 6, 49, 13);
    context.lineTo(53, 43);
    context.quadraticCurveTo(54, 50, 47, 52);
    context.lineTo(17, 52);
    context.quadraticCurveTo(10, 50, 11, 43);
    context.lineTo(15, 13);
    context.quadraticCurveTo(16, 6, 22, 6);
    context.closePath();
    context.fill();
    context.fillStyle = '#102235';
    context.beginPath();
    context.moveTo(21, 13);
    context.lineTo(43, 13);
    context.lineTo(46, 25);
    context.lineTo(18, 25);
    context.closePath();
    context.fill();
    context.fillRect(18, 37, 28, 8);
    context.fillStyle = '#f7fbff';
    context.fillRect(17, 17, 4, 10);
    context.fillRect(43, 17, 4, 10);
    context.fillRect(17, 36, 4, 9);
    context.fillRect(43, 36, 4, 9);
  } else if (kind === 'guardian') {
    context.beginPath();
    context.arc(32, 18, 10, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(12, 55);
    context.quadraticCurveTo(13, 36, 25, 34);
    context.lineTo(39, 34);
    context.quadraticCurveTo(51, 36, 52, 55);
    context.closePath();
    context.fill();
  } else {
    context.beginPath();
    context.moveTo(32, 5);
    context.bezierCurveTo(17, 5, 10, 16, 10, 28);
    context.bezierCurveTo(10, 42, 32, 59, 32, 59);
    context.bezierCurveTo(32, 59, 54, 42, 54, 28);
    context.bezierCurveTo(54, 16, 47, 5, 32, 5);
    context.closePath();
    context.fill();
    context.fillStyle = '#102235';
    context.beginPath();
    context.arc(32, 27, 8, 0, Math.PI * 2);
    context.fill();
  }
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

function ensureGpsMapGlyphs(map: maplibregl.Map): void {
  const glyphs = [
    ['gps-device-vehicle', 'vehicle'],
    ['gps-device-guardian', 'guardian'],
    ['gps-device-tracker', 'tracker'],
  ] as const;
  for (const [id, kind] of glyphs) {
    if (!map.hasImage(id)) map.addImage(id, createGpsMapGlyphImage(kind), { pixelRatio: 2 });
  }
}

interface Props {
  vehicles: LiveVehicle[];
  convoyRoute?: ConvoyRoutePoint[];
  convoyReplayPositions?: ConvoyReplayPosition[] | null;
  selectedId: string | null;
  onSelect: (v: LiveVehicle) => void;
  trackedId?: string | null;
  weatherAnimationEnabled?: boolean;
  weatherEvents?: SpatialWorldEntity[];
  naturalEvents?: SpatialWorldEntity[];
  onWeatherSelect?: (entity: SpatialWorldEntity) => void;
  onNaturalEventSelect?: (entity: SpatialWorldEntity) => void;
  onViewportChange?: (viewport: { latitude: number; longitude: number; radiusM: number; bbox?: [number, number, number, number] }) => void;
  onVisibleVehiclesChange?: (snapshot: FleetMapViewportSnapshot) => void;
  fitToFleetRevision?: number;
  cameraRequest?: { center: [number, number]; zoom: number; revision: number } | null;
  focusBoundsRequest?: { bounds: [[number, number], [number, number]]; revision: number } | null;
  mapSettingsRequest?: { settings: FleetMapSettings; revision: number } | null;
  onMapSettingsChange?: (settings: FleetMapSettings) => void;
}

export default function FleetMap({
  vehicles,
  convoyRoute = [],
  convoyReplayPositions = null,
  selectedId,
  onSelect,
  trackedId = null,
  weatherAnimationEnabled = false,
  weatherEvents = [],
  naturalEvents = [],
  onWeatherSelect,
  onNaturalEventSelect,
  onViewportChange,
  onVisibleVehiclesChange,
  fitToFleetRevision = 0,
  cameraRequest = null,
  focusBoundsRequest = null,
  mapSettingsRequest = null,
  onMapSettingsChange,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map())
  const weatherMarkersRef = useRef<Map<string, maplibregl.Marker>>(new Map())
  const naturalEventMarkersRef = useRef<Map<string, maplibregl.Marker>>(new Map())
  const onWeatherSelectRef = useRef(onWeatherSelect)
  const onNaturalEventSelectRef = useRef(onNaturalEventSelect)
  const onViewportChangeRef = useRef(onViewportChange)
  const onVisibleVehiclesChangeRef = useRef(onVisibleVehiclesChange)
  const onMapSettingsChangeRef = useRef(onMapSettingsChange)
  const onSelectRef = useRef(onSelect)
  const vehiclesRef = useRef(vehicles)
  const selectedIdRef = useRef(selectedId)
  onSelectRef.current = onSelect
  vehiclesRef.current = vehicles
  selectedIdRef.current = selectedId
  onWeatherSelectRef.current = onWeatherSelect
  onNaturalEventSelectRef.current = onNaturalEventSelect
  onViewportChangeRef.current = onViewportChange
  onVisibleVehiclesChangeRef.current = onVisibleVehiclesChange
  onMapSettingsChangeRef.current = onMapSettingsChange
  const coordsRef = useRef<HTMLSpanElement>(null)
  const coordsModeRef = useRef<HTMLSpanElement>(null)
  const [viewportRevision, setViewportRevision] = useState(0)
  const initialFitDoneRef = useRef(false)
  const lastCameraRevisionRef = useRef(0)
  const lastFocusBoundsRevisionRef = useRef(0)
  const lastMapSettingsRevisionRef = useRef(0)
  const [mapReady, setMapReady] = useState(false)
  const [mapIdle, setMapIdle] = useState(false)
  const [mapMode, setMapMode] = useState<'dark' | 'satellite' | 'earth' | 'latest'>('dark')
  const [trafficOn, setTrafficOn] = useState(false)
  const [reconLoading, setReconLoading] = useState(false)
  const appliedReconKeyRef = useRef('')
  const [worldSpatialOn, setWorldSpatialOn] = useState(false)
  const [bbox, setBbox] = useState<string | null>(null)
  const [worldViewport, setWorldViewport] = useState<{ latitude: number; longitude: number; radiusM: number } | null>(null)

  const { data: trafficStatus } = useTrafficStatus()
  const { data: trafficFC } = useTrafficIncidents(bbox, trafficOn)

  const { data: worldContext, isFetching: worldFetching, isError: worldError } = useQuery({
    queryKey: ['gps-world-context', worldViewport?.latitude, worldViewport?.longitude, worldViewport?.radiusM],
    queryFn: ({ signal }) => fetchWorldContext({
      center: { latitude: worldViewport!.latitude, longitude: worldViewport!.longitude },
      radiusM: worldViewport!.radiusM,
      layers: [...WORLD_CONTEXT_LAYERS],
      maxEntitiesPerLayer: 75,
      signal,
    }),
    enabled: mapReady && worldSpatialOn && !!worldViewport,
    staleTime: 10000,
    refetchInterval: 30000,
    retry: 1,
  })

  const { data: geofences } = useQuery<Geofence[]>({
    queryKey: ['live-fleet-geofences'],
    queryFn: async () => { const r = await api.get<{ data: Geofence[] }>('/geofences'); return r.data.data ?? [] },
    staleTime: 120_000, refetchInterval: 120_000,
  })
  const { data: riskZones } = useQuery<RiskZone[]>({
    queryKey: ['live-fleet-riskzones'],
    queryFn: async () => { const r = await api.get<{ data: RiskZone[] }>('/riskzones'); return r.data.data ?? [] },
    staleTime: 60_000, refetchInterval: 60_000,
  })

  const signalEntities = useMemo(
    () => worldSpatialOn ? worldContextEntities(worldContext) : [],
    [worldContext, worldSpatialOn],
  )
  const corridorSignalOverlay = useMemo(() => buildCorridorSignalOverlay(
    (geofences ?? [])
      .filter(g => String(g.type).toLowerCase() === 'corridor')
      .map(g => {
        const points = coordsToPoints(g.coordinates)
        return {
          id: g.id,
          name: g.name,
          path: points?.map(([lng, lat]) => [lat, lng] as [number, number]) ?? null,
          buffer_m: corridorBufferMetres(g),
        }
      }),
    signalEntities,
  ), [geofences, signalEntities])

  // init map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    let savedView: { center: [number, number]; zoom: number } | null = null
    try {
      const raw = window.localStorage.getItem('sonalit:gps-map-view:v1')
      if (raw) {
        const parsed = JSON.parse(raw) as { center?: unknown; zoom?: unknown }
        if (Array.isArray(parsed.center) && parsed.center.length === 2 &&
          Number.isFinite(parsed.center[0]) && Number.isFinite(parsed.center[1]) &&
          Number(parsed.center[0]) >= -180 && Number(parsed.center[0]) <= 180 &&
          Number(parsed.center[1]) >= -90 && Number(parsed.center[1]) <= 90 &&
          Number.isFinite(parsed.zoom)) {
          savedView = { center: [Number(parsed.center[0]), Number(parsed.center[1])], zoom: Number(parsed.zoom) }
        }
      }
    } catch { /* local storage can be unavailable; use the fleet fit */ }
    if (savedView) initialFitDoneRef.current = true
    const m = new maplibregl.Map({ container: containerRef.current, style: STREET_STYLE, center: savedView?.center ?? [37, -1.5], zoom: savedView?.zoom ?? 4.2, attributionControl: false, pixelRatio: spatialPixelRatio(), maxCanvasSize: [8192, 8192], canvasContextAttributes: spatialCanvasContextAttributes, transformRequest: trafficTransformRequest })
    bindDenseMapLabels(m);
    m.on('style.load', () => {
      setMapReady(true)
      setMapIdle(false)
      syncWorldViewport()
    })
    m.on('movestart', () => setMapIdle(false))
    m.on('resize', () => setMapIdle(false))
    m.on('idle', () => setMapIdle(true))
    const updateCoordinateReadout = (lat: number, lng: number, source: 'POINTER' | 'MAP CENTRE') => {
      if (!coordsRef.current) return
      coordsRef.current.textContent = `${Math.abs(lat).toFixed(4)}°${lat >= 0 ? 'N' : 'S'} ${Math.abs(lng).toFixed(4)}°${lng >= 0 ? 'E' : 'W'}`
      if (coordsModeRef.current) coordsModeRef.current.textContent = source
    }
    m.on('mousemove', e => updateCoordinateReadout(e.lngLat.lat, e.lngLat.lng, 'POINTER'))
    const syncWorldViewport = () => {
      const center = m.getCenter()
      updateCoordinateReadout(center.lat, center.lng, 'MAP CENTRE')
      const bounds = m.getBounds()
      let west = bounds.getWest()
      let east = bounds.getEast()
      const south = bounds.getSouth()
      const north = bounds.getNorth()
      // MapLibre can expose inverted longitude bounds around the dateline; use the full longitude span in that case.
      if (west >= east) { west = -180; east = 180 }
      const viewport = {
        latitude: center.lat,
        longitude: center.lng,
        radiusM: spatialRadiusFromMap(m),
        bbox: [Math.max(-180, west), Math.max(-90, south), Math.min(180, east), Math.min(90, north)] as [number, number, number, number],
      }
      setWorldViewport({ latitude: viewport.latitude, longitude: viewport.longitude, radiusM: viewport.radiusM })
      onViewportChangeRef.current?.(viewport)
    }
    m.on('moveend', () => {
      setBbox(bboxFromMap(m))
      setViewportRevision(revision => revision + 1)
      onVisibleVehiclesChangeRef.current?.(getFleetMapViewportSnapshot(m, vehiclesRef.current))
      const centre = m.getCenter()
      try {
        window.localStorage.setItem('sonalit:gps-map-view:v1', JSON.stringify({
          center: [centre.lng, centre.lat],
          zoom: m.getZoom(),
        }))
      } catch { /* camera persistence is best-effort */ }
      syncWorldViewport()
    })
    mapRef.current = m
    return () => { m.remove(); mapRef.current = null; setMapReady(false) }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady || initialFitDoneRef.current) return
    if (!fitFleetMapToVehicles(map, vehicles)) return
    initialFitDoneRef.current = true
  }, [mapReady, vehicles])

  const lastFitRevisionRef = useRef(0)
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady || fitToFleetRevision === 0 ||
      fitToFleetRevision === lastFitRevisionRef.current) return
    if (fitFleetMapToVehicles(map, vehicles)) lastFitRevisionRef.current = fitToFleetRevision
  }, [fitToFleetRevision, mapReady, vehicles])

  // A restored saved camera does not necessarily emit moveend on load.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return
    onVisibleVehiclesChangeRef.current?.(getFleetMapViewportSnapshot(map, vehicles))
  }, [mapReady, vehicles])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady || !cameraRequest ||
      cameraRequest.revision === 0 || cameraRequest.revision === lastCameraRevisionRef.current) return
    lastCameraRevisionRef.current = cameraRequest.revision
    map.easeTo({
      center: cameraRequest.center,
      zoom: cameraRequest.zoom,
      duration: 520,
    })
  }, [cameraRequest, mapReady])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady || !focusBoundsRequest ||
      focusBoundsRequest.revision === 0 ||
      focusBoundsRequest.revision === lastFocusBoundsRevisionRef.current) return
    const [[west, south], [east, north]] = focusBoundsRequest.bounds
    if (![west, south, east, north].every(Number.isFinite) ||
      west < -180 || east > 180 || south < -90 || north > 90 || west > east || south > north) return
    lastFocusBoundsRevisionRef.current = focusBoundsRequest.revision
    // Fit the whole cell: centring at a fixed zoom can hide the very GPS fixes
    // represented by the region card, leaving MAP AREA empty after the click.
    map.fitBounds([[west, south], [east, north]], {
      padding: { top: 72, right: 64, bottom: 96, left: 64 },
      maxZoom: 9.0,
      duration: 520,
    })
  }, [focusBoundsRequest, mapReady])

  const reconCentre = worldViewport
    ? { latitude: worldViewport.latitude, longitude: worldViewport.longitude }
    : null

  const { data: opticalRecon, isFetching: opticalReconFetching, isError: opticalReconError } = useQuery<OpticalReconResult>({
    queryKey: ['live-fleet-optical-recon', reconCentre?.latitude, reconCentre?.longitude],
    queryFn: ({ signal }) => fetchOpticalRecon(
      reconCentre!,
      Math.min(worldViewport?.radiusM ?? 25_000, 120_000),
      signal,
    ),
    enabled: mapReady && mapMode === 'latest' && !!reconCentre,
    staleTime: 60_000,
    refetchInterval: 300_000,
    retry: 1,
  })

  useEffect(() => {
    if (!opticalReconFetching) setReconLoading(false)
    if (mapMode === 'latest' && opticalReconError && mapRef.current) {
      appliedReconKeyRef.current = ''
      setMapMode('dark')
      setMapReady(false)
      mapRef.current.setStyle(STREET_STYLE)
    }
  }, [opticalReconFetching, opticalReconError, mapMode])

  const cycleMapMode = () => {
    const map = mapRef.current; if (!map) return
    const next = mapMode === 'dark' ? 'satellite' : mapMode === 'satellite' ? 'earth' : 'dark'
    setMapReady(false)
    appliedReconKeyRef.current = ''
    setMapMode(next)
    map.setStyle(next === 'dark' ? STREET_STYLE : next === 'satellite' ? SATELLITE_STYLE : EARTH_OBSERVATION_STYLE)
  }

  const activateLatestImagery = () => {
    const map = mapRef.current
    if (!map || !opticalRecon?.render) {
      setMapMode('latest')
      setReconLoading(true)
      return
    }
    setReconLoading(false)
    setMapReady(false)
    appliedReconKeyRef.current = ''
    setMapMode('latest')
    map.setStyle(reconStyle(opticalRecon.render))
  }

  useEffect(() => {
    onMapSettingsChangeRef.current?.({ mapMode, trafficOn, worldSpatialOn })
  }, [mapMode, trafficOn, worldSpatialOn])

  useEffect(() => {
    const map = mapRef.current
    const request = mapSettingsRequest
    if (!map || !mapReady || !request || request.revision === 0 ||
      request.revision === lastMapSettingsRevisionRef.current) return
    lastMapSettingsRevisionRef.current = request.revision
    setTrafficOn(request.settings.trafficOn)
    setWorldSpatialOn(request.settings.worldSpatialOn)
    if (request.settings.mapMode === mapMode) {
      if (request.settings.mapMode === 'latest' && opticalRecon?.render) activateLatestImagery()
      return
    }
    appliedReconKeyRef.current = ''
    setMapMode(request.settings.mapMode)
    if (request.settings.mapMode === 'latest') {
      if (opticalRecon?.render) {
        setReconLoading(false)
        setMapReady(false)
        map.setStyle(reconStyle(opticalRecon.render))
      } else {
        // Keep the current map ready while the on-demand imagery query resolves.
        setReconLoading(true)
      }
      return
    }
    setMapReady(false)
    map.setStyle(request.settings.mapMode === 'dark'
      ? STREET_STYLE
      : request.settings.mapMode === 'satellite' ? SATELLITE_STYLE : EARTH_OBSERVATION_STYLE)
  }, [mapSettingsRequest, mapReady, mapMode, opticalRecon])

  useEffect(() => {
    if (mapMode !== 'latest' || !opticalRecon?.render || !mapRef.current) return
    const render = opticalRecon.render
    const key = [render.source, render.date || '', render.itemId || ''].join('|')
    if (appliedReconKeyRef.current === key) return
    appliedReconKeyRef.current = key
    setReconLoading(false)
    setMapReady(false)
    mapRef.current.setStyle(reconStyle(render))
  }, [mapMode, opticalRecon])

  // geofence overlay — polygon zones + corridor/linear routes
  useEffect(() => {
    const map = mapRef.current; if (!map || !mapReady) return
    const polyFeats: Array<{ type: 'Feature'; geometry: { type: 'Polygon'; coordinates: [number, number][][] }; properties: { id: string; name: string } }> = []
    const lineFeats: Array<{ type: 'Feature'; geometry: { type: 'LineString'; coordinates: [number, number][] }; properties: { id: string; name: string } }> = []

    for (const g of (geofences ?? [])) {
      const pts = coordsToPoints(g.coordinates)
      if (!pts?.length) continue
      const props = { id: g.id, name: g.name }
      if (isCorridor(g)) {
        lineFeats.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: pts }, properties: props })
      } else {
        const first = pts[0]!; const last = pts[pts.length - 1]!
        const ring = (first[0] === last[0] && first[1] === last[1]) ? pts : [...pts, first]
        polyFeats.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: props })
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const polySrc = map.getSource('gf-polys') as any
    if (polySrc) { polySrc.setData({ type: 'FeatureCollection', features: polyFeats }) }
    else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      map.addSource('gf-polys', { type: 'geojson', data: { type: 'FeatureCollection', features: polyFeats } } as any)
      map.addLayer({ id: 'gf-poly-fill', type: 'fill', source: 'gf-polys', paint: { 'fill-color': '#22d3ee', 'fill-opacity': 0.12 } })
      map.addLayer({ id: 'gf-poly-line', type: 'line', source: 'gf-polys', paint: { 'line-color': '#22d3ee', 'line-width': 2, 'line-opacity': 0.85, 'line-dasharray': [5, 3] } })
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const lineSrc = map.getSource('gf-lines') as any
    if (lineSrc) { lineSrc.setData({ type: 'FeatureCollection', features: lineFeats }) }
    else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      map.addSource('gf-lines', { type: 'geojson', data: { type: 'FeatureCollection', features: lineFeats } } as any)
      map.addLayer({ id: 'gf-line-casing', type: 'line', source: 'gf-lines', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#020617', 'line-width': 10, 'line-opacity': 0.7, 'line-translate': [0, 2], 'line-translate-anchor': 'viewport' } })
      map.addLayer({ id: 'gf-line-buffer', type: 'line', source: 'gf-lines', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#22d3ee', 'line-width': 18, 'line-opacity': 0.26 } })
      map.addLayer({ id: 'gf-line-center', type: 'line', source: 'gf-lines', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#a5f3fc', 'line-width': 4.2, 'line-opacity': 0.98, 'line-dasharray': [6, 3] } })
    }

    const segmentData = corridorSignalOverlay.segments as GeoJSON.FeatureCollection
    const markerData = corridorSignalOverlay.markers as GeoJSON.FeatureCollection
    const segmentSource = map.getSource('gf-signal-segments') as maplibregl.GeoJSONSource | undefined
    if (segmentSource) segmentSource.setData(segmentData)
    else map.addSource('gf-signal-segments', { type: 'geojson', data: segmentData })
    const markerSource = map.getSource('gf-signal-points') as maplibregl.GeoJSONSource | undefined
    if (markerSource) markerSource.setData(markerData)
    else map.addSource('gf-signal-points', { type: 'geojson', data: markerData })

    if (!map.getLayer('gf-signal-shadow')) map.addLayer({
      id: 'gf-signal-shadow', type: 'line', source: 'gf-signal-segments',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#020617', 'line-width': 12, 'line-opacity': 0.72, 'line-translate': [0, 3], 'line-translate-anchor': 'viewport' },
    })
    if (!map.getLayer('gf-signal-glow')) map.addLayer({
      id: 'gf-signal-glow', type: 'line', source: 'gf-signal-segments',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['get', 'signal_color'], 'line-width': 18, 'line-opacity': 0.3, 'line-blur': 2.2 },
    })
    if (!map.getLayer('gf-signal-line')) map.addLayer({
      id: 'gf-signal-line', type: 'line', source: 'gf-signal-segments',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['get', 'signal_color'], 'line-width': 5.5, 'line-opacity': 0.98 },
    })
    if (!map.getLayer('gf-signal-points-glow')) map.addLayer({
      id: 'gf-signal-points-glow', type: 'circle', source: 'gf-signal-points',
      paint: { 'circle-radius': 10, 'circle-color': ['get', 'signal_color'], 'circle-opacity': 0.22, 'circle-blur': 0.85 },
    })
    if (!map.getLayer('gf-signal-points')) map.addLayer({
      id: 'gf-signal-points', type: 'circle', source: 'gf-signal-points',
      paint: { 'circle-radius': 5, 'circle-color': ['get', 'signal_color'], 'circle-opacity': 0.98, 'circle-stroke-color': '#f8fafc', 'circle-stroke-width': 1.5 },
    })
  }, [mapReady, geofences, corridorSignalOverlay])

  // Corridor and signal overlays are deliberately static. They carry operational
  // geometry and do not need a perpetual animation frame to remain legible.

  // traffic overlay — added once per style load (satellite toggle wipes and
  // re-triggers mapReady, same as the geofence/risk-zone overlays above)
  useEffect(() => {
    const map = mapRef.current; if (!map || !mapReady) return
    addTrafficLayers(map, trafficOn)
    setBbox(bboxFromMap(map))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady])

  useEffect(() => {
    const map = mapRef.current; if (!map || !mapReady) return
    setTrafficLayersVisible(map, trafficOn)
  }, [trafficOn, mapReady])

  useEffect(() => {
    const map = mapRef.current; if (!map || !mapReady || !trafficFC) return
    setTrafficIncidents(map, trafficFC)
  }, [trafficFC, mapReady])

  // risk zone overlay
  useEffect(() => {
    const map = mapRef.current; if (!map || !mapReady) return
    const fc = buildRiskFC(riskZones ?? [])
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const src = map.getSource('riskzones') as any
    if (src) { src.setData(fc); return }
    if (!fc.features.length) return
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    map.addSource('riskzones', { type: 'geojson', data: fc } as any)
    // outer glow (animated via RAF)
    map.addLayer({ id: 'rz-glow', type: 'fill', source: 'riskzones', paint: { 'fill-color': riskColorExpr, 'fill-opacity': 0.15 } })
    // inner fill
    map.addLayer({ id: 'rz-fill', type: 'fill', source: 'riskzones', paint: { 'fill-color': riskColorExpr, 'fill-opacity': 0.2 } })
    // border
    map.addLayer({ id: 'rz-line', type: 'line', source: 'riskzones', paint: { 'line-color': riskColorExpr, 'line-width': 2.5, 'line-opacity': 1 } })
  }, [mapReady, riskZones])


  // XD external-signal treatment: every signal gets a restrained atmospheric
  // underlay plus a crisp core. Geometry remains geometry; styling never upgrades
  // modelled orbital positions into telemetry or acquisition claims.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return
    const sourceId = 'spatial-world'
    const source = map.getSource(sourceId) as maplibregl.GeoJSONSource | undefined
    const empty = { type: 'FeatureCollection' as const, features: [] }
    const data = worldSpatialOn ? externalWorldFeatures(worldContext) : empty
    if (source) {
      source.setData(data)
      return
    }
    map.addSource(sourceId, { type: 'geojson', data })
    map.addLayer({
      id: 'spatial-world-glow',
      type: 'circle',
      source: sourceId,
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 10, 7, 15, 12, 22],
        'circle-color': ['match', ['get', 'kind'],
          'satellite', '#c4b5fd',
          'spatial_camera', '#5eead4',
          'camera', '#5eead4',
          'aircraft', '#60a5fa',
          'vessel', '#22d3ee',
          'natural_hazard', '#ef4444',
          'traffic_incident', '#f59e0b',
          'traffic_hazard', '#f97316',
          'traffic_segment', '#eab308',
          'weather', '#a7f3d0',
          'incident', '#fb7185',
          'alert', '#f0abfc',
          'risk_zone', '#f87171',
          'checkpoint', '#34d399',
          'shipment_location', '#67e8f9',
          'security', '#fb923c',
          'infrastructure', '#cbd5e1',
          '#94a3b8',
        ],
        'circle-opacity': ['match', ['get', 'kind'],
          'satellite', 0.13,
          'spatial_camera', 0.12,
          'camera', 0.12,
          0.08,
        ],
        'circle-blur': 1,
      },
    })
    map.addLayer({
      id: 'spatial-world-points',
      type: 'circle',
      source: sourceId,
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 3.2, 7, 5.2, 12, 7.5],
        'circle-color': ['match', ['get', 'kind'],
          'satellite', '#c4b5fd',
          'spatial_camera', '#5eead4',
          'camera', '#5eead4',
          'aircraft', '#60a5fa',
          'vessel', '#22d3ee',
          'natural_hazard', '#ef4444',
          'traffic_incident', '#f59e0b',
          'traffic_hazard', '#f97316',
          'traffic_segment', '#eab308',
          'weather', '#a7f3d0',
          'incident', '#fb7185',
          'alert', '#f0abfc',
          'risk_zone', '#f87171',
          'checkpoint', '#34d399',
          'shipment_location', '#67e8f9',
          'security', '#fb923c',
          'infrastructure', '#cbd5e1',
          '#94a3b8',
        ],
        'circle-opacity': ['match', ['get', 'freshness'],
          'LIVE', 0.95,
          'DELAYED', 0.75,
          'STALE', 0.45,
          'MODELLED', 0.38,
          0.55,
        ],
        'circle-stroke-color': ['match', ['get', 'kind'],
          'satellite', '#7c6ee6',
          'spatial_camera', '#2dd4bf',
          'camera', '#2dd4bf',
          'aircraft', '#172554',
          'vessel', '#083344',
          'natural_hazard', '#450a0a',
          'traffic_incident', '#451a03',
          'traffic_hazard', '#431407',
          'traffic_segment', '#422006',
          'weather', '#064e3b',
          'incident', '#4c0519',
          'alert', '#4a044e',
          'risk_zone', '#450a0a',
          'checkpoint', '#064e3b',
          'shipment_location', '#083344',
          'security', '#431407',
          'infrastructure', '#1e293b',
          '#0b1020',
        ],
        'circle-stroke-width': ['match', ['get', 'kind'], 'satellite', 1.25, 'spatial_camera', 1.5, 'camera', 1.5, 1.35],
      },
    })
    map.addLayer({
      id: 'spatial-world-labels',
      type: 'symbol',
      source: sourceId,
      minzoom: 7,
      layout: {
        'text-field': ['get', 'label'],
        'text-size': 10,
        'text-offset': [0, 1.1],
        'text-anchor': 'top',
        'text-allow-overlap': false,
      },
      paint: {
        'text-color': ['match', ['get', 'kind'],
          'satellite', '#ddd6fe',
          'spatial_camera', '#99f6e4',
          'camera', '#99f6e4',
          '#dbeafe',
        ],
        'text-halo-color': '#05070d',
        'text-halo-width': 1.25,
      },
    })
  }, [mapReady, worldContext, worldSpatialOn])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady || !map.getLayer('spatial-world-points')) return
    map.setLayoutProperty('spatial-world-points', 'visibility', worldSpatialOn ? 'visible' : 'none')
    map.setLayoutProperty('spatial-world-labels', 'visibility', worldSpatialOn ? 'visible' : 'none')
  }, [mapReady, worldSpatialOn])

  // Risk zones retain a fixed, readable severity treatment. No RAF-driven
  // opacity changes are scheduled while the map is idle.

  // Sourced animated model-grid samples. This is a bounded point overlay, not a fabricated radar footprint.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    for (const marker of weatherMarkersRef.current.values()) marker.remove()
    weatherMarkersRef.current.clear()
    if (!mapReady || !weatherAnimationEnabled) return

    const events = weatherEvents
      .filter(item => item.entityType === 'weather' && Number.isFinite(item.latitude) && Number.isFinite(item.longitude)
        && item.latitude >= -90 && item.latitude <= 90 && item.longitude >= -180 && item.longitude <= 180)
      .slice(0, 36)
    for (const item of events) {
      const element = makeWeatherMarker(item, entity => onWeatherSelectRef.current?.(entity))
      const marker = new maplibregl.Marker({ element, anchor: 'center' })
        .setLngLat([item.longitude, item.latitude])
        .addTo(map)
      marker.getElement().style.zIndex = '60'
      weatherMarkersRef.current.set(item.id, marker)
    }
    return () => {
      for (const marker of weatherMarkersRef.current.values()) marker.remove()
      weatherMarkersRef.current.clear()
    }
  }, [mapReady, weatherAnimationEnabled, weatherEvents])


  // The halo marks the catalogue epicentre only; zoom-aware thinning keeps the map legible at global scale.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const renderEvents = () => {
      for (const marker of naturalEventMarkersRef.current.values()) marker.remove()
      naturalEventMarkersRef.current.clear()
      if (!mapReady || !weatherAnimationEnabled) return

      const valid = naturalEvents.filter(item =>
        (item.entityType === 'earthquake' || item.entityType === 'volcano' || item.entityType === 'natural_event') &&
        Number.isFinite(item.latitude) && Number.isFinite(item.longitude) &&
        item.latitude >= -90 && item.latitude <= 90 &&
        item.longitude >= -180 && item.longitude <= 180
      )
      const volcanoes = valid.filter(item => item.entityType === 'volcano')
      const globalEvents = valid.filter(item => item.entityType === 'natural_event').sort((a, b) => {
        const dateA = Date.parse(String(a.attributes?.eventDate ?? a.observedAt ?? '')) || 0
        const dateB = Date.parse(String(b.attributes?.eventDate ?? b.observedAt ?? '')) || 0
        return dateB - dateA
      })
      const earthquakes = valid.filter(item => item.entityType === 'earthquake').sort((a, b) => {
        const ma = Number(a.attributes?.magnitude)
        const mb = Number(b.attributes?.magnitude)
        return (Number.isFinite(mb) ? mb : 0) - (Number.isFinite(ma) ? ma : 0)
      })
      const zoom = map.getZoom()
      const earthquakeLimit = zoom < 2 ? 24 : zoom < 4 ? 48 : 100
      const globalEventLimit = zoom < 2 ? 12 : zoom < 4 ? 26 : 50
      const visible = [...volcanoes, ...globalEvents.slice(0, globalEventLimit), ...earthquakes.slice(0, earthquakeLimit)]

      for (const item of visible) {
        const element = makeNaturalEventMarker(item, entity => onNaturalEventSelectRef.current?.(entity))
        const marker = new maplibregl.Marker({ element, anchor: 'center' })
          .setLngLat([item.longitude, item.latitude])
          .addTo(map)
        marker.getElement().style.zIndex = item.entityType === 'earthquake' ? '72' : item.entityType === 'natural_event' ? '66' : '68'
        naturalEventMarkersRef.current.set(item.id, marker)
      }
    }
    renderEvents()
    map.on('zoomend', renderEvents)
    return () => {
      map.off('zoomend', renderEvents)
      for (const marker of naturalEventMarkersRef.current.values()) marker.remove()
      naturalEventMarkersRef.current.clear()
    }
  }, [mapReady, weatherAnimationEnabled, naturalEvents])

  // Wide-area device presentation: aggregate only when individual points
  // collapse to the same few screen pixels. Cluster centroids are explicitly
  // counted and clickable; they are never presented as a single device fix.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return
    const sourceId = 'lf-operational-devices'
    const clusterLayer = 'lf-operational-device-clusters'
    const clusterCountLayer = 'lf-operational-device-cluster-count'
    const pointLayer = 'lf-operational-device-points'
    const glyphLayer = 'lf-operational-device-glyphs'
    const labelLayer = 'lf-operational-device-labels'
    ensureGpsMapGlyphs(map)

    if (!map.getSource(sourceId)) {
      map.addSource(sourceId, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
        cluster: true,
        clusterRadius: 40,
        clusterMaxZoom: 8,
        clusterProperties: {
          sos_count: ['+', ['case', ['==', ['get', 'state'], 'sos'], 1, 0]],
          guardian_count: ['+', ['case', ['==', ['get', 'kind'], 'guardian'], 1, 0]],
          vehicle_count: ['+', ['case', ['==', ['get', 'kind'], 'vehicle'], 1, 0]],
        },
      } as maplibregl.GeoJSONSourceSpecification)

      map.addLayer({
        id: clusterLayer,
        type: 'circle',
        source: sourceId,
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': ['case',
            ['>', ['get', 'sos_count'], 0], '#f0445d',
            ['all', ['>', ['get', 'vehicle_count'], 0], ['>', ['get', 'guardian_count'], 0]], '#9a91d2',
            ['>', ['get', 'guardian_count'], 0], '#38b99a',
            '#d4a05f',
          ],
          'circle-radius': ['step', ['get', 'point_count'], 11, 3, 13, 8, 16, 20, 20],
          'circle-stroke-color': '#07111e',
          'circle-stroke-width': 2,
          'circle-opacity': 0.94,
        },
      })
      map.addLayer({
        id: clusterCountLayer,
        type: 'symbol',
        source: sourceId,
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['Open Sans Bold'],
          'text-size': 10,
          'text-allow-overlap': true,
        },
        paint: {
          'text-color': '#f7fbff',
          'text-halo-color': '#07111e',
          'text-halo-width': 1,
        },
      })
      map.addLayer({
        id: pointLayer,
        type: 'circle',
        source: sourceId,
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': ['match', ['get', 'state'],
            'sos', '#f0445d',
            'offline', '#8190a3',
            'stale', '#e0a34a',
            'stopped', '#8190a3',
            'moving', '#32d6a0',
            'online', '#32d6a0',
            'idle', '#e0b85b',
            '#8ea0b7',
          ],
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, 3.4, 5, 5.4, 8, 7.8, 11, 9],
          'circle-stroke-color': '#f7fbff',
          'circle-stroke-width': 2.2,
          'circle-opacity': 0.98,
        },
      })
      map.addLayer({
        id: glyphLayer,
        type: 'symbol',
        source: sourceId,
        filter: ['!', ['has', 'point_count']],
        layout: {
          'icon-image': ['match', ['get', 'kind'], 'guardian', 'gps-device-guardian', 'tracker', 'gps-device-tracker', 'gps-device-vehicle'],
          'icon-size': ['interpolate', ['linear'], ['zoom'], 0, 0.5, 6, 0.62, 9, 0.72, 12, 0.8],
          'icon-anchor': 'center',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
        paint: {
          'icon-opacity': ['interpolate', ['linear'], ['zoom'], 0, 0.88, 8, 1],
        },
      })
      map.addLayer({
        id: labelLayer,
        type: 'symbol',
        source: sourceId,
        minzoom: 8.25,
        filter: ['all', ['!', ['has', 'point_count']], ['!=', ['get', 'label'], '']],
        layout: {
          'text-field': ['get', 'label'],
          'text-font': ['Noto Sans Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 8.25, 9, 12, 11, 15, 12],
          'text-variable-anchor': ['top', 'bottom', 'left', 'right'],
          'text-radial-offset': 0.78,
          'text-justify': 'auto',
          'text-max-width': 9,
          'text-padding': 7,
          'text-optional': true,
          'symbol-sort-key': ['case', ['==', ['get', 'state'], 'sos'], 0, ['==', ['get', 'state'], 'moving'], 1, 2],
        },
        paint: {
          'text-color': '#f5f9ff',
          'text-halo-color': 'rgba(4, 11, 20, 0.98)',
          'text-halo-width': 1.5,
          'text-halo-blur': 0.25,
          'text-opacity': ['interpolate', ['linear'], ['zoom'], 8.25, 0.25, 8.8, 1],
        },
      })
    }

    const deviceSource = map.getSource(sourceId) as maplibregl.GeoJSONSource
    const syncOverviewMode = () => {
      const zoom = map.getZoom()
      const overview = zoom <= 8.0
      const clusterVisibility = overview ? 'visible' : 'none'
      for (const layer of [clusterLayer, clusterCountLayer]) {
        if (map.getLayer(layer) && map.getLayoutProperty(layer, 'visibility') !== clusterVisibility) {
          map.setLayoutProperty(layer, 'visibility', clusterVisibility)
        }
      }
      // Keep vector points active at close zoom so the complete visible fleet
      // remains represented even when rich DOM markers are intentionally capped.
      if (map.getLayer(pointLayer) && map.getLayoutProperty(pointLayer, 'visibility') !== 'visible') {
        map.setLayoutProperty(pointLayer, 'visibility', 'visible')
      }
      const markerOpacity = '1'
      for (const marker of markersRef.current.values()) {
        const element = marker.getElement() as HTMLElement
        element.style.display = zoom <= 8.0 ? 'none' : ''
        element.style.opacity = markerOpacity
      }
    }
    const onClusterClick = (event: maplibregl.MapLayerMouseEvent) => {
      const feature = event.features?.[0]
      const clusterId = Number(feature?.properties?.cluster_id)
      const geometry = feature?.geometry
      if (!Number.isFinite(clusterId) || !geometry || geometry.type !== 'Point') return
      void deviceSource.getClusterExpansionZoom(clusterId).then(zoom => {
        if (!Number.isFinite(zoom)) return
        map.easeTo({ center: geometry.coordinates as [number, number], zoom, duration: 420 })
      }).catch(() => undefined)
    }
    const onPointClick = (event: maplibregl.MapLayerMouseEvent) => {
      const feature = event.features?.[0]
      const deviceId = String(feature?.properties?.device_id ?? '')
      const vehicle = vehiclesRef.current.find(item => item.id === deviceId)
      if (vehicle) onSelectRef.current(vehicle)
    }
    map.on('click', clusterLayer, onClusterClick)
    map.on('click', pointLayer, onPointClick)
    map.on('zoomend', syncOverviewMode)
    syncOverviewMode()
    return () => {
      map.off('click', clusterLayer, onClusterClick)
      map.off('click', pointLayer, onPointClick)
      map.off('zoomend', syncOverviewMode)
    }
  }, [mapReady])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return
    const source = map.getSource('lf-operational-devices') as maplibregl.GeoJSONSource | undefined
    if (!source) return
    const features: GeoJSON.Feature<GeoJSON.Point, Record<string, string>>[] = vehicles
      .filter(item => item.lat != null && item.lng != null &&
        Number.isFinite(item.lat) && Number.isFinite(item.lng) &&
        item.lat >= -90 && item.lat <= 90 && item.lng >= -180 && item.lng <= 180)
      .map(item => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [item.lng!, item.lat!] },
        properties: {
          device_id: item.id,
          kind: item.kind,
          label: String(item.kind === 'guardian' ? item.officer_name ?? item.registration ?? '' : item.registration ?? '').trim().slice(0, 28),
          state: item.panic_active || item.status === 'sos'
            ? 'sos'
            : item.kind === 'guardian' &&
              Number.isFinite(Date.parse(item.last_seen_at ?? '')) &&
              (Date.now() - Date.parse(item.last_seen_at ?? '')) / 1000 <= 300 &&
              item.secondsAgo > 300
              ? 'stale'
              : item.status === 'move' ? 'moving'
                : item.status === 'stop' ? 'stopped'
                  : item.status,
        },
      }))
    const frame = requestAnimationFrame(() => {
      source.setData({ type: 'FeatureCollection', features })
    })
    return () => cancelAnimationFrame(frame)
  }, [mapReady, vehicles])

  // sync vehicle markers
  useEffect(() => {
    const map = mapRef.current; if (!map) return
    const zoom = map.getZoom()
    const bounds = map.getBounds()
    const positioned = zoom > 8.0 ? vehicles.filter(v => v.lat != null && v.lng != null &&
      Number.isFinite(v.lat) && Number.isFinite(v.lng) &&
      v.lat >= -90 && v.lat <= 90 && v.lng >= -180 && v.lng <= 180 &&
      bounds.contains([v.lng, v.lat])) : []
    const detailedMarkers = selectDetailedGpsMarkerCandidates(positioned, selectedId, 72)
    const ids = new Set(detailedMarkers.map(v => v.id))
    for (const [id, marker] of markersRef.current) {
      if (!ids.has(id)) { marker.remove(); markersRef.current.delete(id) }
    }
    // Live markers must stack above dead ones: a retired/offline duplicate of
    // the same device often sits at almost the same coordinates as the live
    // row, and if it renders on top the operator sees (and taps) OFFLINE while
    // the online marker hides underneath.
    const zFor = (s: string) => (s === 'sos' ? '40' : s === 'move' ? '30' : s === 'offline' ? '10' : '20')
    for (const v of detailedMarkers) {
      const selected = v.id === selectedId
      const options = markerOptions(v, selected, zoom)
      const markerPriority = v.panic_active || v.status === 'sos' ? 'sos' : v.status
      const existing = markersRef.current.get(v.id)
      const signature = [
        options.profile ?? 'default', options.kind, options.identity, options.state, options.detail ?? '',
        options.heading ?? '', options.accuracyMeters ?? '', options.latitude ?? '',
        options.selected ? 'selected' : 'unselected', options.title,
      ].join('\u001f')
      const opacity = '1'
      if (existing) {
        const currentPosition = existing.getLngLat()
        if (currentPosition.lng !== v.lng || currentPosition.lat !== v.lat) {
          existing.setLngLat([v.lng!, v.lat!])
        }
        const el = existing.getElement() as HTMLButtonElement
        if (el.dataset.renderSignature !== signature) {
          updateOperationalDeviceMarker(el, options)
          el.dataset.renderSignature = signature
        }
        el.style.display = zoom <= 8.0 ? 'none' : ''
        el.style.opacity = opacity
        el.style.zIndex = zFor(markerPriority)
      } else {
        const el = createOperationalDeviceMarker(options)
        el.dataset.renderSignature = signature
        el.style.display = zoom <= 8.0 ? 'none' : ''
        el.style.opacity = opacity
        el.style.zIndex = zFor(markerPriority)
        el.addEventListener('click', event => {
          event.stopPropagation()
          const current = vehiclesRef.current.find(item => item.id === v.id)
          if (current) onSelectRef.current(current)
        })
        const marker = new maplibregl.Marker({ element: el, anchor: 'center', subpixelPositioning: true }).setLngLat([v.lng!, v.lat!]).addTo(map)
        markersRef.current.set(v.id, marker)
      }
    }
  }, [vehicles, selectedId, mapReady, viewportRevision])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const refreshDensity = () => {
      for (const [id, marker] of markersRef.current) {
        setOperationalMarkerDensity(marker.getElement() as HTMLButtonElement, map.getZoom(), id === selectedIdRef.current)
      }
    }
    map.on('zoomend', refreshDensity)
    refreshDensity()
    return () => { map.off('zoomend', refreshDensity) }
  }, [mapReady])

  // Fly to a selected unit once the map style is ready; selection can happen
  // from the manifest before MapLibre has completed its first style load.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady || !selectedId) return
    const v = vehicles.find(x => x.id === selectedId)
    if (v?.lat == null || v.lng == null || !Number.isFinite(v.lat) || !Number.isFinite(v.lng) ||
      v.lat < -90 || v.lat > 90 || v.lng < -180 || v.lng > 180) return
    map.flyTo({ center: [v.lng, v.lat], zoom: Math.max(map.getZoom(), 9), duration: 700 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, mapReady])

  // Follow only when the tracked unit itself has materially moved. Other
  // devices updating must not repeatedly animate the user's map camera.
  const lastTrackedPositionRef = useRef<{ id: string; lat: number; lng: number } | null>(null)
  useEffect(() => {
    const map = mapRef.current
    if (!trackedId) { lastTrackedPositionRef.current = null; return }
    if (!map || !mapReady) return
    const v = vehicles.find(x => x.id === trackedId)
    if (v?.lat == null || v.lng == null || !Number.isFinite(v.lat) || !Number.isFinite(v.lng)) return
    const previous = lastTrackedPositionRef.current
    if (previous?.id === v.id && distanceMeters(previous.lat, previous.lng, v.lat, v.lng) < 8) return
    lastTrackedPositionRef.current = { id: v.id, lat: v.lat, lng: v.lng }
    map.easeTo({ center: [v.lng, v.lat], zoom: Math.max(map.getZoom(), 12), duration: 260 })
  }, [trackedId, vehicles, mapReady])

  // keyframes
  useEffect(() => {
    if (document.getElementById('lf-map-styles')) return
    const s = document.createElement('style'); s.id = 'lf-map-styles'
    s.textContent = `
      @keyframes lf-mping{0%{transform:scale(1);opacity:.7}100%{transform:scale(2.2);opacity:0}}
      @keyframes lf-sos-ring{0%,100%{transform:scale(1);opacity:.8}50%{transform:scale(1.5);opacity:.2}}
      @keyframes lf-recon-spin{to{transform:rotate(360deg)}}
      @keyframes lf-sos-marker{0%,100%{box-shadow:0 0 12px #ef444466,0 2px 8px rgba(0,0,0,.8)}50%{box-shadow:0 0 24px #ef4444cc,0 2px 8px rgba(0,0,0,.8)}}
      @keyframes lf-weather-signal{0%{transform:scale(.88);opacity:0}12%{opacity:.20}42%{opacity:.11}100%{transform:scale(1.52);opacity:0}}
      .lf-weather-marker{position:relative;width:40px;height:40px;display:grid;place-items:center;padding:0;border:1px solid transparent;border-radius:11px;background:transparent;color:var(--weather-color);overflow:visible;cursor:pointer;isolation:isolate;appearance:none;-webkit-tap-highlight-color:transparent;transition:background .18s ease,transform .18s ease}
      .lf-weather-marker:hover{background:rgba(4,9,17,.12)}
      .lf-weather-marker:focus-visible{outline:2px solid color-mix(in srgb,var(--weather-color) 82%,white 18%);outline-offset:2px}
      .lf-weather-core{position:relative;z-index:2;display:grid;place-items:center;width:27px;height:27px;border-radius:9px;background:linear-gradient(155deg,rgba(17,26,39,.97),rgba(4,8,15,.98));border:1px solid rgba(231,241,252,.24);box-shadow:0 2px 6px rgba(0,0,0,.43),inset 0 1px 0 rgba(255,255,255,.12);transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease}
      .lf-weather-core:before{content:"";position:absolute;inset:2px;border:1px solid color-mix(in srgb,var(--weather-color) 30%,transparent);border-radius:6px;pointer-events:none}
      .lf-weather-core svg{position:relative;width:16px;height:16px;color:var(--weather-color);filter:none;overflow:visible}
      .lf-weather-core svg{z-index:1}
      .lf-weather-fx{position:absolute;z-index:2;inset:0;overflow:hidden;border-radius:9px;pointer-events:none}
      .lf-weather-fx-rain i{position:absolute;top:10px;width:1.5px;height:5px;border-radius:2px;background:var(--weather-color);opacity:0;animation:lf-weather-rain-drop 1.05s linear infinite}
      .lf-weather-fx-rain i:nth-child(1){left:6px;animation-delay:-.6s}
      .lf-weather-fx-rain i:nth-child(2){left:13px;animation-delay:-.12s}
      .lf-weather-fx-rain i:nth-child(3){left:20px;animation-delay:-.82s}
      .lf-weather-marker[data-condition*="drizzle"] .lf-weather-fx-rain i{animation-duration:1.9s;opacity:.56}
      .lf-weather-fx-snow i{position:absolute;top:8px;width:2.5px;height:2.5px;border-radius:50%;background:#e3f4ff;opacity:0;animation:lf-weather-snow-drift 2.2s ease-in-out infinite}
      .lf-weather-fx-snow i:nth-child(1){left:7px;animation-delay:-.8s}
      .lf-weather-fx-snow i:nth-child(2){left:14px;animation-delay:-1.6s}
      .lf-weather-fx-snow i:nth-child(3){left:21px;animation-delay:-.25s}
      .lf-weather-fx-fog i{position:absolute;left:-4px;width:35px;height:1px;background:color-mix(in srgb,var(--weather-color) 68%,white);opacity:0;animation:lf-weather-fog-drift 4.4s ease-in-out infinite}
      .lf-weather-fx-fog i:first-child{top:11px}
      .lf-weather-fx-fog i:last-child{top:18px;animation-delay:-2.2s}
      .lf-weather-fx-storm{inset:2px;border-radius:7px;background:rgba(255,235,195,.12);opacity:0;animation:lf-weather-storm-flash 7.6s steps(1,end) infinite}
      .lf-weather-fx-sun{inset:-4px;z-index:0;overflow:visible;border:1px solid rgba(244,202,118,.38);border-radius:50%;box-shadow:0 0 10px rgba(244,202,118,.14);opacity:.12;animation:lf-weather-sun-breathe 5.8s ease-in-out infinite}
      .lf-weather-marker[data-weather-code="51"] .lf-weather-fx-rain i,.lf-weather-marker[data-weather-code="53"] .lf-weather-fx-rain i,.lf-weather-marker[data-weather-code="55"] .lf-weather-fx-rain i{animation-duration:1.9s;opacity:.56}
      .lf-weather-marker[data-weather-code="65"] .lf-weather-fx-rain i{animation-duration:.78s;opacity:.86}
      @keyframes lf-weather-sun-breathe{0%,100%{transform:scale(.94);opacity:.06}50%{transform:scale(1.08);opacity:.22}}
      @keyframes lf-weather-rain-drop{0%{transform:translateY(-5px) rotate(18deg);opacity:0}22%{opacity:.62}100%{transform:translateY(9px) rotate(18deg);opacity:0}}
      @keyframes lf-weather-snow-drift{0%{transform:translate(0,-4px);opacity:0}28%{opacity:.8}100%{transform:translate(3px,11px);opacity:0}}
      @keyframes lf-weather-fog-drift{0%,100%{transform:translateX(-3px);opacity:.13}50%{transform:translateX(4px);opacity:.46}}
      @keyframes lf-weather-storm-flash{0%,9%,100%{opacity:0}9.3%{opacity:.28}10%{opacity:.04}10.3%{opacity:.18}11%{opacity:0}}

      .lf-weather-marker:hover .lf-weather-core,.lf-weather-marker:focus-visible .lf-weather-core{transform:translateY(-1px);border-color:color-mix(in srgb,var(--weather-color) 64%,white 14%);box-shadow:0 4px 10px rgba(0,0,0,.46),inset 0 1px 0 rgba(255,255,255,.16)}
      .lf-weather-ripple{position:absolute;z-index:1;inset:0;border:1px solid color-mix(in srgb,var(--weather-color) 54%,transparent);border-radius:13px;pointer-events:none;opacity:0;transform-origin:center;animation:lf-weather-signal 5.8s cubic-bezier(.16,1,.3,1) infinite;animation-delay:var(--weather-delay,0s)}
      .lf-weather-marker[data-freshness="DELAYED"] .lf-weather-ripple{animation-duration:8.2s;border-style:dashed}
      .lf-weather-label{position:absolute;z-index:4;top:32px;left:50%;transform:translate(-50%,3px);opacity:0;display:flex;align-items:center;gap:7px;max-width:180px;padding:5px 8px;border:1px solid color-mix(in srgb,var(--weather-color) 30%,rgba(255,255,255,.12));border-radius:8px;background:rgba(4,9,16,.96);box-shadow:0 8px 24px rgba(0,0,0,.34),inset 0 1px 0 rgba(255,255,255,.06);backdrop-filter:blur(10px);font:700 8px/1.15 "IBM Plex Mono",monospace;white-space:nowrap;pointer-events:none;transition:opacity .16s ease,transform .16s ease}
      .lf-weather-label b{max-width:115px;overflow:hidden;text-overflow:ellipsis;color:#e7edf5;letter-spacing:.045em}
      .lf-weather-label i{font-style:normal;padding-left:7px;border-left:1px solid rgba(255,255,255,.16);color:#f2d38b;font-weight:800}
      .lf-weather-marker:hover .lf-weather-label,.lf-weather-marker:focus-visible .lf-weather-label{opacity:1;transform:translate(-50%,0)}
      .lf-weather-marker[data-freshness="STALE"] .lf-weather-core,.lf-weather-marker[data-freshness="UNKNOWN"] .lf-weather-core,.lf-weather-marker[data-freshness="EXPIRED"] .lf-weather-core,.lf-weather-marker[data-freshness="UNAVAILABLE"] .lf-weather-core{opacity:.58;border-color:rgba(219,228,239,.13);box-shadow:0 1px 3px rgba(0,0,0,.28)}
      .lf-weather-marker[data-freshness="STALE"] .lf-weather-ripple,.lf-weather-marker[data-freshness="UNKNOWN"] .lf-weather-ripple,.lf-weather-marker[data-freshness="EXPIRED"] .lf-weather-ripple,.lf-weather-marker[data-freshness="UNAVAILABLE"] .lf-weather-ripple{animation:none;opacity:0}
      .lf-weather-marker[data-freshness="STALE"] .lf-weather-fx,.lf-weather-marker[data-freshness="UNKNOWN"] .lf-weather-fx,.lf-weather-marker[data-freshness="EXPIRED"] .lf-weather-fx,.lf-weather-marker[data-freshness="UNAVAILABLE"] .lf-weather-fx{display:none;animation:none}
      .lf-weather-marker[data-freshness="DELAYED"] .lf-weather-core{border-style:dashed}
      .lf-weather-marker[data-freshness="DELAYED"] .lf-weather-fx-rain i{animation-duration:1.8s}
      @keyframes lf-natural-event-pulse{0%{transform:scale(.9);opacity:0}15%{opacity:.18}48%{opacity:.08}100%{transform:scale(1.5);opacity:0}}
      .lf-natural-event-marker{position:relative;width:38px;height:38px;display:grid;place-items:center;padding:0;border:1px solid transparent;border-radius:11px;background:transparent;color:var(--event-color);overflow:visible;cursor:pointer;isolation:isolate;appearance:none;-webkit-tap-highlight-color:transparent}
      .lf-natural-event-marker:focus-visible{outline:2px solid color-mix(in srgb,var(--event-color) 82%,white 18%);outline-offset:2px}
      .lf-natural-event-core{position:relative;z-index:2;display:grid;place-items:center;width:26px;height:26px;border-radius:9px;background:linear-gradient(155deg,rgba(17,25,36,.97),rgba(4,8,14,.98));border:1px solid color-mix(in srgb,var(--event-color) 44%,rgba(255,255,255,.28));box-shadow:0 2px 6px rgba(0,0,0,.38),inset 0 1px 0 rgba(255,255,255,.1)}
      .lf-natural-event-core svg{width:17px;height:17px;color:var(--event-color)}
      .lf-natural-event-pulse{position:absolute;inset:0;border:1px solid color-mix(in srgb,var(--event-color) 62%,transparent);border-radius:12px;opacity:0;pointer-events:none;animation:lf-natural-event-pulse 6.4s cubic-bezier(.16,1,.3,1) infinite;animation-delay:var(--event-delay,0s)}
      .lf-natural-event-marker[data-event-type="volcano"] .lf-natural-event-pulse{animation-duration:9s;border-style:dashed}
      .lf-natural-event-marker[data-event-type="natural-event"] .lf-natural-event-pulse{animation-duration:8s;border-style:dotted}
      .lf-natural-event-label{position:absolute;z-index:4;top:32px;left:50%;transform:translate(-50%,3px);opacity:0;display:flex;align-items:center;gap:6px;max-width:210px;padding:5px 7px;border:1px solid color-mix(in srgb,var(--event-color) 26%,rgba(255,255,255,.12));border-radius:7px;background:rgba(4,9,16,.96);box-shadow:0 8px 24px rgba(0,0,0,.32);font:700 8px/1.15 "IBM Plex Mono",monospace;white-space:nowrap;pointer-events:none;transition:opacity .16s ease,transform .16s ease}
      .lf-natural-event-label b{color:#e7edf5;letter-spacing:.045em}
      .lf-natural-event-label i{font-style:normal;padding-left:6px;border-left:1px solid rgba(255,255,255,.15);color:var(--event-color)}
      .lf-natural-event-marker:hover .lf-natural-event-label,.lf-natural-event-marker:focus-visible .lf-natural-event-label{opacity:1;transform:translate(-50%,0)}
      .lf-natural-event-marker[data-freshness="STALE"] .lf-natural-event-core,.lf-natural-event-marker[data-freshness="UNKNOWN"] .lf-natural-event-core,.lf-natural-event-marker[data-freshness="EXPIRED"] .lf-natural-event-core,.lf-natural-event-marker[data-freshness="UNAVAILABLE"] .lf-natural-event-core{opacity:.5}
      .lf-natural-event-marker[data-freshness="STALE"] .lf-natural-event-pulse,.lf-natural-event-marker[data-freshness="UNKNOWN"] .lf-natural-event-pulse,.lf-natural-event-marker[data-freshness="EXPIRED"] .lf-natural-event-pulse,.lf-natural-event-marker[data-freshness="UNAVAILABLE"] .lf-natural-event-pulse,.lf-natural-event-marker[data-freshness="MODELLED"] .lf-natural-event-pulse{animation:none;opacity:0}
      .lf-natural-event-marker[data-freshness="DELAYED"] .lf-natural-event-pulse{animation-duration:10s;border-style:dashed}
      @media(prefers-reduced-motion:reduce){.lf-natural-event-pulse,.lf-natural-event-marker,.lf-natural-event-label{animation:none!important;transition:none!important}.lf-natural-event-pulse{display:none}}
      @media(prefers-reduced-motion:reduce){.lf-weather-core,.lf-weather-ripple,.lf-weather-marker,.lf-weather-label,.lf-weather-fx,.lf-weather-fx *{animation:none!important;transition:none!important}.lf-weather-ripple,.lf-weather-fx{display:none}}
    `
    document.head.appendChild(s)
  }, [])

  const geoCount = geofences?.length ?? 0
  const riskCount = riskZones?.length ?? 0


  // Selected convoy route + historical replay are separate spatial datasets.
  // Historical fixes use their own symbol treatment and never replace live device markers.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return

    const routeSourceId = 'gps-selected-convoy-route'
    const validRoute = convoyRoute.filter(point =>
      Number.isFinite(point.lat) && Number.isFinite(point.lng) &&
      point.lat >= -90 && point.lat <= 90 && point.lng >= -180 && point.lng <= 180
    )
    const routeData: GeoJSON.FeatureCollection<GeoJSON.LineString, Record<string, string>> = {
      type: 'FeatureCollection',
      features: validRoute.length >= 2 ? [{
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: validRoute.map(point => [point.lng, point.lat]) },
        properties: { kind: 'planned_convoy_route' },
      }] : [],
    }
    const routeSource = map.getSource(routeSourceId) as maplibregl.GeoJSONSource | undefined
    if (routeSource) routeSource.setData(routeData)
    else map.addSource(routeSourceId, { type: 'geojson', data: routeData })

    const routeBeforeLayer = map.getLayer('lf-operational-device-points') ? 'lf-operational-device-points' : undefined
    if (!map.getLayer('gps-selected-convoy-route-shadow')) {
      map.addLayer({
        id: 'gps-selected-convoy-route-shadow',
        type: 'line',
        source: routeSourceId,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#020711', 'line-width': 10, 'line-opacity': 0.82, 'line-blur': 1.1 },
      }, routeBeforeLayer)
    }
    if (!map.getLayer('gps-selected-convoy-route-line')) {
      map.addLayer({
        id: 'gps-selected-convoy-route-line',
        type: 'line',
        source: routeSourceId,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#8be7f4', 'line-width': 4, 'line-opacity': 0.96, 'line-dasharray': [2.2, 1.1] },
      }, routeBeforeLayer)
    }

    const replaySourceId = 'gps-convoy-replay-positions'
    const validReplay = (convoyReplayPositions ?? []).filter(point =>
      Number.isFinite(point.lat) && Number.isFinite(point.lng) &&
      point.lat >= -90 && point.lat <= 90 && point.lng >= -180 && point.lng <= 180
    )
    const replayData: GeoJSON.FeatureCollection<GeoJSON.Point, Record<string, string>> = {
      type: 'FeatureCollection',
      features: validReplay.map(point => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [point.lng, point.lat] },
        properties: {
          id: point.id,
          label: point.officer_name || point.name || 'Convoy escort',
          position_state: point.position_state || 'recorded',
          status: point.status || 'recorded',
        },
      })),
    }
    const replaySource = map.getSource(replaySourceId) as maplibregl.GeoJSONSource | undefined
    if (replaySource) replaySource.setData(replayData)
    else map.addSource(replaySourceId, { type: 'geojson', data: replayData })

    if (!map.getLayer('gps-convoy-replay-glow')) {
      map.addLayer({
        id: 'gps-convoy-replay-glow',
        type: 'circle',
        source: replaySourceId,
        paint: {
          'circle-radius': 15,
          'circle-color': '#58d8f0',
          'circle-opacity': 0.24,
          'circle-blur': 0.8,
        },
      })
    }
    const replayTone: maplibregl.ExpressionSpecification = ['match', ['get', 'status'],
      'off_route', '#fb7185',
      'behind', '#fbbf24',
      'ahead', '#a78bfa',
      'on_track', '#58d8f0',
      '#8bd5e8',
    ]
    if (!map.getLayer('gps-convoy-replay-points')) {
      map.addLayer({
        id: 'gps-convoy-replay-points',
        type: 'circle',
        source: replaySourceId,
        paint: {
          'circle-radius': 6,
          'circle-color': '#081522',
          'circle-stroke-color': replayTone,
          'circle-stroke-width': 2.5,
          'circle-opacity': 0.98,
        },
      })
    }
    if (!map.getLayer('gps-convoy-replay-labels')) {
      map.addLayer({
        id: 'gps-convoy-replay-labels',
        type: 'symbol',
        source: replaySourceId,
        layout: {
          'text-field': ['get', 'label'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 10,
          'text-offset': [0, 1.35],
          'text-anchor': 'top',
          'text-max-width': 14,
          'text-optional': true,
        },
        paint: {
          'text-color': '#e4f7ff',
          'text-halo-color': 'rgba(3,9,18,.96)',
          'text-halo-width': 1.6,
        },
      })
    }
  }, [mapReady, convoyRoute, convoyReplayPositions])

  return (
    <div className="spatial-map-surface" data-spatial-surface="fleet-2d"
      data-map-ready={mapReady ? 'true' : 'false'} data-map-idle={mapIdle ? 'true' : 'false'}
      style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%', background: '#05070d' }} />

      <div className="fleet-map-control-dock" role="group" aria-label="Map controls">
        <section className="fleet-map-control-group" aria-label="World context">
          <div className="fleet-map-control-group__label">World context</div>
          <button
            type="button"
            className="fleet-map-control"
            data-active={worldSpatialOn}
            aria-pressed={worldSpatialOn}
            onClick={() => setWorldSpatialOn(value => !value)}
            title={worldSpatialOn ? 'Hide external world intelligence' : 'Show external world intelligence'}
          >
            <Globe2 size={16} aria-hidden="true" />
            <span className="fleet-map-control__copy"><strong>World signals</strong><small>{!worldSpatialOn ? 'Hidden' : worldError ? 'Source issue' : worldFetching ? 'Updating' : 'Visible'}</small></span>
          </button>
          {trafficStatus?.configured && (
            <button
              type="button"
              className="fleet-map-control"
              data-active={trafficOn}
              aria-pressed={trafficOn}
              onClick={() => setTrafficOn(value => !value)}
              title={trafficOn ? 'Hide traffic conditions' : 'Show traffic conditions'}
            >
              <Activity size={16} aria-hidden="true" />
              <span className="fleet-map-control__copy"><strong>Traffic</strong><small>{trafficOn ? 'Visible' : 'Off'}</small></span>
            </button>
          )}
        </section>

        <section className="fleet-map-control-group" aria-label="Imagery and basemap">
          <div className="fleet-map-control-group__label">Map appearance</div>
          <button
            type="button"
            className="fleet-map-control"
            data-active={mapMode !== 'dark' && mapMode !== 'latest'}
            onClick={cycleMapMode}
            title="Cycle between Streetwise, labelled hybrid satellite and Earth-observation basemaps"
            aria-label={`Change basemap. Current: ${mapMode === 'dark' ? 'Streetwise' : mapMode === 'satellite' ? 'Hybrid satellite' : mapMode === 'earth' ? 'Earth observation' : 'Latest imagery'}`}
          >
            <Layers3 size={16} aria-hidden="true" />
            <span className="fleet-map-control__copy"><strong>Basemap</strong><small>{mapMode === 'dark' ? 'Streetwise' : mapMode === 'satellite' ? 'Hybrid' : mapMode === 'earth' ? 'Earth view' : 'Latest'}</small></span>
          </button>
          <button
            type="button"
            className="fleet-map-control"
            data-active={mapMode === 'latest'}
            aria-pressed={mapMode === 'latest'}
            onClick={() => mapMode === 'latest' ? cycleMapMode() : activateLatestImagery()}
            title={mapMode === 'latest' ? 'Return to the standard basemap' : 'Open the latest validated satellite observation'}
          >
            <Satellite size={16} aria-hidden="true" />
            <span className="fleet-map-control__copy"><strong>Latest imagery</strong><small>{reconLoading ? 'Loading' : mapMode === 'latest' ? 'Active' : 'On demand'}</small></span>
          </button>
        </section>

        <section className="fleet-map-control-group fleet-map-control-group--navigation" aria-label="Map navigation">
          <div className="fleet-map-control-group__label">Navigation</div>
          <div className="fleet-map-navigation">
            <button type="button" className="fleet-map-icon-control" onClick={() => mapRef.current?.zoomOut()} title="Zoom out" aria-label="Zoom out">
              <Minus size={16} aria-hidden="true" />
            </button>
            <button type="button" className="fleet-map-icon-control" onClick={() => mapRef.current?.zoomIn()} title="Zoom in" aria-label="Zoom in">
              <Plus size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="fleet-map-control fleet-map-control--fit"
              onClick={() => {
                const positioned = vehicles.filter(v => v.lat != null && v.lng != null &&
                  Number.isFinite(Number(v.lat)) && Number.isFinite(Number(v.lng)) &&
                  Number(v.lat) >= -90 && Number(v.lat) <= 90 &&
                  Number(v.lng) >= -180 && Number(v.lng) <= 180)
                const mapInstance = mapRef.current
                if (!positioned.length || !mapInstance) return
                if (positioned.length === 1) {
                  mapInstance.flyTo({ center: [Number(positioned[0].lng), Number(positioned[0].lat)], zoom: Math.max(10, mapInstance.getZoom()), duration: 700 })
                  return
                }
                const longitudes = positioned.map(v => Number(v.lng))
                const latitudes = positioned.map(v => Number(v.lat))
                const west = Math.min(...longitudes)
                const east = Math.max(...longitudes)
                const south = Math.min(...latitudes)
                const north = Math.max(...latitudes)
                // Coincident or near-identical fixes need a non-zero extent;
                // otherwise a multi-device fit can create invalid bounds.
                const longitudePad = east - west < 0.001 ? 0.001 : 0
                const latitudePad = north - south < 0.001 ? 0.001 : 0
                mapInstance.fitBounds(
                  [[west - longitudePad, south - latitudePad], [east + longitudePad, north + latitudePad]],
                  { padding: { top: 90, right: 90, bottom: 110, left: 90 }, maxZoom: 8, duration: 750 },
                )
              }}
              disabled={!vehicles.some(v => v.lat != null && v.lng != null && Number.isFinite(Number(v.lat)) && Number.isFinite(Number(v.lng)) && Number(v.lat) >= -90 && Number(v.lat) <= 90 && Number(v.lng) >= -180 && Number(v.lng) <= 180)}
              title="Fit all positioned operational devices"
            >
              <Focus size={15} aria-hidden="true" />
              <span className="fleet-map-control__copy"><strong>Fit devices</strong><small>All positions</small></span>
            </button>
          </div>
        </section>
      </div>

      <div className="fleet-map-coordinate" role="status" aria-live="polite">
        <span className="fleet-map-coordinate__mode" ref={coordsModeRef}>MAP CENTRE</span>
        <span className="fleet-map-coordinate__value" ref={coordsRef}>35.5000°N 1.2000°E</span>
      </div>
    </div>
  )
}
