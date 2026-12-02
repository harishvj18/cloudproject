import { useEffect, useRef, useState } from 'react';
import { GoogleMap, MarkerF, DirectionsRenderer, InfoWindowF, useJsApiLoader } from '@react-google-maps/api';
import { MapPin, Navigation, Layers } from 'lucide-react';
import { BENGALURU_CENTER, INCIDENT_TYPE_META, SEVERITY_META } from '../utils/constants';

const GOOGLE_MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const LIBRARIES = ['places'];

// Map projection bounds for Bengaluru metro area
const BOUNDS = {
  minLat: 12.82,
  maxLat: 13.08,
  minLng: 77.48,
  maxLng: 77.78,
};

function projectToPercent(lat, lng) {
  const x = ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * 100;
  const y = (1 - (lat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 100;
  return {
    x: Math.min(96, Math.max(4, x)),
    y: Math.min(94, Math.max(6, y)),
  };
}

function unprojectFromPercent(xPct, yPct) {
  const lng = BOUNDS.minLng + (xPct / 100) * (BOUNDS.maxLng - BOUNDS.minLng);
  const lat = BOUNDS.minLat + (1 - yPct / 100) * (BOUNDS.maxLat - BOUNDS.minLat);
  return {
    lat: Number(lat.toFixed(4)),
    lng: Number(lng.toFixed(4)),
  };
}

const BENGALURU_LANDMARKS = [
  { name: 'Hebbal', lat: 13.0358, lng: 77.5970 },
  { name: 'Yelahanka', lat: 13.0650, lng: 77.5960 },
  { name: 'Malleswaram', lat: 13.0031, lng: 77.5643 },
  { name: 'MG Road', lat: 12.9756, lng: 77.6066 },
  { name: 'Indiranagar', lat: 12.9719, lng: 77.6412 },
  { name: 'Whitefield', lat: 12.9765, lng: 77.7289 },
  { name: 'Koramangala', lat: 12.9345, lng: 77.6264 },
  { name: 'Jayanagar', lat: 12.9279, lng: 77.5838 },
  { name: 'Silk Board', lat: 12.9172, lng: 77.6228 },
  { name: 'Bellandur', lat: 12.9350, lng: 77.6850 },
  { name: 'Electronic City', lat: 12.8452, lng: 77.6602 },
];

function MockBengaluruMap({
  dark = false,
  height = '380px',
  pinLocation = null,
  draggablePin = false,
  onPinChange = null,
  markers = [],
  selectedMarkerId = null,
  onMarkerClick = null,
  route = null,
}) {
  const containerRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handlePointerToCoords = (clientX, clientY) => {
    if (!containerRef.current || !onPinChange) return;
    const rect = containerRef.current.getBoundingClientRect();
    const xPct = Math.min(96, Math.max(4, ((clientX - rect.left) / rect.width) * 100));
    const yPct = Math.min(94, Math.max(6, ((clientY - rect.top) / rect.height) * 100));
    onPinChange(unprojectFromPercent(xPct, yPct));
  };

  const pinPos = pinLocation ? projectToPercent(pinLocation.lat, pinLocation.lng) : null;
  const routeFrom = route?.from ? projectToPercent(route.from.lat, route.from.lng) : null;
  const routeTo = route?.to ? projectToPercent(route.to.lat, route.to.lng) : null;

  return (
    <div
      ref={containerRef}
      style={{ height }}
      onClick={(e) => {
        if (draggablePin && onPinChange) {
          handlePointerToCoords(e.clientX, e.clientY);
        }
      }}
      onMouseMove={(e) => {
        if (dragging && draggablePin) {
          handlePointerToCoords(e.clientX, e.clientY);
        }
      }}
      onMouseUp={() => setDragging(false)}
      onMouseLeave={() => setDragging(false)}
      className={`relative w-full overflow-hidden rounded-xl border select-none ${
        dark
          ? 'bg-slate-950 border-slate-800 text-slate-200'
          : 'bg-slate-900 border-slate-300 text-slate-100'
      } ${draggablePin ? 'cursor-crosshair' : ''}`}
      role="region"
      aria-label="Interactive Bengaluru Emergency Map (Simulated Tactical View)"
    >
      {/* Subtle tactical grid + arterial highways */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <pattern id="gridPattern" width="10" height="10" patternUnits="userSpaceOnUse">
            <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="0.25" />
          </pattern>
        </defs>
        <rect width="100" height="100" fill="url(#gridPattern)" />

        {/* Simulated Bengaluru Ring Roads & Highways */}
        <ellipse
          cx="44"
          cy="45"
          rx="32"
          ry="26"
          fill="none"
          stroke="rgba(56,189,248,0.18)"
          strokeWidth="0.6"
          strokeDasharray="1.5 1"
        />
        <line x1="38" y1="5" x2="48" y2="95" stroke="rgba(148,163,184,0.22)" strokeWidth="0.5" />
        <line x1="12" y1="42" x2="92" y2="41" stroke="rgba(148,163,184,0.22)" strokeWidth="0.5" />
        <line x1="42" y1="42" x2="72" y2="85" stroke="rgba(148,163,184,0.18)" strokeWidth="0.45" />

        {/* Route polyline if active */}
        {routeFrom && routeTo && (
          <>
            <line
              x1={routeFrom.x}
              y1={routeFrom.y}
              x2={routeTo.x}
              y2={routeTo.y}
              stroke="#38bdf8"
              strokeWidth="0.9"
              strokeDasharray="2 1.2"
            />
            <circle cx={routeFrom.x} cy={routeFrom.y} r="1.4" fill="#38bdf8" />
          </>
        )}
      </svg>

      {/* Top HUD Bar */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none z-10">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/90 border border-slate-700 text-[11px] font-medium text-slate-200 shadow">
          <Layers className="w-3.5 h-3.5 text-sky-400" />
          <span>Bengaluru Sector Map · Mock Mode</span>
        </div>
        {draggablePin && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-600/90 text-white text-[11px] font-medium shadow">
            <MapPin className="w-3 h-3" />
            <span>Click or drag pin to set incident spot</span>
          </div>
        )}
        {route?.label && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-600/90 text-white text-[11px] font-medium shadow">
            <Navigation className="w-3 h-3" />
            <span>{route.label}</span>
          </div>
        )}
      </div>

      {/* Bengaluru neighborhood labels */}
      {BENGALURU_LANDMARKS.map((lm) => {
        const pos = projectToPercent(lm.lat, lm.lng);
        return (
          <div
            key={lm.name}
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none text-[10px] font-medium text-slate-400/75 tracking-wide uppercase"
          >
            {lm.name}
          </div>
        );
      })}

      {/* Markers (Incidents, Services, Teams) */}
      {markers.map((m) => {
        const pos = projectToPercent(m.lat, m.lng);
        const isSelected = m.id === selectedMarkerId;
        const isCritical = m.severity === 'critical' && m.status !== 'resolved';
        const color = m.color || SEVERITY_META[m.severity]?.color || INCIDENT_TYPE_META[m.type]?.color || '#38bdf8';

        return (
          <button
            key={m.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onMarkerClick?.(m);
            }}
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            title={m.title}
            className="absolute -translate-x-1/2 -translate-y-1/2 group focus:outline-none z-20"
            aria-label={m.title}
          >
            {isCritical && (
              <span
                className="critical-pulse-ring absolute -inset-2.5 rounded-full"
                style={{ backgroundColor: color }}
              />
            )}
            <span
              className={`relative flex items-center justify-center rounded-full border-2 border-white shadow-lg transition-transform ${
                isSelected ? 'w-6 h-6 scale-125 ring-4 ring-white/30' : 'w-4 h-4 group-hover:scale-125'
              }`}
              style={{ backgroundColor: color }}
            />
            <span className="hidden group-hover:block absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 whitespace-nowrap px-2 py-1 rounded bg-slate-900/95 border border-slate-700 text-[11px] font-medium text-white shadow-lg z-30">
              {m.title}
            </span>
          </button>
        );
      })}

      {/* Draggable / User Pin */}
      {pinPos && (
        <div
          style={{ left: `${pinPos.x}%`, top: `${pinPos.y}%` }}
          onMouseDown={(e) => {
            if (draggablePin) {
              e.stopPropagation();
              setDragging(true);
            }
          }}
          className={`absolute -translate-x-1/2 -translate-y-full z-30 ${
            draggablePin ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'
          }`}
        >
          <div className="flex flex-col items-center">
            <div className="p-1.5 rounded-full bg-red-600 text-white border-2 border-white shadow-xl">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="w-2 h-2 rounded-full bg-red-600/60 mt-0.5" />
          </div>
        </div>
      )}

      {/* Bottom coordinates readout */}
      {pinLocation && (
        <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded bg-slate-900/90 border border-slate-700 text-[11px] font-mono text-slate-300 pointer-events-none">
          {pinLocation.lat.toFixed(4)}° N, {pinLocation.lng.toFixed(4)}° E
        </div>
      )}
    </div>
  );
}

function LiveGoogleMap({
  height = '380px',
  center = BENGALURU_CENTER,
  pinLocation = null,
  draggablePin = false,
  onPinChange = null,
  markers = [],
  selectedMarkerId = null,
  onMarkerClick = null,
  route = null,
}) {
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: GOOGLE_MAPS_KEY,
    libraries: LIBRARIES,
  });

  const [directions, setDirections] = useState(null);
  const selectedMarker = markers.find((m) => m.id === selectedMarkerId) || null;

  useEffect(() => {
    if (!isLoaded || !route?.from || !route?.to || !window.google) {
      setDirections(null);
      return;
    }
    const service = new window.google.maps.DirectionsService();
    service.route(
      {
        origin: route.from,
        destination: route.to,
        travelMode: window.google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === 'OK') setDirections(result);
      }
    );
  }, [isLoaded, route?.from?.lat, route?.from?.lng, route?.to?.lat, route?.to?.lng]);

  if (loadError) {
    return (
      <MockBengaluruMap
        height={height}
        pinLocation={pinLocation}
        draggablePin={draggablePin}
        onPinChange={onPinChange}
        markers={markers}
        selectedMarkerId={selectedMarkerId}
        onMarkerClick={onMarkerClick}
        route={route}
      />
    );
  }

  if (!isLoaded) {
    return (
      <div style={{ height }} className="w-full rounded-xl bg-slate-900 flex items-center justify-center text-slate-400">
        Loading Google Maps...
      </div>
    );
  }

  return (
    <div style={{ height }} className="w-full rounded-xl overflow-hidden border border-slate-700">
      <GoogleMap
        mapContainerStyle={{ width: '100%', height: '100%' }}
        center={pinLocation || center}
        zoom={12}
        onClick={(e) => {
          if (draggablePin && onPinChange && e.latLng) {
            onPinChange({ lat: Number(e.latLng.lat().toFixed(5)), lng: Number(e.latLng.lng().toFixed(5)) });
          }
        }}
      >
        {pinLocation && (
          <MarkerF
            position={pinLocation}
            draggable={draggablePin}
            onDragEnd={(e) => {
              if (onPinChange && e.latLng) {
                onPinChange({ lat: Number(e.latLng.lat().toFixed(5)), lng: Number(e.latLng.lng().toFixed(5)) });
              }
            }}
          />
        )}

        {markers.map((m) => (
          <MarkerF
            key={m.id}
            position={{ lat: m.lat, lng: m.lng }}
            title={m.title}
            onClick={() => onMarkerClick?.(m)}
          />
        ))}

        {selectedMarker && (
          <InfoWindowF
            position={{ lat: selectedMarker.lat, lng: selectedMarker.lng }}
            onCloseClick={() => onMarkerClick?.(null)}
          >
            <div className="text-slate-900 text-xs max-w-[200px]">
              <p className="font-bold">{selectedMarker.title}</p>
              {selectedMarker.subtitle && <p className="text-slate-600 mt-0.5">{selectedMarker.subtitle}</p>}
            </div>
          </InfoWindowF>
        )}

        {directions && <DirectionsRenderer directions={directions} />}
      </GoogleMap>
    </div>
  );
}

export default function EmergencyMap(props) {
  if (!GOOGLE_MAPS_KEY) {
    return <MockBengaluruMap {...props} />;
  }
  return <LiveGoogleMap {...props} />;
}
