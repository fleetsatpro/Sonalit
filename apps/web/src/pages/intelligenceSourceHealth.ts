export type IntelSourceRow = Record<string, unknown>;

export type RunState = {
  label: string;
  tone: 'healthy' | 'warning' | 'danger' | 'neutral';
  explanation: string;
};

type JsonRecord = Record<string, unknown>;

const asRecord = (value: unknown): JsonRecord => (
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as JsonRecord
    : {}
);

function sourceMetadata(source: IntelSourceRow): JsonRecord {
  const raw = source.metadata;
  if (raw !== null && typeof raw === 'object' && !Array.isArray(raw)) return raw as JsonRecord;
  if (typeof raw === 'string') {
    try {
      const parsed: unknown = JSON.parse(raw);
      return asRecord(parsed);
    } catch {
      return {};
    }
  }
  return {};
}

function parsedTime(value: unknown): number | null {
  if (value instanceof Date) {
    const result = value.getTime();
    return Number.isFinite(result) ? result : null;
  }
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || !value.trim()) return null;
  const result = Date.parse(value);
  return Number.isFinite(result) ? result : null;
}

const SUCCESS_STATES = new Set(['success', 'succeeded', 'complete', 'completed', 'ok']);
const FAILURE_STATES = new Set(['failed', 'failure', 'error', 'unavailable', 'partial', 'degraded']);
const RUNNING_STATES = new Set(['running', 'queued', 'pending', 'started', 'in_progress', 'in-progress']);
const FRESH_FOR_MS = 24 * 60 * 60 * 1000;
const CLOCK_SKEW_TOLERANCE_MS = 5 * 60 * 1000;

export function isIntelDiscoverySource(source: IntelSourceRow): boolean {
  const meta = sourceMetadata(source);
  return String(meta.role || '').toLowerCase() === 'discovery'
    || String(meta.collection_mode || '').toLowerCase() === 'link_out'
    || meta.observation_ingestion === false;
}

/**
 * Classifies a registered source without conflating stored observations with a
 * verified provider run. Observation activity can prove that data arrived; it
 * cannot, by itself, prove that the current provider adapter is healthy.
 */
