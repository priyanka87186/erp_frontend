import React, { useState, useEffect } from 'react';
import { dashboardAPI, quotationAPI, clientAPI } from '../services/api';
import { downloadQuotationPDF } from '../services/pdfUtils';

const StatCard = ({ label, value, color = 'slate', sub }) => (
  <div className="card flex flex-col gap-1">
    <span className={`text-3xl font-black font-mono text-${color}-700`}>{value}</span>
    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</span>
    {sub && <span className="text-xs text-slate-400">{sub}</span>}
  </div>
);

export default function Dashboard({ setActive }) {
  const [stats,      setStats]      = useState(null);
  const [quotations, setQuotations] = useState([]);
  const [clients,    setClients]    = useState([]);
  const [filters,    setFilters]    = useState({ clientId: '', from: '', to: '' });
  const [loading,    setLoading]    = useState(true);

  useEffect(() => {
    Promise.all([
      dashboardAPI.get(),
      clientAPI.getAll(),
    ]).then(([dash, cls]) => {
      setStats(dash.stats);
      setQuotations(dash.recentQuotations || []);
      setClients(cls);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const applyFilters = async () => {
    try {
      const params = {};
      if (filters.clientId) params.clientId = filters.clientId;
      if (filters.from)     params.from     = filters.from;
      if (filters.to)       params.to       = filters.to;
      const data = await quotationAPI.getAll(params);
      setQuotations(data);
    } catch (e) { console.error(e); }
  };

  const resetFilters = async () => {
    setFilters({ clientId: '', from: '', to: '' });
    try {
      const dash = await dashboardAPI.get();
      setQuotations(dash.recentQuotations || []);
    } catch (e) {}
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-slate-400 font-mono text-sm animate-pulse">Loading dashboard…</div>
    </div>
  );

  return (
    <div className="space-y-6 pb-10">

      {/* ── Stats ── */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Overview</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard label="Clients"        value={stats?.clients || 0}        color="slate" />
          <StatCard label="Quotations"     value={stats?.quotations || 0}     color="blue" />
          <StatCard label="Purchase Orders" value={stats?.purchaseOrders || 0} color="orange" />
          <StatCard label="Inwards"        value={stats?.inwards || 0}        color="purple" />
          <StatCard label="Dispatches"     value={stats?.dispatches || 0}     color="emerald" />
          <StatCard
            label="Total Revenue"
            value={`₹${((stats?.totalRevenue || 0) / 1000).toFixed(1)}K`}
            color="emerald"
          />
        </div>
      </div>

      {/* ── Quick Actions ── */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          {[
            { label: '+ New Client',        key: 'customer' },
            { label: '+ New Quotation',     key: 'quotation' },
            { label: '+ Purchase Order',    key: 'po' },
            { label: '+ Material Inward',   key: 'inward' },
            { label: '+ Dispatch / Invoice',key: 'dispatch' },
            { label: '+ Costing Sheet',     key: 'costing' },
          ].map(a => (
            <button key={a.key} onClick={() => setActive(a.key)} className="btn-primary">
              {a.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Quotations Table with Filters ── */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-head mb-0">Quotations</h3>
          <span className="text-xs text-slate-400 font-mono">{quotations.length} records</span>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-4 p-3 bg-slate-50 rounded-lg border border-slate-100">
          <div className="flex flex-col gap-1">
            <label className="lbl">Client</label>
            <select
              className="inp w-48"
              value={filters.clientId}
              onChange={e => setFilters({ ...filters, clientId: e.target.value })}
            >
              <option value="">All Clients</option>
              {clients.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="lbl">From Date</label>
            <input type="date" className="inp w-36"
              value={filters.from}
              onChange={e => setFilters({ ...filters, from: e.target.value })}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="lbl">To Date</label>
            <input type="date" className="inp w-36"
              value={filters.to}
              onChange={e => setFilters({ ...filters, to: e.target.value })}
            />
          </div>
          <div className="flex items-end gap-2">
            <button onClick={applyFilters} className="btn-primary">Filter</button>
            <button onClick={resetFilters} className="btn-outline">Reset</button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Quote No</th>
                <th>Date</th>
                <th>Client</th>
                <th>Parts</th>
                <th>Grand Total</th>
                <th>Status</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {quotations.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-400 italic">
                    No quotations found. Create your first quotation →
                  </td>
                </tr>
              )}
              {quotations.map(q => (
                <tr key={q._id}>
                  <td className="font-mono font-semibold text-slate-700">{q.quoteNo}</td>
                  <td className="text-slate-500">{new Date(q.date).toLocaleDateString('en-IN')}</td>
                  <td className="font-medium">{q.clientId?.name || '-'}</td>
                  <td className="text-slate-500">{q.items?.length || 0} item(s)</td>
                  <td className="font-mono font-bold text-emerald-700">
                    {q.grandTotal ? `₹${q.grandTotal.toLocaleString('en-IN')}` : '-'}
                  </td>
                  <td>
                    <span className={`badge ${
                      q.status === 'Approved' ? 'badge-green' :
                      q.status === 'Rejected' ? 'badge-red'   : 'badge-yellow'
                    }`}>
                      {q.status}
                    </span>
                  </td>
                  <td className="text-center">
                    <button
                      onClick={() => downloadQuotationPDF(q, q.clientId)}
                      className="text-xs bg-slate-100 hover:bg-orange-100 hover:text-orange-600 text-slate-600 font-semibold px-3 py-1 rounded transition-colors"
                    >
                      ↓ PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
