import React, { useState, useEffect } from 'react';
import { clientAPI, quotationAPI, poAPI } from '../services/api';
import { downloadPOPDF } from '../services/pdfUtils';

export default function PurchaseOrder() {
  const [clients,    setClients]    = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [pos,        setPOs]        = useState([]);
  const [tab,        setTab]        = useState('form');

  const [selectedClientId, setSelectedClientId] = useState('');
  const [form, setForm] = useState({
    poNumber: '',
    poDate:   new Date().toISOString().split('T')[0],
    quotationId: '',
    location: '',
    items: [],
  });
  const [status, setStatus] = useState('');

  useEffect(() => {
    clientAPI.getAll().then(setClients).catch(console.error);
    poAPI.getAll().then(setPOs).catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedClientId) { setQuotations([]); return; }
    quotationAPI.getAll({ clientId: selectedClientId }).then(setQuotations).catch(console.error);
  }, [selectedClientId]);

  const handleQuoteChange = e => {
    const q = quotations.find(q => q._id === e.target.value);
    setForm({ ...form, quotationId: e.target.value, items: q ? (q.items || []) : [] });
  };

  const handleSubmit = async e => {
    e.preventDefault();
    if (!form.poNumber || !form.quotationId) {
      alert('Enter PO Number and select a Quotation.'); return;
    }
    setStatus('saving');
    try {
      const saved = await poAPI.create({ ...form, clientId: selectedClientId });
      setStatus('saved');
      const client = clients.find(c => c._id === selectedClientId);
      const quote  = quotations.find(q => q._id === form.quotationId);
      setPOs(prev => [{ ...saved, clientId: client, quotationId: quote }, ...prev]);
      setForm({ poNumber: '', poDate: new Date().toISOString().split('T')[0], quotationId: '', location: '', items: [] });
      setSelectedClientId('');
    } catch (e) { setStatus('error'); }
  };

  const selectedClient = clients.find(c => c._id === selectedClientId);
  const selectedQuote  = quotations.find(q => q._id === form.quotationId);

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex gap-2">
        {['form','history'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === t ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
            {t === 'form' ? 'New PO' : `History (${pos.length})`}
          </button>
        ))}
      </div>

      {tab === 'form' && (
        <div className="card">
          <div className="bg-slate-900 -m-6 mb-6 p-5 rounded-t-xl">
            <h2 className="text-white font-bold text-lg">3. Purchase Order Entry</h2>
            <p className="text-slate-400 text-xs mt-0.5">Link customer PO with an approved Quotation</p>
          </div>

          {status === 'saved'  && <div className="alert-success mb-4">✅ Purchase Order saved!</div>}
          {status === 'error'  && <div className="alert-error   mb-4">❌ Error saving PO.</div>}
          {status === 'saving' && <div className="alert-info    mb-4">Saving…</div>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="lbl">Customer *</label>
                <select className="inp bg-white" value={selectedClientId}
                  onChange={e => { setSelectedClientId(e.target.value); setForm({ ...form, quotationId: '', items: [] }); }} required>
                  <option value="">-- Select Customer --</option>
                  {clients.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="lbl">Link Quotation *</label>
                <select className="inp bg-white" value={form.quotationId}
                  onChange={handleQuoteChange} disabled={!selectedClientId} required>
                  <option value="">{!selectedClientId ? 'Select customer first' : '-- Select Quotation --'}</option>
                  {quotations.map(q => <option key={q._id} value={q._id}>{q.quoteNo} ({q.items?.length || 0} parts)</option>)}
                </select>
              </div>
              <div>
                <label className="lbl">PO Number *</label>
                <input className="inp" placeholder="e.g. TPOOJ2324000093"
                  value={form.poNumber} onChange={e => setForm({ ...form, poNumber: e.target.value })} required />
              </div>
              <div>
                <label className="lbl">PO Date *</label>
                <input type="date" className="inp"
                  value={form.poDate} onChange={e => setForm({ ...form, poDate: e.target.value })} required />
              </div>
              <div>
                <label className="lbl">Location</label>
                <input className="inp" placeholder="e.g. Pune"
                  value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
              </div>
            </div>

            {/* Parts from quotation */}
            <div>
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 border-l-4 border-orange-400 pl-3">
                Parts & Rates (from Quotation)
              </h3>
              <div className="overflow-hidden border border-slate-100 rounded-xl">
                <table className="erp-table">
                  <thead>
                    <tr><th>Sr.</th><th>Part No</th><th>Description</th><th>HSN</th><th className="text-right">Rate (₹)</th></tr>
                  </thead>
                  <tbody>
                    {form.items.length === 0 && (
                      <tr><td colSpan={5} className="text-center py-6 text-slate-400 italic text-sm">
                        Select a quotation to auto-fill parts.
                      </td></tr>
                    )}
                    {form.items.map((it, i) => (
                      <tr key={i}>
                        <td className="text-slate-400 font-bold">{i + 1}</td>
                        <td className="font-mono font-bold text-slate-700">{it.partNo}</td>
                        <td className="text-slate-500">{it.partName}</td>
                        <td className="font-mono text-xs">{it.hsnCode}</td>
                        <td className="text-right font-bold font-mono text-orange-600">₹{parseFloat(it.unitRate || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-slate-100">
              <p className="text-xs text-slate-400 italic">
                Saving this PO authorizes material inward for the parts listed above.
              </p>
              <button type="submit" className="btn-success px-10 py-3 text-base">
                Save Purchase Order
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'history' && (
        <div className="card">
          <h3 className="section-head">PO History</h3>
          <div className="overflow-x-auto">
            <table className="erp-table">
              <thead>
                <tr><th>PO No</th><th>Date</th><th>Customer</th><th>Quotation</th><th>Status</th><th className="text-center">PDF</th></tr>
              </thead>
              <tbody>
                {pos.length === 0 && (
                  <tr><td colSpan={6} className="text-center py-8 text-slate-400 italic">No purchase orders yet.</td></tr>
                )}
                {pos.map(po => (
                  <tr key={po._id}>
                    <td className="font-mono font-semibold">{po.poNumber}</td>
                    <td>{new Date(po.poDate).toLocaleDateString('en-IN')}</td>
                    <td>{po.clientId?.name || '-'}</td>
                    <td className="font-mono text-sm">{po.quotationId?.quoteNo || '-'}</td>
                    <td>
                      <span className={`badge ${po.status === 'Open' ? 'badge-green' : po.status === 'Closed' ? 'badge-blue' : 'badge-red'}`}>
                        {po.status}
                      </span>
                    </td>
                    <td className="text-center">
                      <button
                        onClick={() => downloadPOPDF(po, po.clientId, po.quotationId)}
                        className="text-xs bg-slate-100 hover:bg-orange-100 hover:text-orange-600 text-slate-600 font-semibold px-3 py-1 rounded transition-colors">
                        ↓ PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
