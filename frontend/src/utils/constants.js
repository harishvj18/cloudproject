export const BENGALURU_CENTER = { lat: 12.9716, lng: 77.5946 };

export const INCIDENT_TYPE_META = {
  accident: {
    label: 'Road Accident',
    short: 'Accident',
    color: '#f59e0b',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
    description: 'Vehicle crash, highway collision, or trapped commuters',
  },
  fire: {
    label: 'Fire & Explosion',
    short: 'Fire',
    color: '#ef4444',
    badgeClass: 'bg-red-500/15 text-red-600 dark:text-red-300 border-red-500/30',
    description: 'Building fire, electrical short circuit, or gas cylinder leak',
  },
  flood: {
    label: 'Flood & Rescue',
    short: 'Flood',
    color: '#0ea5e9',
    badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30',
    description: 'Waterlogging, flash flood, submerged vehicles, or fallen trees',
  },
  medical: {
    label: 'Medical Emergency',
    short: 'Medical',
    color: '#10b981',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
    description: 'Cardiac arrest, trauma injury, stroke, or acute distress',
  },
};

export const SEVERITY_META = {
  critical: {
    label: 'Critical',
    color: '#dc2626',
    badgeLight: 'bg-red-100 text-red-800 border-red-300',
    badgeDark: 'bg-red-500/20 text-red-300 border-red-500/40',
  },
  high: {
    label: 'High',
    color: '#ea580c',
    badgeLight: 'bg-orange-100 text-orange-800 border-orange-300',
    badgeDark: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  },
  medium: {
    label: 'Medium',
    color: '#d97706',
    badgeLight: 'bg-amber-100 text-amber-800 border-amber-300',
    badgeDark: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  },
  low: {
    label: 'Low',
    color: '#2563eb',
    badgeLight: 'bg-blue-100 text-blue-800 border-blue-300',
    badgeDark: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
  },
};

export const STATUS_STEPS = [
  { key: 'reported', label: 'Reported' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'en_route', label: 'En Route' },
  { key: 'arrived', label: 'Arrived' },
  { key: 'resolved', label: 'Resolved' },
];

export const STATUS_BADGE = {
  reported: 'bg-red-500/15 text-red-400 border-red-500/30',
  assigned: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  en_route: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  arrived: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  resolved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
};

export const HELPLINES = [
  { number: '112', title: 'National Emergency', desc: 'All-in-one Police, Fire & Ambulance' },
  { number: '108', title: 'Ambulance & Trauma', desc: '24x7 Medical & Cardiac Response' },
  { number: '101', title: 'Fire & Rescue', desc: 'Fire Brigade & Hazmat Dispatch' },
  { number: '1070', title: 'Flood & Disaster', desc: 'SDRF & BBMP Monsoon Helpline' },
];

export const BENGALURU_PRESETS = [
  { label: 'MG Road Metro', lat: 12.9756, lng: 77.6066, address: 'MG Road, Shanthala Nagar, Bengaluru' },
  { label: 'Silk Board Junction', lat: 12.9172, lng: 77.6228, address: 'Silk Board Flyover, Outer Ring Rd, Bengaluru' },
  { label: 'Indiranagar 100ft Rd', lat: 12.9719, lng: 77.6412, address: '100 Feet Rd, Indiranagar, Bengaluru' },
  { label: 'Whitefield ITPL', lat: 12.9855, lng: 77.7362, address: 'ITPL Main Rd, Whitefield, Bengaluru' },
  { label: 'Hebbal Flyover', lat: 13.0358, lng: 77.5970, address: 'Bellary Rd, Hebbal, Bengaluru' },
  { label: 'Koramangala Sony Signal', lat: 12.9361, lng: 77.6289, address: '80 Feet Rd, Koramangala, Bengaluru' },
];
