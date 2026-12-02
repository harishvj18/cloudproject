import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Ambulance,
  Camera,
  Car,
  CheckCircle2,
  Copy,
  Flame,
  Loader2,
  LocateFixed,
  Phone,
  Search,
  Waves,
} from 'lucide-react';
import Layout from '../components/Layout';
import EmergencyMap from '../components/EmergencyMap';
import { apiRequest, uploadEvidenceFile } from '../services/api';
import {
  BENGALURU_CENTER,
  BENGALURU_PRESETS,
  INCIDENT_TYPE_META,
  SEVERITY_META,
} from '../utils/constants';

const TYPE_ICONS = {
  accident: Car,
  fire: Flame,
  flood: Waves,
  medical: Ambulance,
};

export default function ReportEmergencyPage() {
  const [type, setType] = useState('accident');
  const [severity, setSeverity] = useState('high');
  const [location, setLocation] = useState(BENGALURU_CENTER);
  const [address, setAddress] = useState('MG Road, Shanthala Nagar, Bengaluru');
  const [landmark, setLandmark] = useState('');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');

  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [copied, setCopied] = useState(false);

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser. Click on the map to set your location.');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        };
        setLocation(coords);
        setAddress(`GPS Lock (${coords.lat}, ${coords.lng}), Bengaluru Region`);
        setLocating(false);
      },
      () => {
        setError('Unable to read device GPS. You can select a Bengaluru junction below or drag the map pin.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      let photoUrl = '';
      if (photoFile) {
        photoUrl = await uploadEvidenceFile(photoFile);
      }

      const payload = {
        type,
        severity,
        description,
        location: {
          lat: Number(location.lat),
          lng: Number(location.lng),
          address: address || 'Bengaluru Location',
          landmark,
        },
        reporter: {
          name: reporterName,
          phone: reporterPhone,
        },
        photoUrl,
      };

      const data = await apiRequest('/incidents', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setConfirmation(data);
    } catch (err) {
      setError(err.message || 'Failed to submit emergency report.');
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmation) {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto px-4 py-12">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-full bg-emerald-100 text-emerald-700 shrink-0">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  Emergency Report Dispatched
                </h1>
                <p className="text-slate-600 mt-1">
                  Your report is live on the Emergency Control Dashboard and responders have been alerted.
                </p>
              </div>
            </div>

            <div className="p-5 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs uppercase tracking-wider text-slate-400 block">
                  Your Tracking ID
                </span>
                <span className="font-mono text-2xl sm:text-3xl font-extrabold text-amber-400">
                  {confirmation.trackingId}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(confirmation.trackingId);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold"
                >
                  <Copy className="w-4 h-4" />
                  {copied ? 'Copied!' : 'Copy ID'}
                </button>
                <Link
                  to={`/track?id=${encodeURIComponent(confirmation.trackingId)}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-sm font-bold text-white"
                >
                  <Search className="w-4 h-4" />
                  Track Live Status
                </Link>
              </div>
            </div>

            {confirmation.nearestServices?.length > 0 && (
              <div>
                <h2 className="text-base font-bold text-slate-900 mb-3">
                  Closest Emergency Services to Incident Spot
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {confirmation.nearestServices.map((srv) => (
                    <div key={srv.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-sm text-slate-900">{srv.name}</p>
                        <span className="text-xs font-mono font-bold text-sky-700 bg-sky-100 px-2 py-0.5 rounded">
                          {srv.distanceKm} km
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{srv.address}</p>
                      <a
                        href={`tel:${srv.phone}`}
                        className="inline-flex items-center gap-1.5 mt-2 text-xs font-bold text-red-600 hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {srv.phone}
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-between items-center border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setConfirmation(null);
                  setDescription('');
                  setPhotoFile(null);
                  setPhotoPreview('');
                }}
                className="text-sm font-semibold text-slate-600 hover:text-slate-900 underline"
              >
                Submit another report
              </button>
              <Link to="/" className="text-sm font-semibold text-slate-900 hover:underline">
                Return to Home
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="mb-8">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-bold uppercase tracking-wide">
            <AlertCircle className="w-3.5 h-3.5" /> Live Citizen Distress Intake
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900 mt-2">Report an Emergency</h1>
          <p className="text-slate-600 mt-1">
            Provide incident type, exact pin location, and details. Command dispatch receives your alert immediately.
          </p>
        </div>

        {error && (
          <div role="alert" className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Step 1: Incident Type */}
          <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-4">1. Select Emergency Type</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {Object.entries(INCIDENT_TYPE_META).map(([key, meta]) => {
                const Icon = TYPE_ICONS[key];
                const active = type === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setType(key)}
                    aria-pressed={active}
                    className={`text-left p-4 rounded-xl border-2 transition-all min-h-[104px] focus:outline-none focus:ring-2 focus:ring-red-500 ${
                      active
                        ? 'border-red-600 bg-red-50/70 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <Icon className="w-6 h-6" style={{ color: meta.color }} />
                      {active && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-600 text-white">
                          Selected
                        </span>
                      )}
                    </div>
                    <p className="font-bold text-slate-900">{meta.label}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{meta.description}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Location & Map Pin */}
          <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">2. Incident Location &amp; GPS Pin</h2>
                <p className="text-xs text-slate-600">
                  Auto-detect your GPS or click/drag the red pin on the Bengaluru map.
                </p>
              </div>
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={locating}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold min-h-[44px]"
              >
                {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4 text-sky-400" />}
                {locating ? 'Detecting GPS...' : 'Use My Location'}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {BENGALURU_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setLocation({ lat: preset.lat, lng: preset.lng });
                    setAddress(preset.address);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <EmergencyMap
              height="320px"
              pinLocation={location}
              draggablePin
              onPinChange={(coords) => {
                setLocation(coords);
                setAddress(`Pinned Spot (${coords.lat}° N, ${coords.lng}° E), Bengaluru`);
              }}
            />

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="address" className="block text-sm font-semibold text-slate-800 mb-1">
                  Street Address / Area
                </label>
                <input
                  id="address"
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
              <div>
                <label htmlFor="landmark" className="block text-sm font-semibold text-slate-800 mb-1">
                  Nearby Landmark (Optional)
                </label>
                <input
                  id="landmark"
                  type="text"
                  placeholder="e.g., Near Metro Gate B or Flyover Ramp"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
            </div>
          </section>

          {/* Step 3: Severity, Description, Photo, Contact */}
          <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
            <h2 className="text-lg font-bold text-slate-900">3. Severity &amp; Incident Details</h2>

            <div>
              <span className="block text-sm font-semibold text-slate-800 mb-2">Severity Level</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {Object.entries(SEVERITY_META).map(([key, meta]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSeverity(key)}
                    aria-pressed={severity === key}
                    className={`py-3 px-4 rounded-xl border-2 text-sm font-bold transition-all min-h-[46px] ${
                      severity === key
                        ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                        : 'border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-full mr-2"
                      style={{ backgroundColor: meta.color }}
                    />
                    {meta.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-semibold text-slate-800 mb-1">
                What happened? (Minimum 10 characters)
              </label>
              <textarea
                id="description"
                rows={3}
                required
                minLength={10}
                placeholder="Describe injuries, trapped persons, hazards, fire spread, or access obstacles..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reporterName" className="block text-sm font-semibold text-slate-800 mb-1">
                  Your Name
                </label>
                <input
                  id="reporterName"
                  type="text"
                  required
                  placeholder="Full name"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
              <div>
                <label htmlFor="reporterPhone" className="block text-sm font-semibold text-slate-800 mb-1">
                  Phone Number (for SMS updates)
                </label>
                <input
                  id="reporterPhone"
                  type="tel"
                  required
                  placeholder="+91-98XXX-XXXXX"
                  value={reporterPhone}
                  onChange={(e) => setReporterPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Photo Evidence (Optional — stored via S3 Presigned Upload)
              </label>
              <div className="flex flex-wrap items-center gap-4">
                <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-sm font-semibold text-slate-700 min-h-[44px]">
                  <Camera className="w-4 h-4" />
                  <span>{photoFile ? photoFile.name : 'Upload Photo'}</span>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="sr-only" />
                </label>
                {photoPreview && (
                  <img
                    src={photoPreview}
                    alt="Uploaded evidence preview"
                    className="h-16 w-24 object-cover rounded-lg border border-slate-300"
                  />
                )}
              </div>
            </div>
          </section>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 px-6 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-lg font-extrabold shadow-lg shadow-red-600/20 flex items-center justify-center gap-2 min-h-[58px] transition-colors"
          >
            {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <AlertCircle className="w-5 h-5" />}
            {submitting ? 'Transmitting to Emergency Command...' : 'Submit Emergency Report'}
          </button>
        </form>
      </div>
    </Layout>
  );
}
