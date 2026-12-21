import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowRight } from 'react-icons/fi';
import { useSocket } from '../context/SocketContext';
import AdminAnalyticsCharts from '../components/AdminAnalyticsCharts';

export default function AdminDashboard() {
  const socket = useSocket();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = { 'Authorization': `Bearer ${token}`, 'x-auth-token': token };

        const [statsRes, projectsRes] = await Promise.all([
          fetch(`${import.meta.env.VITE_API_URL}/admin/projects/stats`, { headers }),
          fetch(`${import.meta.env.VITE_API_URL}/admin/projects`, { headers })
        ]);

        if (statsRes.ok && projectsRes.ok) {
          setStats(await statsRes.json());
          setProjects(await projectsRes.json());
        }
      } catch (err) {
        console.error('Error fetching admin data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    if (socket) {
      socket.on('newProject', fetchData);
      socket.on('projectUpdated', fetchData);

      return () => {
        socket.off('newProject', fetchData);
        socket.off('projectUpdated', fetchData);
      };
    }
  }, [socket]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#3b82f6]"></div>
      </div>
    );
  }

  const statCards = [
    { label: 'Requested', count: stats?.requested || 0, borderColor: 'border-yellow-400', subtitle: 'Awaiting quote' },
    { label: 'Quoted', count: stats?.quoted || 0, borderColor: 'border-blue-400', subtitle: 'Pending approval' },
    { label: 'Approved', count: stats?.approved || 0, borderColor: 'border-indigo-400', subtitle: 'Ready to start' },
    { label: 'Ongoing', count: stats?.ongoing || 0, borderColor: 'border-purple-400', subtitle: 'In progress now' },
    { label: 'Completed', count: stats?.completed || 0, borderColor: 'border-green-400', subtitle: 'All delivered' },
    { label: 'Reported', count: stats?.reported || 0, borderColor: 'border-orange-400', subtitle: 'Needs attention' },
    { label: 'Rejected', count: stats?.rejected || 0, borderColor: 'border-red-400', subtitle: 'Declined' },
  ];

  const completionRate = projects.length > 0
    ? Math.round(((stats?.completed || 0) / projects.length) * 100)
    : 0;

  const handleAnalyticsNavigate = (filterObj) => {
    if (!filterObj) return;
    const params = new URLSearchParams({
      filterType: filterObj.type,
      filterValue: filterObj.value,
      filterLabel: filterObj.label
    });
    navigate(`/admin/projects?${params.toString()}`);
  };

  return (
    <div className="max-w-[1440px] mx-auto pb-12 font-sans">
      {/* Executive Hero Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#081226] via-[#10244a] to-[#19376d] text-white p-6 sm:p-8 mb-8 shadow-lg border border-[#24437e]">
        <div
          className="absolute inset-0 opacity-25 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(56, 189, 248, 0.15) 1px, transparent 1px), linear-gradient(to bottom, rgba(56, 189, 248, 0.15) 1px, transparent 1px)',
            backgroundSize: '28px 28px'
          }}
        />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-cyan-300 bg-cyan-400/10 border border-cyan-400/25 px-2.5 py-1 rounded-full mb-2">
              Operations Command Center
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-1">
              Quotation &amp; Engineering Dashboard
            </h1>
            <p className="text-blue-100/80 text-sm">
              {stats?.totalQuotations || 0} total quotations across all clients • Click any KPI or chart bar to open filtered projects
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl px-4 py-2.5 text-left">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-blue-200">Delivery Rate</span>
              <span className="text-xl font-extrabold text-cyan-300">{completionRate}%</span>
            </div>
            <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl px-4 py-2.5 text-left">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-blue-200">Active Queue</span>
              <span className="text-xl font-extrabold text-amber-300">{(stats?.approved || 0) + (stats?.ongoing || 0)}</span>
            </div>
            <Link
              to="/admin/projects"
              className="bg-[#3b82f6] hover:bg-blue-500 text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-xl shadow-md transition-all flex items-center gap-2"
            >
              <span>View All Projects</span>
              <FiArrowRight />
            </Link>
          </div>
        </div>
      </div>

      {/* Overview KPI Widgets */}
      <div className="mb-8 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3.5">
        {statCards.map((stat, i) => (
          <button
            key={i}
            type="button"
            onClick={() => navigate(`/admin/projects?status=${encodeURIComponent(stat.label)}`)}
            className={`text-left bg-white rounded-2xl p-4 border-t-4 border transition-all cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 border-slate-200/80 ${stat.borderColor}`}
          >
            <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">{stat.label}</h3>
            <div className="text-3xl font-extrabold text-slate-900 mb-0.5">{stat.count}</div>
            <p className="text-[11px] text-slate-400 font-medium">{stat.subtitle}</p>
          </button>
        ))}
      </div>

      {/* Software & Requirements Analytics Graphs */}
      <AdminAnalyticsCharts
        projects={projects}
        activeAnalyticsFilter={null}
        onSelectAnalyticsFilter={handleAnalyticsNavigate}
      />
    </div>
  );
}
