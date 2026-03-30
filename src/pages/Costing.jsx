import React, { useState, useEffect } from 'react';
import { clientAPI, costingAPI } from '../services/api';

const blankOp = () => ({ name: '', ratePerHour: 0, timeInSec: 0, amount: 0 });

const PRESET_OPS = [
  'Drilling / Pre Turn',
  'Pre Turn 1st Set Up',
  'Pre Turn 2nd Set Up',
  'CNC 1st Set Up',
  'CNC 2nd Set Up',
  'Special Cost (Handling)',
  'Special Inserts',
  'Oiling',
  'Packing',
  'Transport',
];

export default function Costing() {
  const [clients,  setClients]  = useState([]);
  const [costings, setCostings] = useState([]);
  const [tab,      setTab]      = useState('form');

  const [form, setForm] = useState({
    clientId:    '',
    partNo:      '',
    partName:    '',
    profitPercent: 10,
  });
  const [operations, setOperations] = useState([blankOp()]);
  const [material,   setMaterial]   = useState({
    inputWeight: 0.25, finishWeight: 0.125, scrapRate: 28
  });
  const [result,  setResult]  = useState(null);
  const [status,  setStatus]  = useState('');

  useEffect(() => {
    clientAPI.getAll().then(setClients).catch(console.error);
    costingAPI.getAll().then(setCostings).catch(console.error);
  }, []);

  const setOpField = (i, f, v) => {
    const next = [...operations];
    next[i][f] = v;
    const rph = parseFloat(next[i].ratePerHour) || 0;
    const sec = parseFloat(next[i].timeInSec) || 0;
    next[i].amount = parseFloat(((rph / 3600) * sec).toFixed(4));
    setOperations(next);
  };

  const addPreset = name => {
    setOperations([...operations, { name, ratePerHour: 0, timeInSec: 0, amount: 0 }]);
  };

  const handleCalculate = async () => {
    try {
      const client = clients.find(c => c._id === form.clientId);
      const isInterState = client?.state !== 'Maharashtra';
      const res = await costingAPI.calculate({
        operations,
        material: {
          inputWeight:  material.inputWeight * 1000,
          finishWeight: material.finishWeight * 1000,
          scrapRate:    material.scrapRate,
        },
        profitPercent: form.profitPercent,
        isInterState,
      });
      setResult(res);
    } catch (e) { alert('Calculation failed. Check backend.'); }
  };

  const handleSave = async () => {
    if (!form.partNo) { alert('Enter Part No.'); return; }
    if (!result)      { alert('Calculate first.'); return; }
    setStatus('saving');
    try {
      const payload = {
        ...form,
        operations: result.processedOps,
        inputWeight:  material.inputWeight,
        finalWeight:  material.finishWeight,
        scrapWeight:  material.inputWeight - material.finishWeight,
        scrapPercent: ((material.inputWeight - material.finishWeight) / material.inputWeight * 100).toFixed(1),
        costPerKg:    material.scrapRate,
        scrapValue:   result.scrapValue,
        totalCost:    result.taxableValue,
        profitPercent: form.profitPercent,
        finalAmount:  result.grandTotal,
      };
      const saved = await costingAPI.create(payload);
      setStatus('saved');
      setCostings(prev => [saved, ...prev]);
    } catch (e) { setStatus('error'); }
  };

  const opTotal = operations.reduce((s, op) => s + (parseFloat(op.amount) || 0), 0);

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex gap-2">
        {['form','history'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === t ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
            {t === 'form' ? 'New Costing' : `Saved (${costings.length})`}
          </button>
        ))}
      </div>

      {tab === 'form' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

          {/* Left: inputs */}
          <div className="lg:col-span-2 space-y-4">
            <div className="card">
              <h2 className="section-head">6. Job Costing</h2>

              {status === 'saved'  && <div className="alert-success mb-3">✅ Costing saved!</div>}
              {status === 'error'  && <div className="alert-error   mb-3">❌ Error saving.</div>}
              {status === 'saving' && <div className="alert-info    mb-3">Saving…</div>}

              <div className="space-y-3">
                <div>
                  <label className="lbl">Customer</label>
                  <select className="inp bg-white" value={form.clientId}
                    onChange={e => setForm({ ...form, clientId: e.target.value })}>
                    <option value="">-- Select Customer --</option>
                    {clients.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="lbl">Part No</label>
                    <input className="inp" value={form.partNo}
                      onChange={e => setForm({ ...form, partNo: e.target.value })}
                      placeholder="F420123" />
                  </div>
                  <div>
                    <label className="lbl">Part Name</label>
                    <input className="inp" value={form.partName}
                      onChange={e => setForm({ ...form, partName: e.target.value })}
                      placeholder="Body 3470" />
                  </div>
                </div>
              </div>
            </div>

            {/* Material */}
            <div className="card">
              <h3 className="section-head">Material Details</h3>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="lbl">Input Wt (kg)</label>
                  <input type="number" step="0.001" className="inp"
                    value={material.inputWeight}
                    onChange={e => setMaterial({ ...material, inputWeight: parseFloat(e.target.value) || 0 })} />
                </div>
                <div>
                  <label className="lbl">Finish Wt (kg)</label>
                  <input type="number" step="0.001" className="inp"
                    value={material.finishWeight}
                    onChange={e => setMaterial({ ...material, finishWeight: parseFloat(e.target.value) || 0 })} />
                </div>
                <div>
                  <label className="lbl">Scrap ₹/kg</label>
                  <input type="number" className="inp"
                    value={material.scrapRate}
                    onChange={e => setMaterial({ ...material, scrapRate: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div className="mt-3 p-2 bg-slate-50 rounded text-xs font-mono flex justify-between">
                <span className="text-slate-500">Scrap: {(material.inputWeight - material.finishWeight).toFixed(3)} kg</span>
                <span className="text-slate-500">
                  Scrap %: {material.inputWeight > 0 ?
                    ((material.inputWeight - material.finishWeight) / material.inputWeight * 100).toFixed(1) : 0}%
                </span>
              </div>

              <div className="mt-3">
                <label className="lbl">Profit %</label>
                <input type="number" className="inp w-24"
                  value={form.profitPercent}
                  onChange={e => setForm({ ...form, profitPercent: parseFloat(e.target.value) || 0 })} />
              </div>
            </div>

            <button onClick={handleCalculate}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg text-sm transition-colors">
              Calculate Final Rate with GST
            </button>

            <button onClick={handleSave} className="btn-success w-full py-3">
              💾 Save Costing Sheet
            </button>
          </div>

          {/* Right: operations table + result */}
          <div className="lg:col-span-3 space-y-4">

            {/* Preset operations */}
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-sm text-slate-700">Operations</h3>
                <button onClick={() => setOperations([...operations, blankOp()])}
                  className="text-xs text-blue-600 hover:underline font-semibold">+ Blank Row</button>
              </div>

              {/* Presets */}
              <div className="flex flex-wrap gap-1 mb-3">
                {PRESET_OPS.map(name => (
                  <button key={name} onClick={() => addPreset(name)}
                    className="text-xs bg-slate-100 hover:bg-orange-100 hover:text-orange-600 text-slate-600 px-2 py-1 rounded font-medium transition-colors">
                    + {name}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-800 text-white">
                      <th className="p-2 text-left">Operation</th>
                      <th className="p-2 text-right w-20">Rate/Hr (₹)</th>
                      <th className="p-2 text-right w-20">Time (sec)</th>
                      <th className="p-2 text-right w-24">Amount (₹)</th>
                      <th className="p-2 w-8"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {operations.map((op, i) => (
                      <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-1">
                          <input className="w-full p-1 text-xs outline-none bg-transparent"
                            value={op.name} onChange={e => setOpField(i, 'name', e.target.value)}
                            placeholder="Operation name" />
                        </td>
                        <td className="p-1">
                          <input type="number" className="w-full p-1 text-xs text-right outline-none bg-transparent"
                            value={op.ratePerHour} onChange={e => setOpField(i, 'ratePerHour', e.target.value)} />
                        </td>
                        <td className="p-1">
                          <input type="number" className="w-full p-1 text-xs text-right outline-none bg-transparent"
                            value={op.timeInSec} onChange={e => setOpField(i, 'timeInSec', e.target.value)} />
                        </td>
                        <td className="p-1 text-right font-mono font-semibold text-emerald-700 pr-2">
                          {parseFloat(op.amount || 0).toFixed(2)}
                        </td>
                        <td className="p-1 text-center">
                          <button onClick={() => setOperations(operations.filter((_, idx) => idx !== i))}
                            className="text-red-400 hover:text-red-600">✕</button>
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50 font-bold">
                      <td colSpan={3} className="p-2 text-right text-xs uppercase text-slate-500 tracking-wide">Sub Total</td>
                      <td className="p-2 text-right font-mono text-slate-800">{opTotal.toFixed(2)}</td>
                      <td></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Result */}
            {result && (
              <div className="card border-2 border-orange-100">
                <h3 className="section-head">Costing Summary</h3>
                <div className="grid grid-cols-2 gap-3 text-sm font-mono">
                  {[
                    { l: 'Operation Total',     v: `₹${result.opTotal}`,      c: '' },
                    { l: `Scrap Value (${result.scrapKg}kg × ₹${material.scrapRate})`, v: `-₹${result.scrapValue}`, c: 'text-red-600' },
                    { l: `Profit (${form.profitPercent}%)`, v: `₹${result.profitAmount}`, c: '' },
                    { l: 'Taxable Value',        v: `₹${result.taxableValue}`, c: '' },
                    ...(result.cgst > 0 ? [
                      { l: 'CGST 9%', v: `₹${result.cgst}`, c: 'text-slate-500' },
                      { l: 'SGST 9%', v: `₹${result.sgst}`, c: 'text-slate-500' },
                    ] : [{ l: 'IGST 18%', v: `₹${result.igst}`, c: 'text-slate-500' }]),
                  ].map((row, i) => (
                    <div key={i} className="flex justify-between border-b border-slate-100 pb-1">
                      <span className="text-slate-500">{row.l}</span>
                      <span className={row.c || 'text-slate-800'}>{row.v}</span>
                    </div>
                  ))}
                  <div className="col-span-2 flex justify-between text-lg font-black text-emerald-700 border-t border-slate-200 pt-3 mt-1">
                    <span>GRAND TOTAL</span>
                    <span>₹{result.grandTotal.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="card">
          <h3 className="section-head">Saved Costing Sheets</h3>
          <div className="overflow-x-auto">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Part No</th><th>Part Name</th><th>Input (kg)</th>
                  <th>Finish (kg)</th><th>Scrap %</th>
                  <th className="text-right">Total Cost</th><th>Profit %</th>
                  <th className="text-right">Final Rate</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {costings.length === 0 && (
                  <tr><td colSpan={9} className="text-center py-8 text-slate-400 italic">No costings saved yet.</td></tr>
                )}
                {costings.map(c => (
                  <tr key={c._id}>
                    <td className="font-mono font-bold">{c.partNo}</td>
                    <td>{c.partName || '-'}</td>
                    <td className="font-mono">{c.inputWeight}</td>
                    <td className="font-mono">{c.finalWeight}</td>
                    <td className="font-mono">{c.scrapPercent}%</td>
                    <td className="text-right font-mono">₹{parseFloat(c.totalCost || 0).toFixed(2)}</td>
                    <td className="text-center">{c.profitPercent}%</td>
                    <td className="text-right font-mono font-bold text-emerald-700">
                      ₹{parseFloat(c.finalAmount || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="text-sm text-slate-500">
                      {new Date(c.createdAt).toLocaleDateString('en-IN')}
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
