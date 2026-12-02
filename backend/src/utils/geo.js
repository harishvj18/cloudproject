const EARTH_RADIUS_KM = 6371;

export function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Compute great-circle Haversine distance in kilometers between two lat/lng points.
 */
export function haversineDistanceKm(pointA, pointB) {
  if (
    !pointA ||
    !pointB ||
    typeof pointA.lat !== 'number' ||
    typeof pointA.lng !== 'number' ||
    typeof pointB.lat !== 'number' ||
    typeof pointB.lng !== 'number'
  ) {
    return Infinity;
  }

  const dLat = toRadians(pointB.lat - pointA.lat);
  const dLng = toRadians(pointB.lng - pointA.lng);
  const lat1 = toRadians(pointA.lat);
  const lat2 = toRadians(pointB.lat);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((EARTH_RADIUS_KM * c).toFixed(2));
}

const SEVERITY_BASE_SCORE = {
  critical: 55,
  high: 40,
  medium: 25,
  low: 10,
};

const TYPE_WEIGHT = {
  fire: 15,
  medical: 15,
  accident: 12,
  flood: 10,
};

/**
 * Compute incident priority score (0-100) from severity, type, and elapsed wait time.
 * Resolved incidents return 0.
 */
export function calculatePriorityScore(incident, nowMs = Date.now()) {
  if (!incident || incident.status === 'resolved') return 0;
  const severityScore = SEVERITY_BASE_SCORE[incident.severity] ?? 20;
  const typeScore = TYPE_WEIGHT[incident.type] ?? 10;
  const createdMs = new Date(incident.createdAt || nowMs).getTime();
  const minutesWaiting = Math.max(0, (nowMs - createdMs) / 60_000);
  const waitScore = Math.min(30, Math.floor(minutesWaiting / 2));
  return Math.min(100, severityScore + typeScore + waitScore);
}

/**
 * Incident status state machine transitions.
 */
export const VALID_TRANSITIONS = {
  reported: ['assigned', 'resolved'],
  assigned: ['en_route', 'resolved'],
  en_route: ['arrived', 'resolved'],
  arrived: ['resolved'],
  resolved: [],
};

export function canTransitionStatus(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) return true;
  const allowed = VALID_TRANSITIONS[currentStatus] || [];
  return allowed.includes(nextStatus);
}

/**
 * Resource & team role matching by incident type.
 */
export const INCIDENT_RESOURCE_MAP = {
  medical: ['ambulance'],
  fire: ['fire_truck'],
  flood: ['rescue_boat'],
  accident: ['ambulance', 'police_unit'],
};

export const INCIDENT_TEAM_ROLE_MAP = {
  medical: ['medical'],
  fire: ['fire'],
  flood: ['flood'],
  accident: ['medical', 'police'],
};

/**
 * Rank teams for an incident by matching capability, availability, and Haversine distance.
 */
export function rankNearestTeams(incident, teams, resources = []) {
  const allowedRoles = INCIDENT_TEAM_ROLE_MAP[incident.type] || [];
  const resourceMap = new Map(resources.map((r) => [r.id, r]));

  return teams
    .filter((team) => allowedRoles.includes(team.role))
    .map((team) => {
      const resource = resourceMap.get(team.resourceId) || null;
      const origin = resource?.location || team.location;
      const distanceKm = haversineDistanceKm(incident.location, origin);
      const isAvailable =
        team.status === 'available' && (!resource || resource.status === 'available');
      const estimatedEtaMins = Math.max(3, Math.round((distanceKm / 28) * 60));

      return {
        ...team,
        resource,
        distanceKm,
        estimatedEtaMins,
        isAvailable,
      };
    })
    .sort((a, b) => {
      if (a.isAvailable !== b.isAvailable) return a.isAvailable ? -1 : 1;
      return a.distanceKm - b.distanceKm;
    });
}
