import React, { useState, useMemo } from 'react';
import { FiCpu, FiLayers, FiSliders, FiX } from 'react-icons/fi';

const SOFTWARE_META = [
  {
    key: 'Solidworks',
    match: (p) => (p.software || '').toLowerCase().includes('solidworks'),
    label: 'SolidWorks (.sldprt)',
    icon: '/images/user-dashboard/solidworks.png',
    color: '#ef4444',
    bgClass: 'from-red-500 to-rose-600'
  },
  {
    key: 'Creo',
    match: (p) => (p.software || '').toLowerCase().includes('creo'),
    label: 'PTC Creo (.prt)',
    icon: '/images/user-dashboard/creo.png',
    color: '#10b981',
    bgClass: 'from-emerald-500 to-teal-600'
  },
  {
    key: 'Inventor',
    match: (p) => (p.software || '').toLowerCase().includes('inventor'),
    label: 'Autodesk Inventor (.iam/.ipt)',
    icon: '/images/user-dashboard/inventor.png',
    color: '#f59e0b',
    bgClass: 'from-amber-500 to-orange-500'
  },
  {
    key: 'Siemens NX',
    match: (p) => (p.software || '').toLowerCase().includes('siemens'),
    label: 'Siemens NX (.prt)',
    icon: '/images/user-dashboard/siemens.png',
    color: '#06b6d4',
    bgClass: 'from-cyan-500 to-blue-600'
  },
  {
    key: 'Neutral / Unspecified',
    match: (p) => !p.software || !['solidworks', 'creo', 'inventor', 'siemens'].some(s => (p.software || '').toLowerCase().includes(s)),
    label: 'Neutral CAD / Standard',
    icon: null,
    color: '#6366f1',
    bgClass: 'from-indigo-500 to-violet-600'
  }
];

const APP_TYPES = [
  { key: 'Manufacturing', label: 'Manufacturing', color: 'from-blue-500 to-indigo-600' },
  { key: '3D Printing', label: '3D Printing', color: 'from-emerald-500 to-teal-600' },
  { key: 'Reverse Engineering', label: 'Reverse Engineering', color: 'from-violet-500 to-purple-600' },
  { key: 'Study & Analysis', label: 'Study & Analysis', color: 'from-amber-500 to-orange-500' },
  { key: 'Quality Inspection', label: 'Quality Inspection', color: 'from-cyan-500 to-sky-600' }
];

const DELIVERABLE_REQUIREMENTS = [
  { key: 'designIntent', label: 'Design Intent', color: 'from-blue-500 to-indigo-600' },
  { key: 'hybridModelling', label: 'Hybrid Modelling', color: 'from-violet-500 to-purple-600' },
  { key: 'scanToNurbs', label: 'Scan to NURBS', color: 'from-cyan-500 to-sky-600' },
  { key: 'asBuildModelling', label: 'As-Build Modelling', color: 'from-emerald-500 to-teal-600' },
  { key: 'cadNeutralFiles', label: 'CAD Neutral Files', color: 'from-amber-500 to-orange-500' },
  { key: 'drafting2D', label: '2D Drafting (.dwg)', color: 'from-rose-500 to-pink-600' }
];

