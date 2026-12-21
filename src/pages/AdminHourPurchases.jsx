import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FiCheckCircle, FiXCircle, FiClock, FiFileText, FiExternalLink, FiAlertCircle } from 'react-icons/fi';
import { BsBank } from 'react-icons/bs';
import { useSocket } from '../context/SocketContext';
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from '../utils/dateFormat';

export default function AdminHourPurchases() {
  const socket = useSocket();
  const [activeCategory, setActiveCategory] = useState('hours'); // 'hours' | 'invoices'
  const [hourRequests, setHourRequests] = useState([]);
  const [invoiceRequests, setInvoiceRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [processingId, setProcessingId] = useState(null);
  const [confirming, setConfirming] = useState(null); // { id, action }
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchAllRequests = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}`, 'x-auth-token': token };
      const [hoursRes, invoicesRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_URL}/admin/hour-purchases`, { headers }),
        fetch(`${import.meta.env.VITE_API_URL}/admin/invoice-payments`, { headers })
      ]);

      if (hoursRes.ok) {
        setHourRequests(await hoursRes.json());
      }
      if (invoicesRes.ok) {
        setInvoiceRequests(await invoicesRes.json());
      }
    } catch (err) {
      console.error('Error fetching bank transfer requests:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllRequests();

    if (socket) {
      socket.on('hoursPurchaseUpdated', fetchAllRequests);
      socket.on('invoicePaymentUpdated', fetchAllRequests);
      return () => {
        socket.off('hoursPurchaseUpdated', fetchAllRequests);
        socket.off('invoicePaymentUpdated', fetchAllRequests);
      };
    }
  }, [fetchAllRequests, socket]);

  const handleAction = async (id, action) => {
    const endpoint = activeCategory === 'hours'
      ? `${import.meta.env.VITE_API_URL}/admin/hour-purchases/${id}`
      : `${import.meta.env.VITE_API_URL}/admin/invoice-payments/${id}`;

    try {
      setProcessingId(id);
      const token = localStorage.getItem('token');
      const res = await fetch(endpoint, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'x-auth-token': token
        },
        body: JSON.stringify({ action })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message || `Request ${action === 'approve' ? 'approved' : 'rejected'} successfully`);
        setConfirming(null);
        fetchAllRequests();
      } else {
        showToast(data.message || 'Failed to process request', 'error');
      }
    } catch (err) {
      console.error('Error processing bank transfer request:', err);
      showToast('Network error while processing request', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const baseUrl = import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '');
  const requests = activeCategory === 'hours' ? hourRequests : invoiceRequests;
  const pendingHoursCount = hourRequests.filter(r => r.status === 'pending').length;
  const pendingInvoicesCount = invoiceRequests.filter(r => r.status === 'pending').length;

  const pendingCount = requests.filter(r => r.status === 'pending').length;
  const approvedCount = requests.filter(r => r.status === 'completed').length;
  const rejectedCount = requests.filter(r => r.status === 'rejected').length;

  const filteredRequests = requests.filter(r => filter === 'all' || r.status === filter);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#3b82f6]"></div>
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto pb-12 font-sans relative">
      {toast && (
        <div className="fixed top-8 right-8 z-50">
          <div className={`flex items-center gap-2 px-5 py-3 rounded-xl shadow-lg border text-sm font-semibold ${
            toast.type === 'error' ? 'bg-red-50 text-red-800 border-red-200' : 'bg-gray-900 text-white border-gray-800'
          }`}>
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">Bank Transfer Verifications</h1>
          <p className="text-gray-500 text-sm">Verify customer bank transfer receipts for CAD hour purchases and project invoice payments.</p>
        </div>
      </div>

      {/* Category Switcher */}
      <div className="flex border-b border-gray-200 mb-8 gap-6">
        <button
          onClick={() => { setActiveCategory('hours'); setConfirming(null); setFilter('pending'); }}
          className={`pb-3 text-sm font-bold transition-colors relative flex items-center gap-2 ${
            activeCategory === 'hours' ? 'text-blue-600' : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          <span>CAD Hour Purchases</span>
          {pendingHoursCount > 0 && (
            <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-800 rounded-full">
              {pendingHoursCount}
            </span>
          )}
          {activeCategory === 'hours' && <div className="absolute bottom-0 left-0 w-full h-[3px] bg-blue-600 rounded-t-md"></div>}
        </button>

        <button
          onClick={() => { setActiveCategory('invoices'); setConfirming(null); setFilter('pending'); }}
          className={`pb-3 text-sm font-bold transition-colors relative flex items-center gap-2 ${
            activeCategory === 'invoices' ? 'text-blue-600' : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          <span>Invoice Payments</span>
          {pendingInvoicesCount > 0 && (
            <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-800 rounded-full">
              {pendingInvoicesCount}
            </span>
          )}
          {activeCategory === 'invoices' && <div className="absolute bottom-0 left-0 w-full h-[3px] bg-blue-600 rounded-t-md"></div>}
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl p-5 border border-yellow-400 shadow-sm">
          <h3 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Pending Verification</h3>
          <div className="text-3xl font-bold text-gray-900">{pendingCount}</div>
          <p className="text-xs text-gray-400 mt-1">Awaiting receipt verification</p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-green-400 shadow-sm">
          <h3 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">
            {activeCategory === 'hours' ? 'Approved & Credited' : 'Verified & Paid'}
          </h3>
          <div className="text-3xl font-bold text-gray-900">{approvedCount}</div>
          <p className="text-xs text-gray-400 mt-1">
            {activeCategory === 'hours' ? 'Hours added to customer balance' : 'Invoices marked as paid'}
          </p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-red-400 shadow-sm">
          <h3 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Rejected</h3>
          <div className="text-3xl font-bold text-gray-900">{rejectedCount}</div>
          <p className="text-xs text-gray-400 mt-1">Declined transfer proofs</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 mb-6 bg-white p-2 rounded-xl shadow-sm border border-gray-100 w-fit">
        {[
          { key: 'pending', label: `Pending (${pendingCount})` },
          { key: 'completed', label: `Approved (${approvedCount})` },
          { key: 'rejected', label: `Rejected (${rejectedCount})` },
          { key: 'all', label: `All (${requests.length})` }
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              filter === tab.key ? 'bg-blue-50 text-blue-600' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="border-b border-gray-100 bg-white">
                <th className="py-4 px-6 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Customer</th>
                <th className="py-4 px-6 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  {activeCategory === 'hours' ? 'Hours & Amount' : 'Projects & Amount'}
                </th>
                <th className="py-4 px-6 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Bank Account</th>
                <th className="py-4 px-6 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Transfer Proof</th>
                <th className="py-4 px-6 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Status</th>
                <th className="py-4 px-6 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredRequests.map((reqItem) => {
                const customer = reqItem.userId;
                const customerName = customer ? `${customer.firstName} ${customer.lastName}` : 'Unknown Customer';
                const isConfirmingThis = confirming?.id === reqItem._id;
                const projectsList = Array.isArray(reqItem.projectIds) ? reqItem.projectIds : [];

                return (
                  <tr key={reqItem._id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-4 px-6">
                      {customer ? (
                        <Link to={`/admin/customers/${customer._id}`} className="text-sm font-bold text-gray-900 hover:text-blue-600">
                          {customerName}
                        </Link>
                      ) : (
                        <span className="text-sm font-bold text-gray-900">{customerName}</span>
                      )}
                      <div className="text-xs text-gray-500">{customer?.email || 'N/A'}</div>
                      <div className="text-[11px] text-gray-400 mt-0.5">
                        Submitted: {formatDateTimeDDMMYYYY(reqItem.createdAt)}
                      </div>
                    </td>

                    <td className="py-4 px-6">
                      {activeCategory === 'hours' ? (
                        <div className="text-sm font-bold text-gray-900">{reqItem.hours} CAD Hr{reqItem.hours > 1 ? 's' : ''}</div>
                      ) : (
                        <div className="text-xs font-bold text-gray-900 space-y-0.5">
                          {projectsList.length > 0 ? projectsList.map(p => (
                            <div key={p._id}>
                              <Link to={`/admin/quotes/${p._id}`} className="hover:text-blue-600">{p.title}</Link>
                            </div>
                          )) : <span>Project Invoice</span>}
                        </div>
                      )}
                      <div className="text-xs font-semibold text-emerald-700 mt-0.5">${Number(reqItem.amount || 0).toFixed(2)} USD</div>
                    </td>

                    <td className="py-4 px-6">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-gray-100 text-gray-700 text-xs font-bold">
                        <BsBank size={12} /> {reqItem.bankCurrency || 'USD'}
                      </span>
                    </td>

                    <td className="py-4 px-6">
                      {reqItem.receiptFile?.filename ? (
                        <a
                          href={`${baseUrl}/uploads/${reqItem.receiptFile.filename}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100"
                        >
                          <FiFileText size={13} />
                          <span className="truncate max-w-[160px]">{reqItem.receiptFile.originalname}</span>
                          <FiExternalLink size={12} />
                        </a>
                      ) : (
                        <span className="text-xs text-gray-400 italic">No receipt</span>
                      )}
                    </td>

                    <td className="py-4 px-6">
                      {reqItem.status === 'pending' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-yellow-50 text-yellow-700 text-xs font-bold border border-yellow-200">
                          <FiClock size={12} /> Pending
                        </span>
                      ) : reqItem.status === 'completed' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                          <FiCheckCircle size={12} /> Approved
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-xs font-bold border border-red-200">
                          <FiXCircle size={12} /> Rejected
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-6 text-right">
                      {reqItem.status === 'pending' ? (
                        isConfirmingThis ? (
                          <div className="inline-flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg p-1.5">
                            <span className="text-[11px] font-bold text-gray-700 flex items-center gap-1 px-1">
                              <FiAlertCircle className={confirming.action === 'approve' ? 'text-emerald-600' : 'text-red-500'} />
                              {confirming.action === 'approve'
                                ? (activeCategory === 'hours' ? `Credit ${reqItem.hours} hrs?` : 'Mark Paid?')
                                : 'Reject?'}
                            </span>
                            <button
                              onClick={() => handleAction(reqItem._id, confirming.action)}
                              disabled={processingId === reqItem._id}
                              className={`px-2.5 py-1 rounded text-xs font-bold text-white ${
                                confirming.action === 'approve'
                                  ? 'bg-emerald-600 hover:bg-emerald-700'
                                  : 'bg-red-600 hover:bg-red-700'
                              }`}
                            >
                              {processingId === reqItem._id ? '...' : 'Yes'}
                            </button>
                            <button
                              onClick={() => setConfirming(null)}
                              disabled={processingId === reqItem._id}
                              className="px-2.5 py-1 rounded text-xs font-semibold bg-white border border-gray-300 text-gray-700 hover:bg-gray-100"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => setConfirming({ id: reqItem._id, action: 'approve' })}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
                            >
                              {activeCategory === 'hours' ? 'Approve & Credit' : 'Approve & Mark Paid'}
                            </button>
                            <button
                              onClick={() => setConfirming({ id: reqItem._id, action: 'reject' })}
                              className="bg-white hover:bg-red-50 text-red-600 border border-red-300 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
                            >
                              Reject
                            </button>
                          </div>
                        )
                      ) : (
                        <span className="text-xs text-gray-400">
                          {reqItem.reviewedAt ? formatDateDDMMYYYY(reqItem.reviewedAt) : 'Processed'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredRequests.length === 0 && (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-gray-500 text-sm">
                    No bank transfer requests found in this category.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
