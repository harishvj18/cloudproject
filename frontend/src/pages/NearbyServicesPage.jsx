import { useEffect, useState } from 'react';
import { Flame, Hospital, LocateFixed, Navigation, Phone, Shield, Loader2 } from 'lucide-react';
import Layout from '../components/Layout';
import EmergencyMap from '../components/EmergencyMap';
import { apiRequest } from '../services/api';
import { BENGALURU_CENTER } from '../utils/constants';

const CATEGORIES = [
  { id: 'all', label: 'All Services', color: '#38bdf8' },
  { id: 'hospital', label: 'Hospitals', color: '#10b981' },
  { id: 'fire_station', label: 'Fire Stations', color: '#ef4444' },
  { id: 'police_station', label: 'Police Stations', color: '#3b82f6' },
];

export default function NearbyServicesPage() {
  const [origin, setOrigin] = useState(BENGALURU_CENTER);
  const [category, setCategory] = useState('all');
  const [services, setServices] = useState([]);
  const [selectedService, setSelectedService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);

  async function fetchServices(coords, cat) {
    setLoading(true);
    try {
      const data = await apiRequest(
        `/services/nearby?lat=${coords.lat}&lng=${coords.lng}&category=${cat}`
      );
      setServices(data.services || []);
    } catch {
      setServices([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchServices(origin, category);
  }, [origin.lat, origin.lng, category]);

  function handleLocate() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOrigin({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 6000 }
    );
  }

  const markers = services.map((s) => ({
    id: s.id,
    lat: s.location.lat,
    lng: s.location.lng,
    title: `${s.name} (${s.distanceKm} km)`,
    subtitle: `${s.address} · ${s.phone}`,
    color:
      s.category === 'hospital'
        ? '#10b981'
        : s.category === 'fire_station'
        ? '#ef4444'
        : '#3b82f6',
  }));

  const route = selectedService
    ? {
        from: origin,
        to: selectedService.location,
        label: `Route to ${selectedService.name} · ${selectedService.distanceKm} km (~${selectedService.etaMins} min)`,
      }
    : null;

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900">Nearby Emergency Services</h1>
            <p className="text-slate-600 text-sm mt-1">
              Closest trauma hospitals, fire stations, and police posts ranked by live Haversine distance.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLocate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold self-start min-h-[44px]"
          >
            {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4 text-sky-400" />}
            Use My GPS Location
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors min-h-[42px] ${
                category === cat.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <EmergencyMap
              height="480px"
              pinLocation={origin}
              draggablePin
              onPinChange={(coords) => setOrigin(coords)}
              markers={markers}
              selectedMarkerId={selectedService?.id}
              onMarkerClick={(m) => {
                const match = services.find((s) => s.id === m?.id);
                setSelectedService(match || null);
              }}
              route={route}
            />
            <p className="text-xs text-slate-500 mt-2">
              Tip: Click anywhere on the map to shift your reference point and recalculate distances.
            </p>
          </div>

          <div className="lg:col-span-5 space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {loading ? (
              <div className="p-8 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
                Calculating nearest facilities...
              </div>
            ) : services.length === 0 ? (
              <div className="p-8 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
                No emergency services matched this filter.
              </div>
            ) : (
              services.map((srv) => {
                const Icon =
                  srv.category === 'hospital'
                    ? Hospital
                    : srv.category === 'fire_station'
                    ? Flame
                    : Shield;
                const isSelected = selectedService?.id === srv.id;
                return (
                  <div
                    key={srv.id}
                    className={`p-4 rounded-2xl border bg-white transition-all ${
                      isSelected ? 'border-red-600 ring-2 ring-red-500/20' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="p-2.5 rounded-xl bg-slate-100 text-slate-800 shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 text-sm">{srv.name}</h3>
                          <p className="text-xs text-slate-600 mt-0.5">{srv.address}</p>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold px-2 py-1 rounded-lg bg-sky-50 text-sky-800 border border-sky-200 shrink-0">
                        {srv.distanceKm} km
                      </span>
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <a
                        href={`tel:${srv.phone}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {srv.phone}
                      </a>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedService(srv)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          Show Route (~{srv.etaMins} min)
                        </button>
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${srv.location.lat},${srv.location.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-sky-700 hover:underline px-2 py-1"
                        >
                          Google Maps ↗
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
