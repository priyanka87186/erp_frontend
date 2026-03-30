import React, { useState, useEffect } from 'react';
import { clientAPI } from '../services/api';

const EMPTY = { name: '', address: '', gstNo: '', state: 'Maharashtra', email: '', contactNo: '' };

export default function CustomerEntry() {
  const [form,    setForm]    = useState(EMPTY);
  const [clients, setClients] = useState([]);
  const [status,  setStatus]  = useState('');
  const [editing, setEditing] = useState(null); // id being edited

  const load = () => clientAPI.getAll().then(setClients).catch(console.error);

  useEffect(() => { load(); }, []);

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async e => {
    e.preventDefault();
    setStatus('saving');
    try {
      if (editing) {
        await clientAPI.update(editing, form);
        setStatus('updated');
      } else {
        await clientAPI.create(form);
        setStatus('saved');
      }
      setForm(EMPTY);
      setEditing(null);
      load();
    } catch (err) {
      setStatus('error');
      console.error(err);
    }
  };

  const handleEdit = c => {
    setForm({ name: c.name, address: c.address || '', gstNo: c.gstNo || '', state: c.state || 'Maharashtra', email: c.email || '', contactNo: c.contactNo || '' });
    setEditing(c._id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async id => {
    if (!window.confirm('Delete this client?')) return;
    try { await clientAPI.remove(id); load(); }
    catch (e) { alert('Could not delete.'); }
  };

  const cancelEdit = () => { setForm(EMPTY); setEditing(null); setStatus(''); };

  return (
    <div className="max-w-5xl mx-auto space-y-6">

      {/* ── Form ── */}
      <div className="card">
        <h2 className="section-head">
          {editing ? '✏️ Edit Customer' : '1. Customer Entry'}
        </h2>

        {status === 'saved'   && <div className="alert-success mb-4">✅ Customer saved successfully!</div>}
        {status === 'updated' && <div className="alert-success mb-4">✅ Customer updated!</div>}
        {status === 'error'   && <div className="alert-error   mb-4">❌ Could not save. Check backend.</div>}
        {status === 'saving'  && <div className="alert-info    mb-4">Saving…</div>}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="lbl">Customer Name *</label>
            <input name="name" value={form.name} onChange={handleChange}
              className="inp" placeholder="e.g. ABC Private Ltd." required />
          </div>

          <div>
            <label className="lbl">GST No.</label>
            <input name="gstNo" value={form.gstNo} onChange={handleChange}
              className="inp" placeholder="27XXXXX..." />
          </div>

          <div>
            <label className="lbl">State</label>
            <select name="state" value={form.state} onChange={handleChange} className="inp bg-white">
              <option value="Maharashtra">Maharashtra (CGST+SGST)</option>
              <option value="Outside Maharashtra">Outside Maharashtra (IGST)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="lbl">Address</label>
            <textarea name="address" value={form.address} onChange={handleChange}
              className="inp" rows={2} placeholder="Full postal address…" />
          </div>

          <div>
            <label className="lbl">Contact No.</label>
            <input name="contactNo" value={form.contactNo} onChange={handleChange}
              className="inp" placeholder="9XXXXXXXXX" />
          </div>

          <div>
            <label className="lbl">Email</label>
            <input type="email" name="email" value={form.email} onChange={handleChange}
              className="inp" placeholder="email@company.com" />
          </div>

          <div className="md:col-span-2 flex gap-3">
            <button type="submit" className="btn-primary">
              {editing ? 'Update Customer' : 'Save Customer'}
            </button>
            {editing && (
              <button type="button" onClick={cancelEdit} className="btn-outline">
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* ── Clients List ── */}
      <div className="card">
        <h3 className="section-head">All Customers ({clients.length})</h3>
        <div className="overflow-x-auto">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>GST No</th>
                <th>State</th>
                <th>Contact</th>
                <th>Email</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {clients.length === 0 && (
                <tr><td colSpan={6} className="text-center py-8 text-slate-400 italic">No customers yet.</td></tr>
              )}
              {clients.map(c => (
                <tr key={c._id}>
                  <td className="font-semibold">{c.name}</td>
                  <td className="font-mono text-sm">{c.gstNo || '-'}</td>
                  <td>
                    <span className={`badge ${c.state === 'Maharashtra' ? 'badge-green' : 'badge-blue'}`}>
                      {c.state === 'Maharashtra' ? 'Maharashtra' : 'Non-Maharashtra'}
                    </span>
                  </td>
                  <td>{c.contactNo || '-'}</td>
                  <td className="text-sm text-slate-500">{c.email || '-'}</td>
                  <td className="text-center space-x-2">
                    <button onClick={() => handleEdit(c)} className="text-xs bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-1 rounded font-semibold transition-colors">
                      Edit
                    </button>
                    <button onClick={() => handleDelete(c._id)} className="text-xs bg-red-50 text-red-500 hover:bg-red-100 px-3 py-1 rounded font-semibold transition-colors">
                      Del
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
