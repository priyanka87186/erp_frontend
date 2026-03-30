import React, { useState, useEffect } from 'react';
import { clientAPI, inwardAPI, poAPI, dispatchAPI } from '../services/api';
import { downloadInvoicePDF } from '../services/pdfUtils';

function genInvoiceNo() {
  const d = new Date();
  const yr = `${d.getFullYear()-1}-${String(d.getFullYear()).slice(2)}`;
  return `PI/INV/${yr}/${Math.floor(100 + Math.random() * 900)}`;
}

const blankItem = (inward) => ({
  partNo:      inward?.partNo   || '',
  partName:    inward?.partName || inward?.partNo || '',
  hsnCode:     '87084000',
  description: inward?.partName || '',
  qty:         inward?.receivedQty || 0,
  rate:        0,
  amount:      0,
});

export default function Dispatch() {
  const [clients,   setClients]   = useState([]);
  const [inwards,   setInwards]   = useState([]);
  const [pos,       setPOs]       = useState([]);
  const [dispatches,setDispatches]= useState([]);
  const [tab,       setTab]       = useState('form');

  const [selectedInward, setSelectedInward] = useState(null);
  const [form, setForm] = useState({
    invoiceNo:   genInvoiceNo(),
    clientId:    '',
    inwardId:    '',
    poId:        '',
    date:        new Date().toISOString().split('T')[0],
    challanNo:   '',
    challanDate: '',
    vehicleNo:   '',
    transport:   '',
    driverName:  '',
    isInterState: false,
    bankName:    'Janaseva Sahkari Bank',
    accountNo:   '26021000109',
    ifsc:        'JANA0000026',
  });
  const [items, setItems] = useState([blankItem()]);
  const [status, setStatus] = useState('');

  const load = () => dispatchAPI.getAll().then(setDispatches).catch(console.error);

  useEffect(() => {
    clientAPI.getAll().then(setClients).catch(console.error);
    inwardAPI.getAll().then(setInwards).catch(console.error);
    poAPI.getAll().then(setPOs).catch(console.error);
    load();
  }, []);

  const handleInwardChange = e => {
    const inv = inwards.find(i => i._id === e.target.value);
    setSelectedInward(inv);
    const client = inv?.clientId;
    setForm({
      ...form,
      inwardId:    e.target.value,
      clientId:    client?._id || client || '',
      challanNo:   inv?.challanNo   || '',
      vehicleNo:   inv?.vehicleNo   || '',
      transport:   inv?.transportName || '',
      isInterState: client?.state !== 'Maharashtra',
    });
    setItems([blankItem(inv)]);
  };

  const setItemField = (i, f, v) => {
    const next = [...items];
    next[i][f] = v;
    if (f === 'qty' || f === 'rate') {
      next[i].amount = (parseFloat(next[i].qty || 0) * parseFloat(next[i].rate || 0)).toFixed(2);
    }
    setItems(next);
  };

  // Totals
  const taxableValue = items.reduce((s, it) => s + (parseFloat(it.amount) || 0), 0);
  const cgst  = !form.isInterState ? taxableValue * 0.09 : 0;
  const sgst  = !form.isInterState ? taxableValue * 0.09 : 0;
  const igst  = form.isInterState  ? taxableValue * 0.18 : 0;
  const grand = taxableValue + cgst + sgst + igst;

  const handleSubmit = async e => {
    e.preventDefault();
    setStatus('saving');
    try {
      const payload = {
        ...form,
        items: items.map(it => ({ ...it, amount: parseFloat(it.amount) })),
        taxableValue: parseFloat(taxableValue.toFixed(2)),
        cgst:  parseFloat(cgst.toFixed(2)),
        sgst:  parseFloat(sgst.toFixed(2)),
        igst:  parseFloat(igst.toFixed(2)),
        grandTotal: Math.round(grand),
      };
      const saved = await dispatchAPI.create(payload);
      setStatus('saved');
      setDispatches(prev => [{ ...saved, clientId: clients.find(c => c._id === form.clientId) }, ...prev]);
      setForm({ ...form, invoiceNo: genInvoiceNo(), inwardId: '', challanNo: '', vehicleNo: '' });
      setItems([blankItem()]);
      setSelectedInward(null);
    } catch (err) { setStatus('error'); }
  };

  const selectedClient = clients.find(c => c._id === form.clientId) || selectedInward?.clientId;

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex gap-2">
        {['form','history'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === t ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
            {t === 'form' ? 'New Dispatch' : `Invoice History (${dispatches.length})`}
          </button>
        ))}
      </div>

      {tab === 'form' && (
        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Invoice header card */}
          <div className="card">
            <div className="flex justify-between items-start border-b border-slate-100 pb-4 mb-5">
              <div>
                <h2 className="text-xl font-black text-slate-800 italic tracking-tight">TAX INVOICE</h2>
                <p className="text-xs text-slate-400 mt-0.5">5. Dispatch Entry</p>
              </div>
              <div className="text-right text-sm">
                <p className="font-bold text-slate-800">{selectedClient?.name || 'Customer Name'}</p>
                <p className="text-xs text-slate-500">{selectedClient?.address}</p>
                <p className="text-xs font-mono mt-1">GSTIN: {selectedClient?.gstNo || 'N/A'}</p>
              </div>
            </div>

            {status === 'saved'  && <div className="alert-success mb-4">✅ Invoice saved!</div>}
            {status === 'error'  && <div className="alert-error   mb-4">❌ Error saving invoice.</div>}
            {status === 'saving' && <div className="alert-info    mb-4">Saving…</div>}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="lbl">Invoice No</label>
                <input className="inp font-mono" value={form.invoiceNo}
                  onChange={e => setForm({ ...form, invoiceNo: e.target.value })} required />
              </div>
              <div>
                <label className="lbl">Invoice Date</label>
                <input type="date" className="inp" value={form.date}
                  onChange={e => setForm({ ...form, date: e.target.value })} />
              </div>
              <div>
                <label className="lbl">Link Inward Challan</label>
                <select className="inp bg-white" value={form.inwardId} onChange={handleInwardChange}>
                  <option value="">-- Select Inward --</option>
                  {inwards.map(inv => (
                    <option key={inv._id} value={inv._id}>
                      {inv.challanNo} — {inv.clientId?.name || 'N/A'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="lbl">Challan No</label>
                <input className="inp" value={form.challanNo}
                  onChange={e => setForm({ ...form, challanNo: e.target.value })} />
              </div>
              <div>
                <label className="lbl">Challan Date</label>
                <input type="date" className="inp" value={form.challanDate}
                  onChange={e => setForm({ ...form, challanDate: e.target.value })} />
              </div>
              <div>
                <label className="lbl">Link PO</label>
                <select className="inp bg-white" value={form.poId}
                  onChange={e => setForm({ ...form, poId: e.target.value })}>
                  <option value="">-- Select PO --</option>
                  {pos.map(p => <option key={p._id} value={p._id}>{p.poNumber}</option>)}
                </select>
              </div>

              <div>
                <label className="lbl">Vehicle No</label>
                <input className="inp" value={form.vehicleNo}
                  onChange={e => setForm({ ...form, vehicleNo: e.target.value })}
                  placeholder="MH-12-UM4..." />
              </div>
              <div>
                <label className="lbl">Transport</label>
                <input className="inp" value={form.transport}
                  onChange={e => setForm({ ...form, transport: e.target.value })} />
              </div>
              <div>
                <label className="lbl">Driver Name</label>
                <input className="inp" value={form.driverName}
                  onChange={e => setForm({ ...form, driverName: e.target.value })} />
              </div>

              <div className="flex items-center gap-2 mt-2">
                <input type="checkbox" id="interstate" checked={form.isInterState}
                  onChange={e => setForm({ ...form, isInterState: e.target.checked })}
                  className="w-4 h-4 accent-orange-500" />
                <label htmlFor="interstate" className="text-sm font-semibold text-slate-600">
                  Inter-State (IGST 18%)
                </label>
              </div>
            </div>
          </div>

          {/* Items */}
          <div className="card">
            <h3 className="section-head">Items</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse mb-3">
                <thead>
                  <tr className="bg-slate-800 text-white text-xs">
                    <th className="p-2 text-left">Part No</th>
                    <th className="p-2 text-left">Description</th>
                    <th className="p-2 text-left">HSN</th>
                    <th className="p-2 text-right w-20">Qty</th>
                    <th className="p-2 text-right w-24">Rate (₹)</th>
                    <th className="p-2 text-right w-24">Amount</th>
                    <th className="p-2 w-8"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it, i) => (
                    <tr key={i} className="border-b border-slate-100">
                      <td className="p-1">
                        <input className="inp text-xs py-1.5" value={it.partNo}
                          onChange={e => setItemField(i, 'partNo', e.target.value)} />
                      </td>
                      <td className="p-1">
                        <input className="inp text-xs py-1.5" value={it.description}
                          onChange={e => setItemField(i, 'description', e.target.value)} />
                      </td>
                      <td className="p-1">
                        <input className="inp text-xs py-1.5 w-24" value={it.hsnCode}
                          onChange={e => setItemField(i, 'hsnCode', e.target.value)} />
                      </td>
                      <td className="p-1">
                        <input type="number" className="inp text-xs py-1.5 text-right" value={it.qty}
                          onChange={e => setItemField(i, 'qty', e.target.value)} />
                      </td>
                      <td className="p-1">
                        <input type="number" className="inp text-xs py-1.5 text-right" value={it.rate}
                          onChange={e => setItemField(i, 'rate', e.target.value)} />
                      </td>
                      <td className="p-1 text-right font-mono font-bold text-emerald-700 pr-2">
                        ₹{parseFloat(it.amount || 0).toFixed(2)}
                      </td>
                      <td className="p-1 text-center">
                        <button onClick={() => setItems(items.filter((_, idx) => idx !== i))}
                          className="text-red-400 hover:text-red-600 text-xs">✕</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button type="button" onClick={() => setItems([...items, blankItem()])}
              className="text-xs text-blue-600 hover:text-blue-700 font-semibold hover:underline">
              + Add Line Item
            </button>
          </div>

          {/* Totals + Bank */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="card">
              <h3 className="section-head">Bank Details</h3>
              <div className="space-y-2 text-sm text-slate-600">
                <div className="flex justify-between"><span className="font-semibold">Bank:</span><span>Janaseva Sahkari Bank</span></div>
                <div className="flex justify-between"><span className="font-semibold">A/c No:</span><span className="font-mono">26021000109</span></div>
                <div className="flex justify-between"><span className="font-semibold">IFSC:</span><span className="font-mono">JANA0000026</span></div>
                <div className="flex justify-between"><span className="font-semibold">Branch:</span><span>Kharadi</span></div>
              </div>
            </div>

            <div className="card">
              <h3 className="section-head">Summary</h3>
              <div className="space-y-2 text-sm font-mono">
                <div className="flex justify-between"><span className="text-slate-500">Taxable Value</span><span>₹{taxableValue.toFixed(2)}</span></div>
                {!form.isInterState ? (<>
                  <div className="flex justify-between text-slate-400"><span>C GST - 9%</span><span>₹{cgst.toFixed(2)}</span></div>
                  <div className="flex justify-between text-slate-400"><span>S GST - 9%</span><span>₹{sgst.toFixed(2)}</span></div>
                </>) : (
                  <div className="flex justify-between text-slate-400"><span>IGST - 18%</span><span>₹{igst.toFixed(2)}</span></div>
                )}
                <div className="flex justify-between font-bold text-lg text-emerald-700 border-t border-slate-200 pt-2">
                  <span>GRAND TOTAL</span><span>₹{Math.round(grand).toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>

          <button type="submit" className="btn-success w-full py-3 text-base">
            💾 Save & Generate Invoice
          </button>
        </form>
      )}

      {tab === 'history' && (
        <div className="card">
          <h3 className="section-head">Invoice History</h3>
          <div className="overflow-x-auto">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Invoice No</th><th>Date</th><th>Customer</th>
                  <th>Challan No</th><th>Vehicle</th>
                  <th className="text-right">Grand Total</th>
                  <th className="text-center">Invoice PDF</th>
                </tr>
              </thead>
              <tbody>
                {dispatches.length === 0 && (
                  <tr><td colSpan={7} className="text-center py-8 text-slate-400 italic">No dispatches yet.</td></tr>
                )}
                {dispatches.map(d => (
                  <tr key={d._id}>
                    <td className="font-mono font-semibold">{d.invoiceNo}</td>
                    <td>{new Date(d.date).toLocaleDateString('en-IN')}</td>
                    <td>{d.clientId?.name || '-'}</td>
                    <td className="font-mono text-sm">{d.challanNo || '-'}</td>
                    <td>{d.vehicleNo || '-'}</td>
                    <td className="text-right font-mono font-bold text-emerald-700">
                      ₹{(d.grandTotal || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="text-center">
                      <button
                        onClick={() => downloadInvoicePDF(d, d.clientId)}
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