export default function AdminAnalyticsCharts({
  projects = [],
  activeAnalyticsFilter,
  onSelectAnalyticsFilter
}) {
  const [reqTab, setReqTab] = useState('application'); // 'application' | 'deliverables' | 'specs'

  const totalProjects = projects.length;

  // 1. Software Statistics
  const softwareStats = useMemo(() => {
    const items = SOFTWARE_META.map(meta => {
      const matching = projects.filter(meta.match);
      const versions = {};
      matching.forEach(p => {
        if (p.version) {
          versions[p.version] = (versions[p.version] || 0) + 1;
        }
      });
      return {
        ...meta,
        count: matching.length,
        percent: totalProjects > 0 ? Math.round((matching.length / totalProjects) * 100) : 0,
        topVersions: Object.entries(versions)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 2)
      };
    });

    // Build SVG donut segments
    const radius = 40;
    const circumference = 2 * Math.PI * radius;
    let cumulativeOffset = 0;

    const segments = items
      .filter(i => i.count > 0)
      .map(item => {
        const fraction = totalProjects > 0 ? item.count / totalProjects : 0;
        const dashLength = fraction * circumference;
        const segment = {
          ...item,
          dashArray: `${dashLength} ${circumference}`,
          dashOffset: -cumulativeOffset
        };
        cumulativeOffset += dashLength;
        return segment;
      });

    return { items, segments, radius, circumference };
  }, [projects, totalProjects]);

  // 2. Application Type Statistics
  const applicationStats = useMemo(() => {
    const knownKeys = APP_TYPES.map(a => a.key);
    const items = APP_TYPES.map(app => {
      const count = projects.filter(p => p.appType === app.key).length;
      return {
        ...app,
        count,
        percent: totalProjects > 0 ? Math.round((count / totalProjects) * 100) : 0
      };
    });
    const otherCount = projects.filter(p => !p.appType || !knownKeys.includes(p.appType)).length;
    if (otherCount > 0) {
      items.push({
        key: 'Other',
        label: 'Other / Custom',
        color: 'from-slate-400 to-slate-600',
        count: otherCount,
        percent: totalProjects > 0 ? Math.round((otherCount / totalProjects) * 100) : 0
      });
    }
    return items.sort((a, b) => b.count - a.count);
  }, [projects, totalProjects]);

  // 3. Deliverables & Modelling Requirements Statistics
  const deliverableStats = useMemo(() => {
    return DELIVERABLE_REQUIREMENTS.map(req => {
      const count = projects.filter(p => Boolean(p[req.key])).length;
      return {
        ...req,
        count,
        percent: totalProjects > 0 ? Math.round((count / totalProjects) * 100) : 0
      };
    });
  }, [projects, totalProjects]);

  // 4. Accuracy & Part Size Statistics
  const specStats = useMemo(() => {
    const accuracyBuckets = [
      { key: 'High', label: 'High (±0.1mm)', match: (v) => (v || '').toLowerCase().includes('high'), color: 'from-indigo-500 to-blue-600' },
      { key: 'Medium', label: 'Medium (0.3mm)', match: (v) => (v || '').toLowerCase().includes('medium'), color: 'from-cyan-500 to-teal-500' },
      { key: 'Low', label: 'Low (0.5mm)', match: (v) => (v || '').toLowerCase().includes('low'), color: 'from-slate-400 to-slate-500' }
    ].map(b => {
      const count = projects.filter(p => b.match(p.accuracy)).length;
      return { ...b, count, percent: totalProjects > 0 ? Math.round((count / totalProjects) * 100) : 0 };
    });

    const sizeBuckets = [
      { key: 'Small', label: 'Small (<100mm)', match: (v) => (v || '').toLowerCase().includes('small'), color: 'from-emerald-500 to-green-600' },
      { key: 'Medium', label: 'Medium (100–500mm)', match: (v) => (v || '').toLowerCase().includes('medium'), color: 'from-amber-500 to-orange-500' },
      { key: 'Large', label: 'Large (>500mm)', match: (v) => (v || '').toLowerCase().includes('large'), color: 'from-rose-500 to-red-600' }
    ].map(b => {
      const count = projects.filter(p => b.match(p.partSize)).length;
      return { ...b, count, percent: totalProjects > 0 ? Math.round((count / totalProjects) * 100) : 0 };
    });

    const ndaYesCount = projects.filter(p => (p.nda || '').toLowerCase().startsWith('yes')).length;

    return { accuracyBuckets, sizeBuckets, ndaYesCount };
  }, [projects, totalProjects]);

  const toggleFilter = (type, value, label) => {
    if (!onSelectAnalyticsFilter) return;
    if (activeAnalyticsFilter?.type === type && activeAnalyticsFilter?.value === value) {
      onSelectAnalyticsFilter(null);
    } else {
      onSelectAnalyticsFilter({ type, value, label });
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
      {/* Left Card: Software Selected Statistics */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0b1528] to-[#1e3a6e] text-cyan-300 flex items-center justify-center shadow-xs shrink-0">
                <FiCpu size={18} />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 leading-tight">Software Selection Analytics</h2>
                <p className="text-xs text-slate-500">Breakdown by native CAD software requested</p>
              </div>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 shrink-0">
              {totalProjects} Projects
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            {/* SVG Donut Chart */}
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r={softwareStats.radius}
                  fill="transparent"
                  stroke="#f1f5f9"
                  strokeWidth="12"
                />
                {softwareStats.segments.map((seg) => (
                  <circle
                    key={seg.key}
                    cx="50"
                    cy="50"
                    r={softwareStats.radius}
                    fill="transparent"
                    stroke={seg.color}
                    strokeWidth="12"
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                    className="transition-all duration-500 cursor-pointer hover:opacity-80"
                    onClick={() => toggleFilter('software', seg.key, `Software: ${seg.label}`)}
                  >
                    <title>{`${seg.label}: ${seg.count} (${seg.percent}%)`}</title>
                  </circle>
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-extrabold text-slate-900 leading-none">{totalProjects}</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-1">Total</span>
              </div>
            </div>

            {/* Software Bar Legend */}
            <div className="flex-1 w-full space-y-2.5">
              {softwareStats.items.map((item) => {
                const isSelected = activeAnalyticsFilter?.type === 'software' && activeAnalyticsFilter?.value === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleFilter('software', item.key, `Software: ${item.label}`)}
                    className={`w-full text-left p-2 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/80 border-blue-300 ring-1 ring-blue-300'
                        : 'bg-slate-50/60 border-transparent hover:bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="flex items-center gap-2 font-bold text-slate-800 truncate">
                        {item.icon ? (
                          <img src={item.icon} alt="" className="w-4 h-4 object-contain shrink-0" />
                        ) : (
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                        )}
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="font-bold text-slate-900 shrink-0 ml-2">
                        {item.count} <span className="text-slate-400 font-semibold">({item.percent}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${item.bgClass} transition-all duration-500`}
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                    {item.topVersions.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {item.topVersions.map(([ver, cnt]) => (
                          <span key={ver} className="text-[10px] font-semibold px-1.5 py-0.2 bg-white border border-slate-200 text-slate-600 rounded">
                            {ver}: {cnt}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <p className="text-[11px] text-slate-400 mt-4 pt-3 border-t border-slate-100">
          Tip: Click any software bar or segment to filter the projects table below.
        </p>
      </div>

      {/* Right Card: User Requirements Statistics */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-xs shrink-0">
                <FiLayers size={18} />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 leading-tight">User Requirements Breakdown</h2>
                <p className="text-xs text-slate-500">Statistics by application, deliverables, accuracy &amp; part size</p>
              </div>
            </div>

            {/* Sub-view switcher */}
            <div className="inline-flex bg-slate-100 p-1 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setReqTab('application')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  reqTab === 'application' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Application
              </button>
              <button
                type="button"
                onClick={() => setReqTab('deliverables')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  reqTab === 'deliverables' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Deliverables
              </button>
              <button
                type="button"
                onClick={() => setReqTab('specs')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  reqTab === 'specs' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Accuracy &amp; Size
              </button>
            </div>
          </div>

          {reqTab === 'application' && (
            <div className="space-y-3">
              {applicationStats.map((item) => {
                const isSelected = activeAnalyticsFilter?.type === 'appType' && activeAnalyticsFilter?.value === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleFilter('appType', item.key, `Application: ${item.label}`)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/80 border-blue-300 ring-1 ring-blue-300'
                        : 'bg-slate-50/60 border-transparent hover:bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span className="text-slate-800">{item.label}</span>
                      <span className="text-slate-900">
                        {item.count} project{item.count !== 1 ? 's' : ''}{' '}
                        <span className="text-slate-400 font-semibold">({item.percent}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-200/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${item.color} transition-all duration-500`}
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {reqTab === 'deliverables' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {deliverableStats.map((item) => {
                const isSelected = activeAnalyticsFilter?.type === 'deliverable' && activeAnalyticsFilter?.value === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleFilter('deliverable', item.key, `Deliverable: ${item.label}`)}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/80 border-blue-300 ring-1 ring-blue-300'
                        : 'bg-slate-50/70 border-slate-100 hover:bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-800">{item.label}</span>
                      <span className="text-xs font-extrabold text-slate-900">{item.count}</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200/80 rounded-full overflow-hidden mb-1">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${item.color} transition-all duration-500`}
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400">{item.percent}% of projects</span>
                  </button>
                );
              })}
            </div>
          )}

          {reqTab === 'specs' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="bg-slate-50/70 rounded-xl p-4 border border-slate-100 space-y-3">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <FiSliders size={12} className="text-blue-600" /> Accuracy Tier
                </h3>
                {specStats.accuracyBuckets.map((b) => {
                  const isSelected = activeAnalyticsFilter?.type === 'accuracy' && activeAnalyticsFilter?.value === b.key;
                  return (
                    <button
                      key={b.key}
                      type="button"
                      onClick={() => toggleFilter('accuracy', b.key, `Accuracy: ${b.label}`)}
                      className={`w-full text-left p-2 rounded-lg transition-all cursor-pointer ${
                        isSelected ? 'bg-blue-100/70 ring-1 ring-blue-300' : 'hover:bg-white'
                      }`}
                    >
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="text-slate-700">{b.label}</span>
                        <span className="text-slate-900">{b.count} ({b.percent}%)</span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full bg-gradient-to-r ${b.color}`} style={{ width: `${b.percent}%` }} />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="bg-slate-50/70 rounded-xl p-4 border border-slate-100 space-y-3">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <FiLayers size={12} className="text-emerald-600" /> Part Size &amp; NDA
                </h3>
                {specStats.sizeBuckets.map((b) => {
                  const isSelected = activeAnalyticsFilter?.type === 'partSize' && activeAnalyticsFilter?.value === b.key;
                  return (
                    <button
                      key={b.key}
                      type="button"
                      onClick={() => toggleFilter('partSize', b.key, `Part Size: ${b.label}`)}
                      className={`w-full text-left p-2 rounded-lg transition-all cursor-pointer ${
                        isSelected ? 'bg-blue-100/70 ring-1 ring-blue-300' : 'hover:bg-white'
                      }`}
                    >
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="text-slate-700">{b.label}</span>
                        <span className="text-slate-900">{b.count} ({b.percent}%)</span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full bg-gradient-to-r ${b.color}`} style={{ width: `${b.percent}%` }} />
                      </div>
                    </button>
                  );
                })}
                <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600">NDA Requested</span>
                  <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold">
                    {specStats.ndaYesCount} / {totalProjects}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400">
            Click any requirement bar to filter the table below.
          </span>
          {activeAnalyticsFilter && (
            <button
              type="button"
              onClick={() => onSelectAnalyticsFilter(null)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 text-[11px] font-bold hover:bg-blue-200 transition-colors cursor-pointer"
            >
              <span>Filter: {activeAnalyticsFilter.label}</span>
              <FiX size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
