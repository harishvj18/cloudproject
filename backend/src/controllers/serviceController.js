import {
  listIncidents,
  listNearbyServices,
  listResources,
  listTeams,
} from '../services/dataStore.js';
import { haversineDistanceKm } from '../utils/geo.js';
import { getRecentNotifications } from '../services/notificationService.js';
import {
  createPresignedUpload,
  getMockUpload,
  saveMockUpload,
} from '../services/storageService.js';

export async function getNearbyServices(req, res) {
  const lat = Number(req.query.lat) || 12.9716;
  const lng = Number(req.query.lng) || 77.5946;
  const category = req.query.category || 'all';

  let services = await listNearbyServices();
  if (category !== 'all') {
    services = services.filter((s) => s.category === category);
  }

  const origin = { lat, lng };
  const ranked = services
    .map((srv) => {
      const distanceKm = haversineDistanceKm(origin, srv.location);
      const etaMins = Math.max(2, Math.round((distanceKm / 26) * 60));
      return { ...srv, distanceKm, etaMins };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return res.json({ origin, services: ranked });
}

export async function getAnalytics(req, res) {
  const [incidents, resources, teams] = await Promise.all([
    listIncidents(),
    listResources(),
    listTeams(),
  ]);

  const activeIncidents = incidents.filter((i) => i.status !== 'resolved');
  const criticalActive = activeIncidents.filter((i) => i.severity === 'critical').length;
  const availableTeams = teams.filter((t) => t.status === 'available').length;
  const availableResources = resources.filter((r) => r.status === 'available').length;

  // Calculate average response time (reported -> assigned or arrived)
  const responseDurations = [];
  for (const inc of incidents) {
    const reported = inc.timeline?.find((t) => t.status === 'reported');
    const arrived = inc.timeline?.find((t) => t.status === 'arrived' || t.status === 'en_route');
    if (reported && arrived) {
      const mins = Math.max(
        2,
        Math.round((new Date(arrived.timestamp) - new Date(reported.timestamp)) / 60_000)
      );
      responseDurations.push(mins);
    }
  }
  const avgResponseMins = responseDurations.length
    ? Number((responseDurations.reduce((a, b) => a + b, 0) / responseDurations.length).toFixed(1))
    : 6.8;

  const byTypeMap = { accident: 0, fire: 0, flood: 0, medical: 0 };
  const bySeverityMap = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const inc of incidents) {
    byTypeMap[inc.type] = (byTypeMap[inc.type] || 0) + 1;
    bySeverityMap[inc.severity] = (bySeverityMap[inc.severity] || 0) + 1;
  }

  const byType = Object.entries(byTypeMap).map(([name, count]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    count,
  }));

  const bySeverity = Object.entries(bySeverityMap).map(([name, count]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    count,
  }));

  const responseTrend = [
    { window: '14:00', avgMins: 9.4, incidents: 3 },
    { window: '15:00', avgMins: 8.1, incidents: 4 },
    { window: '16:00', avgMins: 7.5, incidents: 5 },
    { window: '17:00', avgMins: 6.9, incidents: 6 },
    { window: '18:00', avgMins: avgResponseMins, incidents: activeIncidents.length },
  ];

  return res.json({
    summary: {
      totalIncidents: incidents.length,
      activeIncidents: activeIncidents.length,
      criticalActive,
      resolvedCount: incidents.length - activeIncidents.length,
      availableTeams,
      totalTeams: teams.length,
      availableResources,
      totalResources: resources.length,
      avgResponseMins,
    },
    charts: {
      byType,
      bySeverity,
      responseTrend,
    },
  });
}

export async function getNotifications(req, res) {
  return res.json({ notifications: getRecentNotifications(30) });
}

export async function requestUploadPresign(req, res) {
  const { filename, contentType } = req.body || {};
  const result = await createPresignedUpload({ filename, contentType });
  return res.json(result);
}

export async function handleMockUploadPut(req, res) {
  const key = decodeURIComponent(req.params.key);
  const contentType = req.headers['content-type'] || 'image/jpeg';
  saveMockUpload(key, req.body, contentType);
  return res.json({ ok: true, key });
}

export async function handleMockUploadGet(req, res) {
  const key = decodeURIComponent(req.params.key);
  const item = getMockUpload(key);
  if (!item) {
    return res.status(404).json({ error: 'Uploaded file not found' });
  }
  res.setHeader('Content-Type', item.contentType);
  return res.send(item.buffer);
}
