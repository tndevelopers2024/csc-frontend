import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BiSearch } from 'react-icons/bi';
import { FiCalendar, FiEdit2, FiCheck, FiX, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { FaHourglassHalf, FaFlagCheckered } from 'react-icons/fa';
import { useSocket } from '../context/SocketContext';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { formatDateDDMMYYYY } from '../utils/dateFormat';

export default function AdminProjects() {
  const socket = useSocket();
  const [searchParams, setSearchParams] = useSearchParams();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState(searchParams.get('status') || 'All');
  const [search, setSearch] = useState('');
  const [analyticsFilter, setAnalyticsFilter] = useState(() => {
    const type = searchParams.get('filterType');
    const value = searchParams.get('filterValue');
    const label = searchParams.get('filterLabel');
    return type && value ? { type, value, label: label || `${type}: ${value}` } : null;
  });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Payment date inline editing state
  const [editingPaymentId, setEditingPaymentId] = useState(null);
  const [editingPaymentDate, setEditingPaymentDate] = useState(null);
  const [savingPaymentDate, setSavingPaymentDate] = useState(false);

  const fetchProjects = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}`, 'x-auth-token': token };
      const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/projects`, { headers });
      if (res.ok) {
        setProjects(await res.json());
      }
    } catch (err) {
      console.error('Error fetching admin projects:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();

    if (socket) {
      socket.on('newProject', fetchProjects);
      socket.on('projectUpdated', fetchProjects);
      return () => {
        socket.off('newProject', fetchProjects);
        socket.off('projectUpdated', fetchProjects);
      };
    }
  }, [fetchProjects, socket]);

  // Reset to page 1 when filters or search change
  useEffect(() => {
    setCurrentPage(1);
  }, [filter, search, pageSize, analyticsFilter]);

  const handleStartEditPaymentDate = (project) => {
    setEditingPaymentId(project._id);
    setEditingPaymentDate(project.paymentDeadline ? new Date(project.paymentDeadline) : null);
  };

  const handleSavePaymentDate = async (projectId) => {
    try {
      setSavingPaymentDate(true);
      const token = localStorage.getItem('token');
      const payload = {
        paymentDeadline: editingPaymentDate ? editingPaymentDate.toISOString() : null
      };

      const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/projects/${projectId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'x-auth-token': token
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const updated = await res.json();
        setProjects(prev => prev.map(p => (p._id === projectId ? { ...p, paymentDeadline: updated.paymentDeadline } : p)));
        setEditingPaymentId(null);
        setEditingPaymentDate(null);
      }
    } catch (err) {
      console.error('Error updating payment date:', err);
    } finally {
      setSavingPaymentDate(false);
    }
  };

  const clearAnalyticsFilter = () => {
    setAnalyticsFilter(null);
    const next = new URLSearchParams(searchParams);
    next.delete('filterType');
    next.delete('filterValue');
    next.delete('filterLabel');
    setSearchParams(next, { replace: true });
  };

  const handleFilterChange = (newStatus) => {
    setFilter(newStatus);
    const next = new URLSearchParams(searchParams);
    if (newStatus === 'All') {
      next.delete('status');
    } else {
      next.set('status', newStatus);
    }
    setSearchParams(next, { replace: true });
  };

  const filters = ['All', 'Requested', 'Quoted', 'Approved', 'Rejected', 'Ongoing', 'Reported', 'Completed'];

  const getFilterCategory = (status) => {
    switch (status) {
      case 'Pending Quote':
      case 'Requested':
        return 'Requested';
      case 'Quote Ready':
      case 'Quoted':
        return 'Quoted';
      case 'Approved':
        return 'Approved';
      case 'Rejected':
        return 'Rejected';
      case 'In Progress':
      case 'QA Review':
      case 'Under Review':
      case 'Revision Requested':
      case 'Ongoing':
        return 'Ongoing';
      case 'Reported':
        return 'Reported';
      case 'Completed':
      case 'Delivered':
        return 'Completed';
      default:
        return 'All';
    }
  };

  const filteredProjects = projects.filter(p => {
    if (filter !== 'All' && getFilterCategory(p.status) !== filter) return false;

    if (analyticsFilter) {
      const { type, value } = analyticsFilter;
      if (type === 'software') {
        const sw = (p.software || '').toLowerCase();
        if (value === 'Neutral / Unspecified') {
          if (['solidworks', 'creo', 'inventor', 'siemens'].some(s => sw.includes(s))) return false;
        } else if (!sw.includes(value.toLowerCase())) {
          return false;
        }
      } else if (type === 'appType') {
        const known = ['Manufacturing', '3D Printing', 'Reverse Engineering', 'Study & Analysis', 'Quality Inspection'];
        if (value === 'Other') {
          if (p.appType && known.includes(p.appType)) return false;
        } else if (p.appType !== value) {
          return false;
        }
      } else if (type === 'deliverable') {
        if (!p[value]) return false;
      } else if (type === 'accuracy') {
        if (!(p.accuracy || '').toLowerCase().includes(value.toLowerCase())) return false;
      } else if (type === 'partSize') {
        if (!(p.partSize || '').toLowerCase().includes(value.toLowerCase())) return false;
      }
    }

    if (search) {
      const s = search.toLowerCase();
      const customerName = `${p.userId?.firstName || ''} ${p.userId?.lastName || ''}`.toLowerCase();
      const title = (p.title || '').toLowerCase();
      return customerName.includes(s) || title.includes(s) || (p.userId?.email || '').toLowerCase().includes(s);
    }
    return true;
  });

  const totalItems = filteredProjects.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedProjects = filteredProjects.slice(startIndex, startIndex + pageSize);

  const getPageNumbers = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages = [1];
    if (safePage > 3) pages.push('...');
    for (let p = Math.max(2, safePage - 1); p <= Math.min(totalPages - 1, safePage + 1); p++) {
      pages.push(p);
    }
    if (safePage < totalPages - 2) pages.push('...');
    pages.push(totalPages);
    return pages;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#3b82f6]"></div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto pb-12 font-sans">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-1">Quotations &amp; Projects</h1>
          <p className="text-slate-500 text-sm">
            {totalItems} matching project{totalItems !== 1 ? 's' : ''} out of {projects.length} total
          </p>
        </div>

        {analyticsFilter && (
          <button
            type="button"
            onClick={clearAnalyticsFilter}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-100 text-blue-800 text-xs font-bold hover:bg-blue-200 transition-colors self-start sm:self-auto cursor-pointer"
          >
            <span>Filtered by {analyticsFilter.label}</span>
            <FiX size={14} />
          </button>
        )}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6 bg-white p-2.5 rounded-2xl shadow-sm border border-slate-200/80">
        <div className="flex flex-wrap gap-1">
          {filters.map(f => (
            <button
              key={f}
              onClick={() => handleFilterChange(f)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filter === f
                  ? 'bg-[#0b1528] text-white shadow-xs'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72 px-2 pb-2 md:pb-0">
          <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none md:pb-0 pb-2">
            <BiSearch className="text-gray-400 text-lg" />
          </div>
          <input
            type="text"
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            placeholder="Search projects, customers, emails..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[950px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70">
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest w-16">No</th>
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Project</th>
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Customer</th>
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Contact</th>
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Payment</th>
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                <th className="py-4 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedProjects.map((project, idx) => {
                const customerName = project.userId ? `${project.userId.firstName} ${project.userId.lastName}` : 'Unknown';
                const createdDate = formatDateDDMMYYYY(project.createdAt);
                const isRequested = project.status === 'Requested' || project.status === 'Pending Quote';
                const rowNumber = startIndex + idx + 1;

                return (
                  <tr key={project._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-6">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold">
                        {rowNumber}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="text-sm font-bold text-slate-900">{project.title}</div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="text-[11px] text-slate-500">{createdDate}</span>
                        {project.appType && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                            {project.appType}
                          </span>
                        )}
                        {project.software && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100">
                            {project.software.split(':')[0]}{project.version ? ` (${project.version})` : ''}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="text-sm font-medium text-slate-700">{customerName}</div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="text-sm text-slate-600">{project.userId?.email || 'N/A'}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{project.userId?.mobilePrefix} {project.userId?.mobile}</div>
                    </td>
                    <td className="py-4 px-6">
                      <select className="bg-white border border-gray-200 text-gray-700 text-xs rounded px-2 py-1.5 font-medium cursor-pointer focus:outline-none w-[140px]">
                        <option>⏳ Not Yet Received</option>
                        <option>✅ Received</option>
                      </select>
                      {editingPaymentId === project._id ? (
                        <div className="mt-2 flex items-center gap-1.5">
                          <DatePicker
                            selected={editingPaymentDate}
                            onChange={(date) => setEditingPaymentDate(date)}
                            placeholderText="dd/mm/yyyy"
                            dateFormat="dd/MM/yyyy"
                            className="border border-blue-300 bg-white rounded px-2 py-1 text-xs font-semibold text-gray-800 focus:outline-none focus:ring-1 focus:ring-blue-500 w-28"
                          />
                          <button
                            type="button"
                            onClick={() => handleSavePaymentDate(project._id)}
                            disabled={savingPaymentDate}
                            className="p-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white transition-colors disabled:opacity-50"
                            title="Save Payment Date"
                          >
                            <FiCheck size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPaymentId(null)}
                            disabled={savingPaymentDate}
                            className="p-1.5 rounded bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
                            title="Cancel"
                          >
                            <FiX size={12} />
                          </button>
                        </div>
                      ) : project.paymentDeadline ? (() => {
                        const deadlineEnd = new Date(project.paymentDeadline);
                        deadlineEnd.setHours(23, 59, 59, 999);
                        const isOverdue = new Date() > deadlineEnd;
                        return (
                          <div className="mt-2 flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold border shadow-2xs ${
                                isOverdue
                                  ? 'bg-red-100 text-red-800 border-red-300'
                                  : 'bg-amber-100 text-amber-900 border-amber-300'
                              }`}
                            >
                              <FiCalendar size={11} />
                              Payment Date: {formatDateDDMMYYYY(project.paymentDeadline)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleStartEditPaymentDate(project)}
                              className="p-1 rounded text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                              title="Edit Payment Date"
                            >
                              <FiEdit2 size={12} />
                            </button>
                          </div>
                        );
                      })() : (
                        <div className="mt-1.5">
                          <button
                            type="button"
                            onClick={() => handleStartEditPaymentDate(project)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 hover:bg-blue-50 px-2 py-0.5 rounded transition-colors"
                          >
                            <FiCalendar size={11} /> + Set Payment Date
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-6">
                      {isRequested ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#fff8ea] text-[#d97706] text-[11px] font-bold border border-[#fde68a]">
                          <FaHourglassHalf size={10} /> Requested
                        </span>
                      ) : (project.status === 'Completed' || project.status === 'Delivered') ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-gray-100 text-gray-600 text-[11px] font-bold border border-gray-200">
                          <FaFlagCheckered size={10} /> {project.status}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-50 text-blue-600 text-[11px] font-bold border border-blue-200">
                          {project.status}
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <Link
                        to={`/admin/quotes/${project._id}`}
                        className="text-[13px] font-semibold text-[#7c3aed] hover:text-purple-700 transition-colors"
                      >
                        {isRequested ? 'Prepare Quote' : 'View Details'}
                      </Link>
                    </td>
                  </tr>
                );
              })}

              {paginatedProjects.length === 0 && (
                <tr>
                  <td colSpan="7" className="py-14 text-center text-slate-500 text-sm">
                    No projects found matching your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
            <span>
              Showing{' '}
              <strong className="text-slate-800">{totalItems === 0 ? 0 : startIndex + 1}</strong>
              {' – '}
              <strong className="text-slate-800">{Math.min(startIndex + pageSize, totalItems)}</strong>
              {' of '}
              <strong className="text-slate-800">{totalItems}</strong> projects
            </span>
            <span className="text-slate-300">|</span>
            <label className="flex items-center gap-1.5">
              <span>Rows:</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </label>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
            >
              <FiChevronLeft size={14} /> Prev
            </button>

            {getPageNumbers().map((pg, i) =>
              pg === '...' ? (
                <span key={`ellipsis-${i}`} className="px-2 text-xs text-slate-400 font-bold">
                  ...
                </span>
              ) : (
                <button
                  key={pg}
                  type="button"
                  onClick={() => setCurrentPage(pg)}
                  className={`min-w-[32px] h-8 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    safePage === pg
                      ? 'bg-[#0b1528] text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {pg}
                </button>
              )
            )}

            <button
              type="button"
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
            >
              Next <FiChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
