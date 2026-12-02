import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Filter,
  Loader2,
  Radio,
  RefreshCw,
  Search,
  Send,
  Truck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Layout from '../components/Layout';
import EmergencyMap from '../components/EmergencyMap';
import { apiRequest } from '../services/api';
import { INCIDENT_TYPE_META, SEVERITY_META, STATUS_BADGE } from '../utils/constants';

export default function ControlDashboardPage() {
  const [incidents, setIncidents] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [assigningTeamId, setAssigningTeamId] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [actionError, setActionError] = useState('');

  async function fetchDashboardData() {
    try {
      const params = new URLSearchParams();
      if (typeFilter !== 'all') params.set('type', typeFilter);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (severityFilter !== 'all') params.set('severity', severityFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const [incRes, anaRes, ntfRes] = await Promise.all([
        apiRequest(`/incidents?${params.toString()}`),
        apiRequest('/analytics'),
        apiRequest('/notifications'),
      ]);

      const list = incRes.incidents || [];
      setIncidents(list);
      setAnalytics(anaRes);
      setNotifications(ntfRes.notifications || []);

      setSelectedId((prev) => prev || (list[0]?.id ?? null));
    } catch (err) {
      console.error('Dashboard poll error:', err);
    }
  }

  async function fetchIncidentDetail(id) {
    if (!id) return;
    setLoadingDetail(true);
    try {
      const res = await apiRequest(`/incidents/${id}`);
      setDetail(res);
    } catch {
      setDetail(null);
    } finally {
      setLoadingDetail(false);
    }
  }

  useEffect(() => {
    fetchDashboardData();
    const timer = setInterval(fetchDashboardData, 5000);
    return () => clearInterval(timer);
  }, [typeFilter, statusFilter, severityFilter, searchQuery]);

  useEffect(() => {
    setActionMsg('');
    setActionError('');
    if (selectedId) {
      fetchIncidentDetail(selectedId);
    }
  }, [selectedId]);

  async function handleAssignTeam(teamId) {
    if (!selectedId) return;
    setAssigningTeamId(teamId);
    setActionError('');
    setActionMsg('');
    try {
      await apiRequest(`/incidents/${selectedId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ teamId }),
      });
      setActionMsg('Team dispatched and SNS notification sent.');
      await Promise.all([fetchDashboardData(), fetchIncidentDetail(selectedId)]);
    } catch (err) {
      setActionError(err.message || 'Assignment failed');
    } finally {
      setAssigningTeamId('');
    }
  }

  async function handleStatusUpdate(nextStatus) {
    if (!selectedId) return;
    setActionError('');
    setActionMsg('');
    try {
      await apiRequest(`/incidents/${selectedId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setActionMsg(`Incident status updated to ${nextStatus.replace('_', ' ')}.`);
      await Promise.all([fetchDashboardData(), fetchIncidentDetail(selectedId)]);
    } catch (err) {
      setActionError(err.message || 'Status update failed');
    }
  }

  const mapMarkers = incidents.map((inc) => ({
    id: inc.id,
    lat: inc.location.lat,
    lng: inc.location.lng,
    type: inc.type,
    severity: inc.severity,
    status: inc.status,
    title: `${inc.trackingId} · ${INCIDENT_TYPE_META[inc.type]?.short} (${inc.severity})`,
    subtitle: inc.location.address,
    color: inc.status === 'resolved' ? '#64748b' : SEVERITY_META[inc.severity]?.color,
  }));

  const summary = analytics?.summary || {};
  const activeInc = detail?.incident;

  return (
    <Layout dark>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Command Feed · 5s Auto-Sync
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
              Emergency Control Dashboard
            </h1>
          </div>
          <button
            type="button"
            onClick={() => {
              fetchDashboardData();
              if (selectedId) fetchIncidentDetail(selectedId);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 self-start"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Now
          </button>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Active Incidents</span>
              <AlertTriangle className="w-4 h-4 text-red-400" />
            </div>
            <p className="text-3xl font-extrabold text-white mt-2">{summary.activeIncidents ?? '—'}</p>
            <p className="text-xs text-red-400 mt-1">{summary.criticalActive ?? 0} critical priority</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Available Teams</span>
              <Users className="w-4 h-4 text-sky-400" />
            </div>
            <p className="text-3xl font-extrabold text-white mt-2">
              {summary.availableTeams ?? '—'}
              <span className="text-base text-slate-500 font-normal">/{summary.totalTeams ?? 10}</span>
            </p>
            <p className="text-xs text-slate-400 mt-1">Ready for immediate dispatch</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Fleet Units Ready</span>
              <Truck className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-3xl font-extrabold text-white mt-2">
              {summary.availableResources ?? '—'}
              <span className="text-base text-slate-500 font-normal">/{summary.totalResources ?? 11}</span>
            </p>
            <p className="text-xs text-slate-400 mt-1">Ambulances, tenders &amp; boats</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>Avg Response Time</span>
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-3xl font-extrabold text-white mt-2">{summary.avgResponseMins ?? '—'}m</p>
            <p className="text-xs text-emerald-400 mt-1">{summary.resolvedCount ?? 0} resolved today</p>
          </div>
        </div>

        {/* Main Split: Map + Incident Queue + Detail Panel */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left: Live Map + Queue */}
          <div className="lg:col-span-7 space-y-4">
            <EmergencyMap
              dark
              height="380px"
              markers={mapMarkers}
              selectedMarkerId={selectedId}
              onMarkerClick={(m) => {
                if (m?.id) setSelectedId(m.id);
              }}
              route={
                activeInc && detail?.assignedTeam
                  ? {
                      from: detail.assignedResource?.location || detail.assignedTeam.location,
                      to: activeInc.location,
                      label: `${detail.assignedTeam.callsign} → ${activeInc.trackingId}`,
                    }
                  : null
              }
            />

            {/* Filters */}
            <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mr-1">
                <Filter className="w-3.5 h-3.5" /> Filters:
              </div>
              <div className="relative flex-1 min-w-[160px]">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ID, address..."
                  aria-label="Search incidents"
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-1 focus:ring-red-500"
                />
              </div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                aria-label="Filter by incident type"
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200"
              >
                <option value="all">All Types</option>
                <option value="accident">Accident</option>
                <option value="fire">Fire</option>
                <option value="flood">Flood</option>
                <option value="medical">Medical</option>
              </select>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                aria-label="Filter by severity"
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200"
              >
                <option value="all">All Severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200"
              >
                <option value="all">All Statuses</option>
                <option value="reported">Reported</option>
                <option value="assigned">Assigned</option>
                <option value="en_route">En Route</option>
                <option value="arrived">Arrived</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>

            {/* Incident Queue List */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-bold text-white">
                  Prioritized Incident Queue ({incidents.length})
                </h2>
                <span className="text-[11px] text-slate-400">Sorted by Priority Score</span>
              </div>
              <div className="divide-y divide-slate-800 max-h-[380px] overflow-y-auto">
                {incidents.length === 0 ? (
                  <p className="p-6 text-center text-sm text-slate-500">No incidents match the active filters.</p>
                ) : (
                  incidents.map((inc) => {
                    const isSelected = inc.id === selectedId;
                    return (
                      <button
                        key={inc.id}
                        type="button"
                        onClick={() => setSelectedId(inc.id)}
                        className={`w-full text-left p-4 transition-colors flex items-start justify-between gap-3 ${
                          isSelected ? 'bg-slate-800/90' : 'hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-amber-400">{inc.trackingId}</span>
                            <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${SEVERITY_META[inc.severity]?.badgeDark}`}>
                              {inc.severity}
                            </span>
                            <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${STATUS_BADGE[inc.status]}`}>
                              {inc.status.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-white truncate">{inc.description}</p>
                          <p className="text-xs text-slate-400 truncate">{inc.location?.address}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono text-xs font-bold text-slate-300 block">
                            P{inc.priorityScore}
                          </span>
                          <span className="text-[10px] text-slate-500 uppercase">
                            {INCIDENT_TYPE_META[inc.type]?.short}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Right: Incident Detail & Nearest Team Dispatch */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between max-h-[860px] overflow-y-auto">
            {loadingDetail && !activeInc ? (
              <div className="p-10 text-center text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin" /> Loading incident details...
              </div>
            ) : !activeInc ? (
              <div className="p-10 text-center text-slate-500">
                Select an incident from the map or queue to inspect details and dispatch teams.
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-800">
                  <div>
                    <span className="font-mono text-xs font-bold text-amber-400">{activeInc.trackingId}</span>
                    <h2 className="text-lg font-extrabold text-white mt-0.5">
                      {INCIDENT_TYPE_META[activeInc.type]?.label}
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">{activeInc.location?.address}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-lg border text-xs font-bold uppercase ${STATUS_BADGE[activeInc.status]}`}>
                    {activeInc.status.replace('_', ' ')}
                  </span>
                </div>

                {actionMsg && (
                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" /> {actionMsg}
                  </div>
                )}
                {actionError && (
                  <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-medium">
                    {actionError}
                  </div>
                )}

                <div className="space-y-2 text-sm">
                  <p className="text-slate-200">{activeInc.description}</p>
                  <div className="text-xs text-slate-400 flex flex-wrap gap-x-4 gap-y-1">
                    <span>Reporter: <strong className="text-slate-200">{activeInc.reporter?.name}</strong></span>
                    <span>Phone: <strong className="text-slate-200">{activeInc.reporter?.phone}</strong></span>
                    <span>Priority Score: <strong className="text-amber-400">{activeInc.priorityScore}/100</strong></span>
                  </div>
                  {activeInc.photoUrl && (
                    <img
                      src={activeInc.photoUrl}
                      alt="Reported evidence"
                      className="w-full max-h-40 object-cover rounded-xl border border-slate-700 mt-2"
                    />
                  )}
                </div>

                {/* Nearest Available Teams Ranked */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-sky-400" />
                    Nearest Matching Rescue Teams (Haversine Ranked)
                  </h3>
                  <div className="space-y-2">
                    {(detail?.nearestTeams || []).map((team) => {
                      const isAssignedHere = activeInc.assignedTeamId === team.id;
                      return (
                        <div
                          key={team.id}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                            isAssignedHere
                              ? 'bg-sky-500/10 border-sky-500/40'
                              : 'bg-slate-950/70 border-slate-800'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-white">{team.name}</span>
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                                {team.callsign}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                              {team.distanceKm} km away · ~{team.estimatedEtaMins} min ETA ·{' '}
                              <span className={team.isAvailable ? 'text-emerald-400' : 'text-amber-400'}>
                                {team.status.replace('_', ' ')}
                              </span>
                            </p>
                          </div>

                          {isAssignedHere ? (
                            <span className="text-xs font-bold text-sky-400 shrink-0">Assigned</span>
                          ) : (
                            <button
                              type="button"
                              disabled={!team.isAvailable || activeInc.status === 'resolved' || assigningTeamId === team.id}
                              onClick={() => handleAssignTeam(team.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-xs font-bold shrink-0"
                            >
                              <Send className="w-3 h-3" />
                              {assigningTeamId === team.id ? 'Assigning...' : 'Assign Team'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Status Transitions */}
                {activeInc.status !== 'resolved' && (
                  <div className="pt-3 border-t border-slate-800">
                    <span className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Dispatcher Status Override
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {activeInc.status === 'assigned' && (
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate('en_route')}
                          className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"
                        >
                          Mark En Route
                        </button>
                      )}
                      {activeInc.status === 'en_route' && (
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate('arrived')}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                        >
                          Mark Arrived
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate('resolved')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        Mark Resolved
                      </button>
                    </div>
                  </div>
                )}

                {/* Timeline */}
                <div className="pt-3 border-t border-slate-800">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                    Audit Timeline
                  </h3>
                  <div className="space-y-2.5">
                    {(activeInc.timeline || []).map((t, i) => (
                      <div key={i} className="text-xs flex items-start gap-2">
                        <span className="font-mono text-slate-500 shrink-0">
                          {new Date(t.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <div>
                          <span className="font-bold uppercase text-slate-200">{t.status.replace('_', ' ')}: </span>
                          <span className="text-slate-400">{t.note}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Analytics Charts + SNS Notifications Feed */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Activity className="w-4 h-4 text-red-400" /> Incidents by Type
            </h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.charts?.byType || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }}
                  />
                  <Bar dataKey="count" fill="#ef4444" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-400" /> Response Time Trend (mins)
            </h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics?.charts?.responseTrend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="window" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }}
                  />
                  <Line type="monotone" dataKey="avgMins" stroke="#38bdf8" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-400" /> AWS SNS / Alert Log
            </h3>
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-500">No alerts dispatched yet in this session.</p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-amber-400">{n.event}</span>
                      <span className="text-[10px] text-slate-500">
                        {new Date(n.sentAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-slate-200 font-medium mt-0.5">{n.subject}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
