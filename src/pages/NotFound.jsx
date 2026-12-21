import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiHome, FiCompass, FiLifeBuoy, FiLogIn } from 'react-icons/fi';

export default function NotFound({ embedded = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const isAdminPath = location.pathname.startsWith('/admin');

  const primaryRoute = isAdminPath
    ? '/admin/dashboard'
    : token
      ? '/dashboard/home'
      : '/login';

  const primaryLabel = isAdminPath
    ? 'Admin Dashboard'
    : token
      ? 'Back to Dashboard'
      : 'Go to Login';

  const blueprintGridStyle = {
    backgroundImage:
      'linear-gradient(to right, rgba(59, 130, 246, 0.1) 1px, transparent 1px), linear-gradient(to bottom, rgba(59, 130, 246, 0.1) 1px, transparent 1px)',
    backgroundSize: '36px 36px'
  };

  if (embedded) {
    return (
      <div className="max-w-4xl mx-auto py-8 px-4">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#07142e] via-[#0b1f47] to-[#10295c] text-white shadow-2xl border border-[#1e3b7a] p-8 sm:p-12 text-center">
          <div className="absolute inset-0 pointer-events-none opacity-60" style={blueprintGridStyle} />
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-cyan-400/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col items-center">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-200 text-[11px] font-mono font-semibold tracking-wider uppercase mb-6">
              <FiCompass className="text-cyan-300" /> Error 404 • {location.pathname}
            </span>

            <div className="flex items-center justify-center gap-3 sm:gap-5 mb-4 select-none">
              <span className="text-7xl sm:text-8xl font-extrabold tracking-tighter bg-gradient-to-b from-white to-blue-200 bg-clip-text text-transparent">
                4
              </span>
              <CadWireframeCube />
              <span className="text-7xl sm:text-8xl font-extrabold tracking-tighter bg-gradient-to-b from-white to-blue-200 bg-clip-text text-transparent">
                4
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-white mb-3">
              Coordinates Outside CAD Workspace
            </h1>
            <p className="text-sm sm:text-base text-blue-100/80 max-w-md mb-8 leading-relaxed">
              The route you requested couldn&apos;t be located or may have been moved. Return to your workspace to continue managing your 3D scans and CAD models.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer"
              >
                <FiArrowLeft /> Go Back
              </button>
              <Link
                to={primaryRoute}
                className="px-6 py-2.5 rounded-xl bg-[#3b82f6] hover:bg-blue-500 text-white text-sm font-bold shadow-lg shadow-blue-500/30 transition-all flex items-center gap-2"
              >
                <FiHome /> {primaryLabel}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-gradient-to-br from-[#061026] via-[#0b1f47] to-[#112d66] text-white flex flex-col justify-between p-6 sm:p-10 font-sans">
      {/* Blueprint grid & ambient glow */}
      <div className="absolute inset-0 pointer-events-none opacity-65" style={blueprintGridStyle} />
      <div className="absolute top-[-120px] left-1/2 -translate-x-1/2 w-[560px] h-[560px] bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-140px] right-[-80px] w-[420px] h-[420px] bg-cyan-400/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top brand bar */}
      <header className="relative z-10 max-w-6xl w-full mx-auto flex items-center justify-between">
        <Link
          to={primaryRoute}
          className="inline-flex items-center gap-3 bg-white/95 px-4 py-2 rounded-xl shadow-md hover:shadow-lg transition-shadow"
        >
          <img src="/images/logo.png" alt="ConvertScanToCAD" className="h-8 object-contain" />
        </Link>
        <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-blue-200/80 bg-[#10295c]/80 border border-[#2a458a] px-3.5 py-1.5 rounded-full">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          STATUS: 404_PAGE_NOT_FOUND
        </div>
      </header>

      {/* Main Hero Card */}
      <main className="relative z-10 max-w-3xl w-full mx-auto my-10">
        <div className="relative rounded-3xl bg-[#0d2352]/75 backdrop-blur-xl border border-[#2a458a]/80 shadow-2xl p-8 sm:p-14 text-center overflow-hidden">
          {/* Corner CAD alignment marks */}
          <span className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-cyan-400/60 rounded-tl-sm" />
          <span className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-cyan-400/60 rounded-tr-sm" />
          <span className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-cyan-400/60 rounded-bl-sm" />
          <span className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-cyan-400/60 rounded-br-sm" />

          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-200 text-xs font-mono mb-6 max-w-full">
            <FiCompass className="text-cyan-300 shrink-0" />
            <span className="truncate">Unmapped path: {location.pathname}</span>
          </div>

          <div className="flex items-center justify-center gap-4 sm:gap-7 mb-5 select-none">
            <span className="text-7xl sm:text-9xl font-extrabold tracking-tighter bg-gradient-to-b from-white via-blue-100 to-blue-400 bg-clip-text text-transparent drop-shadow">
              4
            </span>
            <CadWireframeCube large />
            <span className="text-7xl sm:text-9xl font-extrabold tracking-tighter bg-gradient-to-b from-white via-blue-100 to-blue-400 bg-clip-text text-transparent drop-shadow">
              4
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight mb-3">
            This Scan Coordinate Doesn&apos;t Exist
          </h1>
          <p className="text-sm sm:text-base text-blue-100/80 max-w-lg mx-auto mb-9 leading-relaxed">
            The page you&apos;re looking for might have been moved, renamed, or deleted. Let&apos;s get you back to your Scan-to-CAD workspace.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <FiArrowLeft /> Go Back
            </button>

            <Link
              to={primaryRoute}
              className="w-full sm:w-auto px-7 py-3 rounded-xl bg-[#3b82f6] hover:bg-blue-500 text-white text-sm font-bold shadow-lg shadow-blue-500/35 transition-all flex items-center justify-center gap-2"
            >
              {token ? <FiHome /> : <FiLogIn />} {primaryLabel}
            </Link>

            {token && !isAdminPath && (
              <Link
                to="/dashboard/support"
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-[#152e66] hover:bg-[#1a397d] border border-[#2a458a] text-blue-100 text-sm font-semibold transition-all flex items-center justify-center gap-2"
              >
                <FiLifeBuoy /> Help &amp; Support
              </Link>
            )}
          </div>
        </div>
      </main>

      {/* Footer coordinate bar */}
      <footer className="relative z-10 max-w-6xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-blue-200/60 font-mono">
        <span>ConvertScanToCAD • Precision 3D Metrology &amp; Design Solutions</span>
        <span>AXIS: X 0.00 • Y 0.00 • Z 0.00</span>
      </footer>
    </div>
  );
}

function CadWireframeCube({ large = false }) {
  const sizeClass = large ? 'w-20 h-20 sm:w-28 sm:h-28' : 'w-16 h-16 sm:w-20 sm:h-20';
  return (
    <div className={`${sizeClass} relative flex items-center justify-center`}>
      <div className="absolute inset-0 rounded-full bg-cyan-400/20 blur-xl animate-pulse" />
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full drop-shadow-[0_0_16px_rgba(56,189,248,0.45)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Outer hexagon */}
        <polygon
          points="60,10 104,35 104,85 60,110 16,85 16,35"
          stroke="#38bdf8"
          strokeWidth="3"
          fill="rgba(59, 130, 246, 0.16)"
          strokeLinejoin="round"
        />
        {/* Inner isometric edges */}
        <line x1="60" y1="60" x2="60" y2="110" stroke="#93c5fd" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="60" y1="60" x2="16" y2="35" stroke="#93c5fd" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="60" y1="60" x2="104" y2="35" stroke="#93c5fd" strokeWidth="2.5" strokeLinecap="round" />
        {/* Dashed hidden back edges */}
        <line x1="60" y1="10" x2="60" y2="60" stroke="#60a5fa" strokeOpacity="0.45" strokeWidth="1.8" strokeDasharray="4 4" />
        <line x1="16" y1="85" x2="60" y2="60" stroke="#60a5fa" strokeOpacity="0.45" strokeWidth="1.8" strokeDasharray="4 4" />
        <line x1="104" y1="85" x2="60" y2="60" stroke="#60a5fa" strokeOpacity="0.45" strokeWidth="1.8" strokeDasharray="4 4" />
        {/* Vertex nodes */}
        <circle cx="60" cy="10" r="3.5" fill="#fcd34d" />
        <circle cx="104" cy="35" r="3.5" fill="#38bdf8" />
        <circle cx="104" cy="85" r="3.5" fill="#38bdf8" />
        <circle cx="60" cy="110" r="3.5" fill="#38bdf8" />
        <circle cx="16" cy="85" r="3.5" fill="#38bdf8" />
        <circle cx="16" cy="35" r="3.5" fill="#38bdf8" />
        <circle cx="60" cy="60" r="4.5" fill="#ffffff" stroke="#38bdf8" strokeWidth="2" />
      </svg>
    </div>
  );
}
