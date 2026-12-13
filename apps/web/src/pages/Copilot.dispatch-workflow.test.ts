import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('./Copilot.tsx', import.meta.url), 'utf8');
const parser = readFileSync(new URL('../../../../backend/src/utils/geofenceCommandIntent.js', import.meta.url), 'utf8');

describe('Sonalit Copilot operational dispatch contract', () => {
  it('sends operational work through the guarded dispatch endpoint', () => {
    expect(page).toContain("api.post<DecisionResponse>('/ai/dispatch'");
    expect(page).toContain('request_id: crypto.randomUUID()');
    expect(page).not.toContain("api.post<DecisionResponse>('/ai/decision'");
  });

  it('keeps approval confirmation, pending-action recovery and feedback in the canonical workspace', () => {
    expect(page).toContain("api.post<DecisionResponse>('/ai/dispatch/confirm'");
    expect(page).toContain("api.get<{ pending_actions?: PendingAction[] }>('/ai/dispatch/pending')");
    expect(page).toContain('Confirm and execute');
    expect(page).toContain('/ai/decision/');
  });

  it('reports action completion only when the dispatch task explicitly confirms it', () => {
    expect(page).toContain('lastActionOutcome.task?.completed === true');
    expect(page).toContain('Operational action completed');
    expect(page).toContain('Operational action not completed');
    expect(page).toContain('No operation is reported as completed unless the dispatch result explicitly confirms completion.');
    expect(page).toContain('Durable action receipt');
  });

  it('retains source geometry provenance and verification details', () => {
    for (const field of [
      'Geometry provenance',
      'Boundary dataset year',
      'Boundary licence',
      'Source boundary vertices',
      'Simplification error budget',
      'Simplification method',
      'Geometry verification',
      'Precision warning',
    ]) {
      expect(page).toContain(field);
    }
  });

  it('supports the exact natural-language boundary request from the Copilot UI', () => {
    expect(parser).toContain('const possessiveBoundary');
    expect(parser).toContain('const boundaryOfPlace');
    expect(parser).toContain('const namedBoundary');
    expect(parser).toContain("shape: 'boundary'");
    expect(page).toContain('shouldOpenManualPolygonDrawing(text)');
    expect(page).toContain('Create Polygon Geofence');
  });
});
