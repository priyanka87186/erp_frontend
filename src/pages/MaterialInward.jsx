import React, { useState, useEffect } from 'react';
import { clientAPI, poAPI, inwardAPI } from '../services/api';
import { downloadChallanPDF } from '../services/pdfUtils';

const EMPTY = {
  clientId: '', poId: '', partNo: '', partName: '',
  challanNo: '', date: new Date().toISOString().split('T')[0],
  challanQty: 0, receivedQty: 0, vehicleNo: '', transportName: '', driverName: ''
};

export default function MaterialInward() {
  const [clients,  setClients]  = useState([]);
  const [pos,      setPOs]      = useState([]);
  const [inwards,  setInwards]  = useState([]);
  const [form,     setForm]     = useState(EMPTY);
  const [status,   setStatus]   = useState('');
  const [tab,      setTab]      = useState('form');

  const load = () => inwardAPI.getAll().then(setInwards).catch(console.error);

  useEffect(() => {
    clientAPI.getAll().then(setClients).catch(console.error);
    poAPI.getAll().then(setPOs).catch(console.error);
    load();
  }, []);

  // Auto-fill part when PO selected
  const handlePOChange = e => {
    const po = pos.find(p => p._id === e.target.value);
    const firstItem = po?.items?.[0];
    setForm({
      ...form,
      poId:     e.target.value,
      clientId: po?.clientId?._id || form.clientId,
      partNo:   firstItem?.partNo   || form.partNo,
      partName: firstItem?.partName || form.partName,
    });
  };

  const shortQty = (parseFloat(form.challanQty) || 0) - (parseFloat(form.receivedQty) || 0);

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async e => {
    e.preventDefault();
    setStatus('saving');
    try {
      await inwardAPI.create({ ...form, shortQty });
      setStatus('saved');
      setForm(EMPTY);
      load();
    } catch (err) { setStatus('error'); }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex gap-2">
        {['form', 'history'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === t ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
            {t === 'form' ? 'New Inward' : `Inward Log (${inwards.length})`}
          </button>
        ))}
      </div>

      {tab === 'form' && (
        <div className="card">
          <h2 className="section-head">4. Material Inward (Raw Material Receipt)</h2>

          {status === 'saved'  && <div className="alert-success mb-4">✅ Inward entry saved!</div>}
          {status === 'error'  && <div className="alert-error   mb-4">❌ Error saving entry.</div>}
          {status === 'saving' && <div className="alert-info    mb-4">Saving…</div>}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">

            <div>
              <label className="lbl">Customer *</label>
              <select name="clientId" className="inp bg-white" value={form.clientId} onChange={handleChange} required>
                <option value="">-- Select Customer --</option>
                {clients.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>

            <div>
              <label className="lbl">Link to PO (Optional)</label>
              <select name="poId" className="inp bg-white" value={form.poId} onChange={handlePOChange}>
                <option value="">-- Select PO --</option>
                {pos.filter(p => !form.clientId || p.clientId?._id === form.clientId).map(p => (
                  <option key={p._id} value={p._id}>{p.poNumber}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="lbl">Part No *</label>
              <input name="partNo" className="inp" value={form.partNo} onChange={handleChange} required
                placeholder="e.g. F420110" />
            </div>
            <div>
              <label className="lbl">Part Name</label>
              <input name="partName" className="inp" value={form.partName} onChange={handleChange}
                placeholder="e.g. Forg-01169 Body" />
            </div>

            <div>
              <label className="lbl">Challan No (Doc No) *</label>
              <input name="challanNo" className="inp" value={form.challanNo} onChange={handleChange} required
                placeholder="e.g. J57FN-2526-008328" />
            </div>
            <div>
              <label className="lbl">Date</label>
              <input type="date" name="date" className="inp" value={form.date} onChange={handleChange} />
            </div>

            <div>
              <label className="lbl">Challan Qty</label>
              <input type="number" name="challanQty" className="inp" value={form.challanQty} onChange={handleChange} />
            </div>
            <div>
              <label className="lbl">Received Qty</label>
              <input type="number" name="receivedQty" className="inp" value={form.receivedQty} onChange={handleChange} />
            </div>

            {/* Shortage alert */}
            <div className="md:col-span-2">
              <div className={`p-3 rounded-lg border-l-4 flex justify-between items-center ${
                shortQty > 0 ? 'bg-red-50 border-red-500 text-red-700'
                : shortQty < 0 ? 'bg-yellow-50 border-yellow-500 text-yellow-700'
                : 'bg-emerald-50 border-emerald-500 text-emerald-700'
              }`}>
                <span className="font-bold text-sm">
                  {shortQty > 0 ? '⚠️ Shortage Quantity' : shortQty < 0 ? '⚠️ Excess Received' : '✅ Qty Matches'}
                </span>
                <span className="font-black text-xl font-mono">{Math.abs(shortQty)}</span>
              </div>
            </div>

            <div>
              <label className="lbl">Vehicle No</label>
              <input name="vehicleNo" className="inp" value={form.vehicleNo} onChange={handleChange}
                placeholder="MH-12-UM4..." />
            </div>
            <div>
              <label className="lbl">Transport Name</label>
              <input name="transportName" className="inp" value={form.transportName} onChange={handleChange} />
            </div>
            <div>
              <label className="lbl">Driver Name</label>
              <input name="driverName" className="inp" value={form.driverName} onChange={handleChange} />
            </div>

            <div className="md:col-span-2">
              <button type="submit" className="btn-primary w-full py-3">
                Save Inward Entry
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'history' && (
        <div className="card">
          <h3 className="section-head">Inward Log</h3>
          <div className="overflow-x-auto">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Date</th><th>Challan No</th><th>Customer</th>
                  <th>Part No</th><th>Challan Qty</th><th>Received</th>
                  <th>Short</th><th>Vehicle</th>
                  <th className="text-center">Challan PDF</th>
                </tr>
              </thead>
              <tbody>
                {inwards.length === 0 && (
                  <tr><td colSpan={9} className="text-center py-8 text-slate-400 italic">No inward entries yet.</td></tr>
                )}
                {inwards.map(inv => (
                  <tr key={inv._id}>
                    <td>{new Date(inv.date).toLocaleDateString('en-IN')}</td>
                    <td className="font-mono font-semibold">{inv.challanNo}</td>
                    <td>{inv.clientId?.name || '-'}</td>
                    <td className="font-mono font-bold">{inv.partNo}</td>
                    <td className="text-right">{inv.challanQty}</td>
                    <td className="text-right">{inv.receivedQty}</td>
                    <td className={`text-right font-bold ${inv.shortQty > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                      {inv.shortQty}
                    </td>
                    <td className="text-sm">{inv.vehicleNo || '-'}</td>
                    <td className="text-center">
                      <button
                        onClick={() => downloadChallanPDF(inv, inv.clientId)}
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
