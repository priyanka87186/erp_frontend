import React, { useState } from 'react';
import Dashboard       from './pages/Dashboard';
import CustomerEntry   from './pages/CustomerEntry';
import Quotation       from './pages/Quotation';
import PurchaseOrder   from './pages/PurchaseOrder';
import MaterialInward  from './pages/MaterialInward';
import Dispatch        from './pages/Dispatch';
import Costing         from './pages/Costing';
import './index.css';

const MODULES = [
  { key: 'dashboard', label: '⬛ Dashboard' },
  { key: 'customer',  label: '1. Customer' },
  { key: 'quotation', label: '2. Quotation' },
  { key: 'po',        label: '3. Purchase Order' },
  { key: 'inward',    label: '4. Material Inward' },
  { key: 'dispatch',  label: '5. Dispatch' },
  { key: 'costing',   label: '6. Costing' },
];

export default function App() {
  const [active, setActive] = useState('dashboard');

  return (
    <div className="min-h-screen bg-slate-100">

      {/* ── Top Navbar ── */}
      <nav className="bg-slate-900 text-white shadow-lg sticky top-0 z-50">
        <div className="container mx-auto px-4 flex items-center justify-between h-14">

          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 bg-orange-500 rounded flex items-center justify-center">
              <span className="text-white font-black text-xs">ERP</span>
            </div>
            <div>
              <span className="font-bold text-sm tracking-wide">Workshop ERP</span>
              <span className="text-slate-400 text-xs ml-2 font-mono"></span>
            </div>
          </div>

          {/* Nav items */}
          <div className="flex items-center gap-1">
            {MODULES.map(m => (
              <button
                key={m.key}
                onClick={() => setActive(m.key)}
                className={`nav-btn ${active === m.key ? 'active' : ''}`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* ── Content ── */}
      <main className="container mx-auto py-8 px-4">
        {active === 'dashboard' && <Dashboard  setActive={setActive} />}
        {active === 'customer'  && <CustomerEntry />}
        {active === 'quotation' && <Quotation />}
        {active === 'po'        && <PurchaseOrder />}
        {active === 'inward'    && <MaterialInward />}
        {active === 'dispatch'  && <Dispatch />}
        {active === 'costing'   && <Costing />}
      </main>

      {/* ── Footer ── */}
      <footer className="fixed bottom-0 w-full bg-white border-t border-slate-100 py-1.5 text-center text-xs text-slate-400 font-mono">
        &nbsp; ERP System &nbsp;
      </footer>
    </div>
  );
}
