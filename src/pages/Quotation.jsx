import React, { useState, useEffect } from 'react';
import { clientAPI, quotationAPI, costingAPI } from '../services/api';
import { downloadQuotationPDF } from '../services/pdfUtils';

const blankItem = () => ({ partNo: '', partName: '', hsnCode: '87084000', unitRate: 0, qty: 1 });
const blankOp   = () => ({ name: '', ratePerHour: 0, timeInSec: 0, amount: 0 });

function genQuoteNo() {
  const yr = new Date().getFullYear();
  const rnd = Math.floor(1000 + Math.random() * 9000);
  return `PI/QTN/${yr}/${rnd}`;
}

export default function Quotation() {
  const [clients,    setClients]    = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [tab,        setTab]        = useState('form'); // form | history

  // Form state
  const [form,       setForm]       = useState({ quoteNo: genQuoteNo(), clientId: '', notes: '', kindAttn: '' });
  const [items,      setItems]      = useState([blankItem()]);
  const [operations, setOperations] = useState([blankOp()]);
  const [material,   setMaterial]   = useState({ inputWeight: 0, finishWeight: 0, scrapRate: 0 });
  const [profitPct,  setProfitPct]  = useState(10);
  const [calc,       setCalc]       = useState(null);
  const [status,     setStatus]     = useState('');

  useEffect(() => {
    clientAPI.getAll().then(setClients).catch(console.error);
    quotationAPI.getAll().then(setQuotations).catch(console.error);
  }, []);

  // ── Item helpers ──
  const setItemField = (i, f, v) => {
    const next = [...items]; next[i][f] = v; setItems(next);
  };
  const addItem    = () => setItems([...items, blankItem()]);
  const removeItem = (i) => setItems(items.filter((_, idx) => idx !== i));

  // ── Operation helpers ──
  const setOpField = (i, f, v) => {
    const next = [...operations];
    next[i][f] = v;
    next[i].amount = ((next[i].ratePerHour / 3600) * next[i].timeInSec).toFixed(2);
    setOperations(next);
  };
  const addOp    = () => setOperations([...operations, blankOp()]);
  const removeOp = (i) => setOperations(operations.filter((_, idx) => idx !== i));

  // ── Calculate ──
  const handleCalculate = async () => {
    try {
      const client = clients.find(c => c._id === form.clientId);
      const isInterState = client?.state !== 'Maharashtra';
      const result = await costingAPI.calculate({ operations, material, profitPercent: profitPct, isInterState });
      setCalc(result);
    } catch (e) { alert('Calculation failed. Check backend.'); }
  };

  // ── Save ──
  const handleSave = async () => {
    if (!form.clientId) { alert('Select a customer first.'); return; }
    setStatus('saving');
    try {
      const payload = {
        ...form,
        items,
        operations: calc?.processedOps || operations,
        material,
        profitPercent: profitPct,
        taxableValue: calc?.taxableValue,
        cgst:         calc?.cgst,
        sgst:         calc?.sgst,
        igst:         calc?.igst,
        grandTotal:   calc?.grandTotal,
      };
      const saved = await quotationAPI.create(payload);
      setStatus('saved');
      setQuotations(prev => [{ ...saved, clientId: clients.find(c => c._id === form.clientId) }, ...prev]);
      setForm({ quoteNo: genQuoteNo(), clientId: '', notes: '', kindAttn: '' });
      setItems([blankItem()]);
      setOperations([blankOp()]);
      setCalc(null);
    } catch (e) { setStatus('error'); }
  };

  const selectedClient = clients.find(c => c._id === form.clientId);

  return (
    <div className="max-w-6xl mx-auto space-y-5">

      {/* ── Tabs ── */}
      <div className="flex gap-2">
        <button onClick={() => setTab('form')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === 'form' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
          New Quotation
        </button>
        <button onClick={() => setTab('history')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === 'history' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
          History ({quotations.length})
        </button>
      </div>

      {/* ══ FORM TAB ══ */}
      {tab === 'form' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

          {/* Left: form */}
          <div className="lg:col-span-2 space-y-4">

            {/* Header */}
            <div className="card">
              <h2 className="section-head">2. New Quotation</h2>

              {status === 'saved'  && <div className="alert-success mb-3">✅ Quotation saved!</div>}
              {status === 'error'  && <div className="alert-error   mb-3">❌ Save failed.</div>}
              {status === 'saving' && <div className="alert-info    mb-3">Saving…</div>}

              <div className="space-y-3">
                <div>
                  <label className="lbl">Quote No</label>
                  <input className="inp font-mono" value={form.quoteNo}
                    onChange={e => setForm({ ...form, quoteNo: e.target.value })} />
                </div>
                <div>
                  <label className="lbl">Customer *</label>
                  <select className="inp bg-white" value={form.clientId}
                    onChange={e => setForm({ ...form, clientId: e.target.value })}>
                    <option value="">-- Select Customer --</option>
                    {clients.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="lbl">Notes</label>
                  <textarea className="inp" rows={2} value={form.notes}
                    onChange={e => setForm({ ...form, notes: e.target.value })}
                    placeholder="Optional notes…" />
                </div>

                <div>
                  <label className="lbl">Kind Attn.</label>
                  <textarea className="inp" rows={ 1 } value={form.kindAttn}
                    onChange={e => setForm({ ...form, kindAttn: e.target.value })} />
                </div>
              </div>
            </div>

            {/* Parts */}
            <div className="card">
              <h3 className="section-head">Parts / Items</h3>
              {items.map((it, i) => (
                <div key={i} className="p-3 bg-slate-50 rounded-lg mb-3 border border-slate-100 relative">
                  <button onClick={() => removeItem(i)}
                    className="absolute top-2 right-2 text-red-400 hover:text-red-600 font-bold text-xs">✕</button>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <label className="lbl">Part No</label>
                      <input className="inp text-xs" value={it.partNo}
                        onChange={e => setItemField(i, 'partNo', e.target.value)} />
                    </div>
                    <div>
                      <label className="lbl">HSN Code</label>
                      <input className="inp text-xs" value={it.hsnCode}
                        onChange={e => setItemField(i, 'hsnCode', e.target.value)} />
                    </div>
                    <div className="col-span-2">
                      <label className="lbl">Description</label>
                      <input className="inp text-xs" value={it.partName}
                        onChange={e => setItemField(i, 'partName', e.target.value)} />
                    </div>
                    <div>
                      <label className="lbl">Unit Rate (₹)</label>
                      <input type="number" className="inp text-xs font-mono" value={it.unitRate}
                        onChange={e => setItemField(i, 'unitRate', e.target.value)} />
                    </div>
                    <div>
                      <label className="lbl">Qty</label>
                      <input type="number" className="inp text-xs" value={it.qty}
                        onChange={e => setItemField(i, 'qty', e.target.value)} />
                    </div>
                  </div>
                </div>
              ))}
              <button onClick={addItem}
                className="w-full border-2 border-dashed border-slate-200 hover:border-orange-300 text-slate-500 hover:text-orange-500 py-2 rounded-lg text-sm font-semibold transition-colors">
                + Add Part
              </button>
            </div>

            {/* Operations */}
            <div className="card">
              <h3 className="section-head">Operation Costing</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse mb-2">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-200 p-2 text-left">Operation</th>
                      <th className="border border-slate-200 p-2">Rate/Hr</th>
                      <th className="border border-slate-200 p-2">Sec</th>
                      <th className="border border-slate-200 p-2">Amt</th>
                      <th className="border border-slate-200 p-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {operations.map((op, i) => (
                      <tr key={i}>
                        <td className="border border-slate-200 p-1">
                          <input className="w-full p-1 text-xs outline-none bg-transparent"
                            placeholder="e.g. CNC Turning"
                            value={op.name} onChange={e => setOpField(i, 'name', e.target.value)} />
                        </td>
                        <td className="border border-slate-200 p-1">
                          <input type="number" className="w-16 p-1 text-xs outline-none bg-transparent text-right"
                            value={op.ratePerHour} onChange={e => setOpField(i, 'ratePerHour', parseFloat(e.target.value) || 0)} />
                        </td>
                        <td className="border border-slate-200 p-1">
                          <input type="number" className="w-16 p-1 text-xs outline-none bg-transparent text-right"
                            value={op.timeInSec} onChange={e => setOpField(i, 'timeInSec', parseFloat(e.target.value) || 0)} />
                        </td>
                        <td className="border border-slate-200 p-1 font-mono text-right text-emerald-600">
                          ₹{parseFloat(op.amount || 0).toFixed(2)}
                        </td>
                        <td className="border border-slate-200 p-1 text-center">
                          <button onClick={() => removeOp(i)} className="text-red-400 hover:text-red-600">✕</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button onClick={addOp}
                className="text-xs text-blue-600 hover:text-blue-700 font-semibold hover:underline">
                + Add Operation
              </button>
            </div>

            {/* Material */}
            <div className="card">
              <h3 className="section-head">Material Details</h3>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { key: 'inputWeight',  label: 'Input Wt (g)' },
                  { key: 'finishWeight', label: 'Finish Wt (g)' },
                  { key: 'scrapRate',    label: 'Scrap Rate ₹/kg' },
                ].map(f => (
                  <div key={f.key}>
                    <label className="lbl">{f.label}</label>
                    <input type="number" className="inp text-sm"
                      value={material[f.key]}
                      onChange={e => setMaterial({ ...material, [f.key]: parseFloat(e.target.value) || 0 })} />
                  </div>
                ))}
              </div>
              <div className="mt-3">
                <label className="lbl">Profit %</label>
                <input type="number" className="inp w-24" value={profitPct}
                  onChange={e => setProfitPct(parseFloat(e.target.value) || 0)} />
              </div>

              <button onClick={handleCalculate}
                className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg text-sm transition-colors">
                Calculate with GST
              </button>

              {calc && (
                <div className="mt-3 p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1 font-mono">
                  <div className="flex justify-between"><span className="text-slate-500">Op Total</span><span>₹{calc.opTotal}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Scrap Value</span><span>-₹{calc.scrapValue}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Profit ({profitPct}%)</span><span>₹{calc.profitAmount}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Taxable</span><span>₹{calc.taxableValue}</span></div>
                  {calc.cgst > 0 && <div className="flex justify-between"><span className="text-slate-500">CGST 9%</span><span>₹{calc.cgst}</span></div>}
                  {calc.sgst > 0 && <div className="flex justify-between"><span className="text-slate-500">SGST 9%</span><span>₹{calc.sgst}</span></div>}
                  {calc.igst > 0 && <div className="flex justify-between"><span className="text-slate-500">IGST 18%</span><span>₹{calc.igst}</span></div>}
                  <div className="flex justify-between font-bold text-sm border-t border-slate-200 pt-1 text-emerald-700">
                    <span>GRAND TOTAL</span><span>₹{calc.grandTotal}</span>
                  </div>
                </div>
              )}
            </div>

            <button onClick={handleSave} className="btn-success w-full py-3 text-base">
              💾 Save Quotation
            </button>
          </div>

          {/* Right: live preview */}
          <div className="lg:col-span-3">
            <div className="card font-mono text-sm sticky top-20">
              <div className="text-center border-b border-slate-100 pb-4 mb-5">
                <p className="font-bold text-slate-800 text-base">PHOENIX INDUSTRIES MACHINING SOLUTIONS</p>
                <p className="text-xs text-slate-500">Sanaswadi, Tal-Shirur, Dist-Pune | GSTIN: 27AANFP4670Q1ZB</p>
                <p className="mt-2 text-orange-600 font-bold tracking-widest text-xs uppercase">Quotation</p>
                <p className="text-xs font-bold font-mono">{form.quoteNo}</p>
              </div>

              {selectedClient && (
                <div className="mb-4 text-xs">
                  <span className="text-slate-500">To: </span>
                  <span className="font-bold">{selectedClient.name}</span>
                  <span className="text-slate-400 ml-2">{selectedClient.address}</span>
                </div>
              )}

              <table className="w-full border-collapse border border-slate-200 text-xs mb-4">
                <thead>
                  <tr className="bg-slate-800 text-white">
                    <th className="border border-slate-600 p-2">Sr.</th>
                    <th className="border border-slate-600 p-2 text-left">Part Details</th>
                    <th className="border border-slate-600 p-2">HSN</th>
                    <th className="border border-slate-600 p-2 text-right">Rate (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it, i) => (
                    <tr key={i} className="border-b border-slate-100">
                      <td className="border border-slate-200 p-2 text-center">{i + 1}</td>
                      <td className="border border-slate-200 p-2">
                        <p className="font-bold">{it.partNo || '---'}</p>
                        <p className="text-slate-500">{it.partName}</p>
                      </td>
                      <td className="border border-slate-200 p-2 text-center">{it.hsnCode}</td>
                      <td className="border border-slate-200 p-2 text-right font-bold">₹{it.unitRate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {calc && (
                <div className="flex justify-end">
                  <div className="w-56 space-y-1 text-xs border-t border-slate-200 pt-3">
                    <div className="flex justify-between"><span className="text-slate-500">Taxable Value</span><span>₹{calc.taxableValue}</span></div>
                    {calc.cgst > 0 && <div className="flex justify-between"><span className="text-slate-500">CGST 9%</span><span>₹{calc.cgst}</span></div>}
                    {calc.sgst > 0 && <div className="flex justify-between"><span className="text-slate-500">SGST 9%</span><span>₹{calc.sgst}</span></div>}
                    {calc.igst > 0 && <div className="flex justify-between"><span className="text-slate-500">IGST 18%</span><span>₹{calc.igst}</span></div>}
                    <div className="flex justify-between font-bold text-sm text-emerald-700 border-t pt-1">
                      <span>GRAND TOTAL</span><span>₹{calc.grandTotal}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══ HISTORY TAB ══ */}
      {tab === 'history' && (
        <div className="card">
          <h3 className="section-head">Quotation History</h3>
          <div className="overflow-x-auto">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Quote No</th><th>Date</th><th>Client</th>
                  <th>Parts</th><th>Grand Total</th><th>Amount</th>
                  <th className="text-center">PDF</th>
                </tr>
              </thead>
              <tbody>
                {quotations.length === 0 && (
                  <tr><td colSpan={7} className="text-center py-8 text-slate-400 italic">No quotations yet.</td></tr>
                )}
                {quotations.map(q => (
                  <tr key={q._id}>
                    <td className="font-mono font-semibold">{q.quoteNo}</td>
                    <td>{new Date(q.date).toLocaleDateString('en-IN')}</td>
                    <td>{q.clientId?.name || '-'}</td>
                    <td>{q.items?.length || 0}</td>
                    <td className="font-mono font-bold text-emerald-700">
                      {q.grandTotal ? `₹${q.grandTotal.toLocaleString('en-IN')}` : '-'}
                    </td>
                    {/*add one more column Amount i.e. rate*qty  */}
                    <td className="text-center">
                      <button
                        onClick={() => downloadQuotationPDF(q, q.clientId)}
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
