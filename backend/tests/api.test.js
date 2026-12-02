import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import {
  calculatePriorityScore,
  canTransitionStatus,
  haversineDistanceKm,
  rankNearestTeams,
} from '../src/utils/geo.js';
import { resetMockStore } from '../src/services/dataStore.js';

describe('Core Geo & State Machine Algorithms', () => {
  it('computes accurate Haversine distance in Bengaluru', () => {
    const mgRoad = { lat: 12.9756, lng: 77.6066 };
    const silkBoard = { lat: 12.9172, lng: 77.6228 };
    const dist = haversineDistanceKm(mgRoad, silkBoard);
    assert.ok(dist > 6.0 && dist < 7.5, `Expected ~6.7 km, got ${dist}`);
  });

  it('calculates priority score capped at 100 and 0 for resolved', () => {
    const now = Date.now();
    const critFire = {
      type: 'fire',
      severity: 'critical',
      status: 'reported',
      createdAt: new Date(now - 30 * 60_000).toISOString(),
    };
    const score = calculatePriorityScore(critFire, now);
    assert.equal(score, 85); // 55 + 15 + 15

    const resolved = { ...critFire, status: 'resolved' };
    assert.equal(calculatePriorityScore(resolved, now), 0);
  });

  it('enforces valid status state machine transitions', () => {
    assert.equal(canTransitionStatus('reported', 'assigned'), true);
    assert.equal(canTransitionStatus('assigned', 'en_route'), true);
    assert.equal(canTransitionStatus('en_route', 'arrived'), true);
    assert.equal(canTransitionStatus('arrived', 'resolved'), true);
    assert.equal(canTransitionStatus('reported', 'arrived'), false);
    assert.equal(canTransitionStatus('resolved', 'assigned'), false);
  });

  it('ranks nearest available teams matching incident type', () => {
    const incident = { type: 'fire', location: { lat: 12.9752, lng: 77.6012 } };
    const teams = [
      { id: 'T-MED', role: 'medical', status: 'available', resourceId: 'R-MED', location: { lat: 12.975, lng: 77.601 } },
      { id: 'T-FIRE-FAR', role: 'fire', status: 'available', resourceId: 'R-F2', location: { lat: 12.9345, lng: 77.6264 } },
      { id: 'T-FIRE-NEAR', role: 'fire', status: 'available', resourceId: 'R-F1', location: { lat: 12.9866, lng: 77.5877 } },
    ];
    const resources = [
      { id: 'R-MED', status: 'available', location: { lat: 12.975, lng: 77.601 } },
      { id: 'R-F1', status: 'available', location: { lat: 12.9866, lng: 77.5877 } },
      { id: 'R-F2', status: 'available', location: { lat: 12.9345, lng: 77.6264 } },
    ];

    const ranked = rankNearestTeams(incident, teams, resources);
    assert.equal(ranked.length, 2);
    assert.equal(ranked[0].id, 'T-FIRE-NEAR');
    assert.equal(ranked[1].id, 'T-FIRE-FAR');
  });
});

describe('REST API End-to-End Flow', () => {
  let server;
  let baseUrl;

  before(async () => {
    resetMockStore();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('executes report -> login -> assign -> status updates -> citizen track -> resource CRUD', async () => {
    // 1. Health check
    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');

    // 2. Citizen reports medical emergency
    const reportRes = await fetch(`${baseUrl}/incidents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'medical',
        severity: 'critical',
        description: 'Automated test cardiac arrest near MG Road metro station.',
        location: { lat: 12.9755, lng: 77.6066, address: 'MG Road Metro, Bengaluru' },
        reporter: { name: 'Test Citizen', phone: '+91-99000-11111' },
      }),
    });
    assert.equal(reportRes.status, 201);
    const reportData = await reportRes.json();
    assert.ok(reportData.trackingId.startsWith('EMG-2026-'));
    const incidentId = reportData.incident.id;

    // 3. Dispatcher logs in
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'dispatcher@resqcloud.in', password: 'Dispatch@123' }),
    });
    assert.equal(loginRes.status, 200);
    const { token } = await loginRes.json();
    assert.ok(token);

    // 4. Assign nearest available medical team (TEAM-MED-1)
    const assignRes = await fetch(`${baseUrl}/incidents/${incidentId}/assign`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ teamId: 'TEAM-MED-1' }),
    });
    assert.equal(assignRes.status, 200);
    const assignData = await assignRes.json();
    assert.equal(assignData.incident.status, 'assigned');

    // 5. Reject invalid jump assigned -> resolved? Wait: assigned -> resolved is allowed as cancel,
    //    let's verify invalid transition reported -> arrived on another incident or test en_route -> arrived -> resolved
    const enRouteRes = await fetch(`${baseUrl}/incidents/${incidentId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: 'en_route' }),
    });
    assert.equal(enRouteRes.status, 200);

    const arrivedRes = await fetch(`${baseUrl}/incidents/${incidentId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: 'arrived' }),
    });
    assert.equal(arrivedRes.status, 200);

    const resolvedRes = await fetch(`${baseUrl}/incidents/${incidentId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: 'resolved' }),
    });
    assert.equal(resolvedRes.status, 200);

    // 6. Citizen tracks by trackingId
    const trackRes = await fetch(`${baseUrl}/incidents/${reportData.trackingId}`);
    assert.equal(trackRes.status, 200);
    const trackData = await trackRes.json();
    assert.equal(trackData.incident.status, 'resolved');
    assert.equal(trackData.incident.timeline.length, 5);

    // 7. Resource CRUD
    const createRes = await fetch(`${baseUrl}/resources`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        name: 'Test Rescue Boat 99',
        type: 'rescue_boat',
        plateNumber: 'KA-TEST-99',
        status: 'available',
        location: { lat: 12.95, lng: 77.61, stationName: 'Test Dock' },
        capacity: 6,
      }),
    });
    assert.equal(createRes.status, 201);
    const { resource } = await createRes.json();

    const delRes = await fetch(`${baseUrl}/resources/${resource.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(delRes.status, 200);
  });
});
