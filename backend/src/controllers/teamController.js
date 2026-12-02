import {
  listTeams,
  getTeamById,
  updateTeam,
  listIncidents,
  listResources,
} from '../services/dataStore.js';

export async function getTeams(req, res) {
  const [teams, resources] = await Promise.all([listTeams(), listResources()]);
  const resourceMap = new Map(resources.map((r) => [r.id, r]));
  const enriched = teams.map((t) => ({
    ...t,
    resource: resourceMap.get(t.resourceId) || null,
  }));
  return res.json({ teams: enriched });
}

export async function getMyAssignment(req, res) {
  const requestedTeamId = req.query.teamId || req.user?.teamId;
  const teams = await listTeams();
  const team = requestedTeamId
    ? teams.find((t) => t.id === requestedTeamId)
    : teams.find((t) => t.currentIncidentId) || teams[0];

  if (!team) {
    return res.status(404).json({ error: 'Team profile not found' });
  }

  const [incidents, resources] = await Promise.all([listIncidents(), listResources()]);
  const activeIncident = team.currentIncidentId
    ? incidents.find((i) => i.id === team.currentIncidentId) || null
    : incidents.find((i) => i.assignedTeamId === team.id && i.status !== 'resolved') || null;
  const resource = team.resourceId ? resources.find((r) => r.id === team.resourceId) || null : null;

  return res.json({
    team,
    resource,
    incident: activeIncident,
    allTeams: teams.map((t) => ({ id: t.id, name: t.name, callsign: t.callsign, role: t.role, status: t.status })),
  });
}

export async function updateTeamLocation(req, res) {
  const { lat, lng } = req.body;
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return res.status(400).json({ error: 'Valid numeric lat and lng are required' });
  }
  const team = await getTeamById(req.params.id);
  if (!team) {
    return res.status(404).json({ error: 'Team not found' });
  }
  const updated = await updateTeam(team.id, {
    location: { ...team.location, lat, lng },
  });
  return res.json({ team: updated });
}
