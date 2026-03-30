import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api',
  timeout: 10000,
});

// ─── Clients ───────────────────────────────────
export const clientAPI = {
  getAll:  ()       => API.get('/clients').then(r => r.data),
  create:  (data)   => API.post('/clients', data).then(r => r.data),
  update:  (id, d)  => API.put(`/clients/${id}`, d).then(r => r.data),
  remove:  (id)     => API.delete(`/clients/${id}`).then(r => r.data),
};

// ─── Quotations ────────────────────────────────
export const quotationAPI = {
  getAll:  (params = {}) => API.get('/quotations', { params }).then(r => r.data),
  getOne:  (id)   => API.get(`/quotations/${id}`).then(r => r.data),
  create:  (data) => API.post('/quotations', data).then(r => r.data),
  update:  (id, d) => API.put(`/quotations/${id}`, d).then(r => r.data),
  remove:  (id)   => API.delete(`/quotations/${id}`).then(r => r.data),
};

// ─── Purchase Orders ───────────────────────────
export const poAPI = {
  getAll:  ()     => API.get('/purchase-orders').then(r => r.data),
  getOne:  (id)   => API.get(`/purchase-orders/${id}`).then(r => r.data),
  create:  (data) => API.post('/purchase-orders', data).then(r => r.data),
  update:  (id,d) => API.put(`/purchase-orders/${id}`, d).then(r => r.data),
};

// ─── Material Inward ───────────────────────────
export const inwardAPI = {
  getAll:  ()     => API.get('/inward').then(r => r.data),
  getOne:  (id)   => API.get(`/inward/${id}`).then(r => r.data),
  create:  (data) => API.post('/inward', data).then(r => r.data),
  update:  (id,d) => API.put(`/inward/${id}`, d).then(r => r.data),
};

// ─── Dispatch / Invoice ────────────────────────
export const dispatchAPI = {
  getAll:  (params = {}) => API.get('/dispatch', { params }).then(r => r.data),
  getOne:  (id)   => API.get(`/dispatch/${id}`).then(r => r.data),
  create:  (data) => API.post('/dispatch', data).then(r => r.data),
  update:  (id,d) => API.put(`/dispatch/${id}`, d).then(r => r.data),
};

// ─── Costing ──────────────────────────────────
export const costingAPI = {
  getAll:  ()     => API.get('/costing').then(r => r.data),
  create:  (data) => API.post('/costing', data).then(r => r.data),
  calculate: (data) => API.post('/calculate', data).then(r => r.data),
};

// ─── Dashboard ────────────────────────────────
export const dashboardAPI = {
  get: () => API.get('/dashboard').then(r => r.data),
};

export default API;
