import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Radio,
  Search,
  ShieldAlert,
  Truck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children, dark = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? dark
          ? 'bg-red-600 text-white'
          : 'bg-slate-900 text-white'
        : dark
        ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
    }`;

  return (
    <div className={`min-h-screen flex flex-col ${dark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {/* Top Emergency Bar */}
      <div className="bg-red-700 text-white text-xs py-1.5 px-4 text-center font-medium tracking-wide">
        24x7 Emergency Command · Bengaluru Metro · Life-threatening emergency? Call{' '}
        <a href="tel:112" className="underline font-bold">
          112
        </a>{' '}
        or{' '}
        <a href="tel:108" className="underline font-bold">
          108
        </a>
      </div>

      {/* Main Header */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md ${
          dark ? 'bg-slate-950/90 border-slate-800' : 'bg-white/95 border-slate-200'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0 focus:outline-none focus:ring-2 focus:ring-red-500 rounded-lg">
            <div className="w-9 h-9 rounded-lg bg-red-600 text-white flex items-center justify-center shadow-sm">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold tracking-tight text-lg block leading-none">
                ResQ<span className="text-red-600">Cloud</span>
              </span>
              <span className={`text-[10px] font-medium uppercase tracking-wider ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                Emergency Response
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            <NavLink to="/nearby" className={navLinkClass}>
              <MapPin className="w-4 h-4" />
              Nearby Services
            </NavLink>
            <NavLink to="/track" className={navLinkClass}>
              <Search className="w-4 h-4" />
              Track Report
            </NavLink>
            <NavLink to="/dashboard" className={navLinkClass}>
              <LayoutDashboard className="w-4 h-4" />
              Control Dashboard
            </NavLink>
            <NavLink to="/resources" className={navLinkClass}>
              <Truck className="w-4 h-4" />
              Resources
            </NavLink>
            <NavLink to="/team" className={navLinkClass}>
              <Radio className="w-4 h-4" />
              Team View
            </NavLink>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            <Link
              to="/report"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-bold shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
            >
              <AlertTriangle className="w-4 h-4" />
              <span className="hidden sm:inline">Report Emergency</span>
              <span className="sm:hidden">SOS</span>
            </Link>

            {user ? (
              <div className="hidden sm:flex items-center gap-2">
                <span
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border ${
                    dark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  {user.name.split(' ')[0]} · <span className="uppercase font-bold">{user.role}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  title="Sign out"
                  aria-label="Sign out"
                  className={`p-2 rounded-lg border transition-colors ${
                    dark
                      ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  dark
                    ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <LogIn className="w-4 h-4" />
                Staff Login
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="lg:hidden p-2 rounded-lg border border-slate-300 dark:border-slate-700"
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {menuOpen && (
          <div className={`lg:hidden border-t px-4 py-3 space-y-1 ${dark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
            <NavLink to="/nearby" onClick={() => setMenuOpen(false)} className={navLinkClass}>
              <MapPin className="w-4 h-4" /> Nearby Services
            </NavLink>
            <NavLink to="/track" onClick={() => setMenuOpen(false)} className={navLinkClass}>
              <Search className="w-4 h-4" /> Track Report
            </NavLink>
            <NavLink to="/dashboard" onClick={() => setMenuOpen(false)} className={navLinkClass}>
              <LayoutDashboard className="w-4 h-4" /> Control Dashboard
            </NavLink>
            <NavLink to="/resources" onClick={() => setMenuOpen(false)} className={navLinkClass}>
              <Truck className="w-4 h-4" /> Resources
            </NavLink>
            <NavLink to="/team" onClick={() => setMenuOpen(false)} className={navLinkClass}>
              <Radio className="w-4 h-4" /> Team View
            </NavLink>
            {user ? (
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMenuOpen(false);
                  navigate('/');
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-red-500 hover:bg-red-500/10"
              >
                Sign Out ({user.email})
              </button>
            ) : (
              <NavLink to="/login" onClick={() => setMenuOpen(false)} className={navLinkClass}>
                <LogIn className="w-4 h-4" /> Staff Login
              </NavLink>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className={`border-t py-8 px-4 ${dark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-900 border-slate-800 text-slate-300'}`}>
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm">
          <div>
            <p className="font-bold text-white">ResQCloud — Cloud-Based Emergency Response & Resource Management</p>
            <p className="text-xs text-slate-400 mt-1">
              Powered by Serverless AWS Architecture (API Gateway, Lambda, DynamoDB, S3, SNS) &amp; Google Maps.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-xs">
            <Link to="/report" className="hover:text-white underline">Report Incident</Link>
            <Link to="/nearby" className="hover:text-white underline">Nearby Hospitals</Link>
            <Link to="/track" className="hover:text-white underline">Track Status</Link>
            <Link to="/login" className="hover:text-white underline">Authority Portal</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
