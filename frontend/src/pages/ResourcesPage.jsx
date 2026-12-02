import { useEffect, useState } from 'react';
import { Plus, Trash2, Truck, Wrench, CheckCircle2 } from 'lucide-react';
import Layout from '../components/Layout';
import { apiRequest } from '../services/api';

const RESOURCE_LABELS = {
  ambulance: 'Ambulance',
  fire_truck: 'Fire Truck',
  rescue_boat: 'Rescue Boat',
  police_unit: 'Police Unit',
};

const STATUS_STYLE = {
  available: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  busy: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  maintenance: 'bg-slate-600/30 text-slate-300 border-slate-500/40',
};

export default function ResourcesPage() {
  const [resources, setResources] = useState([]);
  const [typeFilter, setTypeFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    type: 'ambulance',
    plateNumber: '',
    status: 'available',
    stationName: 'MG Road Hub',
    lat: 12.9756,
    lng: 77.6066,
    capacity: 2,
    equipment: 'Standard emergency kit',
  });
  const [message, setMessage] = useState('');

  async function loadResources() {
    const query = typeFilter !== 'all' ? `?type=${typeFilter}` : '';
    const res = await apiRequest(`/resources${query}`);
    setResources(res.resources || []);
  }

  useEffect(() => {
    loadResources();
  }, [typeFilter]);

  async function handleCreate(e) {
    e.preventDefault();
    await apiRequest('/resources', {
      method: 'POST',
      body: JSON.stringify({
        name: form.name,
        type: form.type,
        plateNumber: form.plateNumber,
        status: form.status,
        location: {
          lat: Number(form.lat),
          lng: Number(form.lng),
          stationName: form.stationName,
        },
        capacity: Number(form.capacity),
        equipment: form.equipment,
      }),
    });
    setForm({ ...form, name: '', plateNumber: '' });
    setShowAdd(false);
    setMessage('New emergency unit added to fleet.');
    loadResources();
  }

  async function handleStatusChange(id, status) {
    await apiRequest(`/resources/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setMessage(`Resource ${id} status set to ${status}.`);
    loadResources();
  }

  async function handleDelete(id) {
    await apiRequest(`/resources/${id}`, { method: 'DELETE' });
    setMessage(`Resource ${id} removed.`);
    loadResources();
  }

  return (
    <Layout dark>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white">Emergency Fleet &amp; Resources</h1>
            <p className="text-slate-400 text-sm mt-1">
              Manage ambulances, fire tenders, flood rescue boats, and police units across Bengaluru.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAdd((s) => !s)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold self-start"
          >
            <Plus className="w-4 h-4" />
            Add Resource Unit
          </button>
        </div>

        {message && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> {message}
          </div>
        )}

        {showAdd && (
          <form onSubmit={handleCreate} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 grid sm:grid-cols-3 gap-4">
            <input
              type="text"
              required
              placeholder="Unit Name (e.g. ALS Ambulance 09)"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            />
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            >
              <option value="ambulance">Ambulance</option>
              <option value="fire_truck">Fire Truck</option>
              <option value="rescue_boat">Rescue Boat</option>
              <option value="police_unit">Police Unit</option>
            </select>
            <input
              type="text"
              required
              placeholder="Plate / Registration (e.g. KA-01-G-1099)"
              value={form.plateNumber}
              onChange={(e) => setForm({ ...form, plateNumber: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            />
            <input
              type="text"
              required
              placeholder="Station Name"
              value={form.stationName}
              onChange={(e) => setForm({ ...form, stationName: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            />
            <input
              type="text"
              placeholder="Equipment"
              value={form.equipment}
              onChange={(e) => setForm({ ...form, equipment: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
            >
              Save Fleet Unit
            </button>
          </form>
        )}

        <div className="flex flex-wrap gap-2">
          {['all', 'ambulance', 'fire_truck', 'rescue_boat', 'police_unit'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
                typeFilter === t
                  ? 'bg-red-600 text-white border-red-600'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
              }`}
            >
              {t === 'all' ? 'All Units' : RESOURCE_LABELS[t]}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {resources.map((r) => (
            <div key={r.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-xl bg-slate-800 text-sky-400">
                    {r.status === 'maintenance' ? <Wrench className="w-5 h-5" /> : <Truck className="w-5 h-5" />}
                  </div>
                  <div>
                    <h2 className="font-bold text-white text-sm">{r.name}</h2>
                    <p className="font-mono text-xs text-slate-400">{r.plateNumber} · {RESOURCE_LABELS[r.type]}</p>
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${STATUS_STYLE[r.status]}`}>
                  {r.status}
                </span>
              </div>

              <div className="text-xs text-slate-400 space-y-1">
                <p>Station: <strong className="text-slate-200">{r.location?.stationName}</strong></p>
                <p>Equipment: {r.equipment}</p>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                <select
                  value={r.status}
                  onChange={(e) => handleStatusChange(r.id, e.target.value)}
                  aria-label={`Change status for ${r.name}`}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200"
                >
                  <option value="available">Available</option>
                  <option value="busy">Busy</option>
                  <option value="maintenance">Maintenance</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleDelete(r.id)}
                  title="Remove resource"
                  aria-label={`Delete ${r.name}`}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}