export function getIntelSourceRunState(
  source: IntelSourceRow,
  run?: IntelSourceRow | null,
  nowMs = Date.now(),
): RunState {
  const meta = sourceMetadata(source);
  if (isIntelDiscoverySource(source)) {
    return {
      label: 'DISCOVERY / LINK-OUT',
      tone: 'neutral',
      explanation: 'Registered for discovery and navigation only. It is not ingested as an observation feed.',
    };
  }
  if (meta.authorized_only === true && meta.configured !== true) {
    return {
      label: 'AUTHORISED FEED PENDING',
      tone: 'warning',
      explanation: 'The authorized ingestion bridge is registered but is not configured. No private group scraping is attempted.',
    };
  }
  if (source.active === false) {
    return {
      label: 'INACTIVE',
      tone: 'neutral',
      explanation: 'The source is disabled in the source registry.',
    };
  }

  const metrics = asRecord(run?.metrics);
  const observations24h = Math.max(0, Number(metrics.observations_24h ?? run?.observations_24h ?? 0) || 0);
  const observationsTotal = Math.max(0, Number(metrics.observations_total ?? run?.observations_total ?? 0) || 0);
  const latestObservationMs = parsedTime(
    metrics.latest_observation ?? source.latest_observation ?? source.latest_observation_at,
  );
  const latestObservationIsRecent = latestObservationMs !== null
    && latestObservationMs <= nowMs + CLOCK_SKEW_TOLERANCE_MS
    && nowMs - latestObservationMs <= FRESH_FOR_MS;
  const recentObservationActivity = observations24h > 0 && latestObservationIsRecent;
  const anyObservationHistory = observationsTotal > 0 || latestObservationMs !== null;

  const healthValue = run?.health;
  const hasRunRecord = healthValue !== null
    && typeof healthValue === 'object'
    && !Array.isArray(healthValue);

  if (!hasRunRecord) {
    if (recentObservationActivity) {
      return {
        label: 'OBSERVATIONS · RUN UNVERIFIED',
        tone: 'warning',
        explanation: observations24h + ' persisted observation(s) were recorded in the last 24 hours, most recently '
          + new Date(latestObservationMs as number).toISOString()
          + '. Data activity is visible, but no provider run record exists; provider health is not verified.',
      };
    }
    if (observations24h > 0) {
      return {
        label: 'OBSERVATION TIMING UNKNOWN',
        tone: 'warning',
        explanation: observations24h + ' observation(s) are reported in the last 24 hours, but their latest timestamp is missing, invalid or outside the allowed clock-skew window. No provider run record exists.',
      };
    }
    if (anyObservationHistory) {
      const lastSeen = latestObservationMs === null
        ? 'The latest observation timestamp is unavailable.'
        : 'The latest observation is ' + new Date(latestObservationMs).toISOString() + '.';
      return {
        label: 'NO RECENT OBSERVATIONS',
        tone: 'warning',
        explanation: 'Historical source observations exist, but none are verified in the last 24 hours and no provider run record exists. ' + lastSeen,
      };
    }
    return {
      label: 'NO VERIFIED RUN',
      tone: 'warning',
      explanation: 'No provider run record or recent persisted observations were returned for this active source. Collection health is unverified, not healthy.',
    };
  }

  const record = asRecord(healthValue);
  const state = String(record.status || '').trim().toLowerCase();
  const errorCount = Number(record.error_count || 0);
  const activityNote = recentObservationActivity
    ? ' Persisted observations are still arriving (' + observations24h + ' in the last 24 hours), but this does not override the run result.'
    : '';

  if (RUNNING_STATES.has(state)) {
    return {
      label: 'RUN IN PROGRESS',
      tone: 'neutral',
      explanation: 'The latest provider run has not completed.' + activityNote,
    };
  }
  if (FAILURE_STATES.has(state) || (Number.isFinite(errorCount) && errorCount > 0)) {
    return {
      label: 'LATEST RUN FAILED',
      tone: 'danger',
      explanation: 'The latest provider run reported ' + (state || 'an error') + ' with ' + (Number.isFinite(errorCount) ? errorCount : 0) + ' recorded error(s).'
        + (record.error_message ? ' Provider detail: ' + String(record.error_message) : '')
        + activityNote,
    };
  }
  if (SUCCESS_STATES.has(state)) {
    const finishedAt = parsedTime(record.finished_at ?? record.started_at);
    if (finishedAt === null) {
      return {
        label: 'SUCCESS TIME UNVERIFIED',
        tone: 'warning',
        explanation: 'The provider reported success, but its completion timestamp is missing or invalid. Freshness cannot be verified.' + activityNote,
      };
    }
    if (finishedAt > nowMs + CLOCK_SKEW_TOLERANCE_MS) {
      return {
        label: 'SUCCESS TIME IN FUTURE',
        tone: 'warning',
        explanation: 'The provider completion timestamp is ahead of the current clock. The run is not marked healthy until its timestamp is corrected.' + activityNote,
      };
    }
    if (nowMs - finishedAt > FRESH_FOR_MS) {
      return {
        label: recentObservationActivity ? 'STALE RUN · OBSERVATIONS FLOWING' : 'STALE SUCCESS',
        tone: 'warning',
        explanation: 'The last verified provider success completed at ' + new Date(finishedAt).toISOString() + ', more than 24 hours ago.'
          + activityNote,
      };
    }
    return {
      label: 'RECENT RUN SUCCEEDED',
      tone: 'healthy',
      explanation: 'The latest provider run completed successfully within the last 24 hours. This verifies a recent run, not continuous availability or complete source coverage.' + activityNote,
    };
  }

  return {
    label: 'RUN STATE UNVERIFIED',
    tone: 'warning',
    explanation: 'A provider run record exists, but its status is not a recognised completed or in-progress state. Collection health is unverified.' + activityNote,
  };
}
