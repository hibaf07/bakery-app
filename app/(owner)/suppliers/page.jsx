'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Modal, input, label, btnSoft } from '@/components/ui';

const EMPTY = { name: '', email: '', phone: '', address: '' };

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState([]);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // { type: 'form'|'items', supplier? }
  const [form, setForm] = useState(EMPTY);

  const load = useCallback(async () => {
    try {
      const d = await api('/api/suppliers');
      setSuppliers(d.suppliers);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  function openForm(s) {
    setForm(s ? { name: s.name, email: s.email || '', phone: s.phone || '', address: s.address || '' } : EMPTY);
    setModal({ type: 'form', supplier: s });
  }

  async function submit() {
    const s = modal.supplier;
    await api(s ? `/api/suppliers/${s.supplier_id}` : '/api/suppliers', { method: s ? 'PUT' : 'POST', body: form });
    setModal(null);
    load();
  }
  async function remove(s) {
    if (!window.confirm(`Delete supplier "${s.name}"?`)) return;
    try {
      await api(`/api/suppliers/${s.supplier_id}`, { method: 'DELETE' });
      load();
    } catch (e) {
      setError(e.message);
    }
  }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="p-8 text-[#3E2723]">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-4xl font-bold">Suppliers</h1>
        <button onClick={() => openForm(null)} className="rounded-full bg-[#C2386B] px-6 py-3 text-sm font-bold text-white">
          + Add supplier
        </button>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {suppliers.length === 0 && !error && <p className="text-sm text-[#8A5A6B]">No suppliers yet.</p>}
        {suppliers.map((s) => (
          <div key={s.supplier_id} className="rounded-2xl border border-[#F0D5DC] bg-white p-5">
            <h2 className="font-serif text-lg font-bold">{s.name}</h2>
            <p className="mt-2 text-sm text-[#8A5A6B]">{[s.phone, s.email].filter(Boolean).join(' · ') || '—'}</p>
            <p className="mt-3 text-sm">{s.items.length ? s.items.map((i) => i.name).join(', ') : 'No items yet'}</p>
            <div className="mt-4 flex gap-2">
              <button onClick={() => openForm(s)} className={btnSoft}>Edit</button>
              <button onClick={() => setModal({ type: 'items', supplier: s })} className={btnSoft}>Supplied items</button>
                            <button onClick={() => remove(s)} className={btnSoft}>Delete</button>
            </div>
          </div>
        ))}
      </div>

      {modal?.type === 'form' && (
        <Modal title={modal.supplier ? 'Edit supplier' : 'Add supplier'} onClose={() => setModal(null)} onSubmit={submit}>
          <label className={label}>Name</label>
          <input required className={input} value={form.name} onChange={set('name')} />
          <label className={`${label} mt-3`}>Email</label>
          <input type="email" className={input} value={form.email} onChange={set('email')} />
          <label className={`${label} mt-3`}>Phone</label>
          <input className={input} value={form.phone} onChange={set('phone')} />
          <label className={`${label} mt-3`}>Address</label>
          <input className={input} value={form.address} onChange={set('address')} />
        </Modal>
      )}

      {modal?.type === 'items' && (
        <Modal title={`${modal.supplier.name} · supplied items`} onClose={() => setModal(null)} readOnly>
          {modal.supplier.items.length === 0 ? (
            <p className="text-sm text-[#8A5A6B]">No ingredients linked. Assign this supplier from the Inventory page.</p>
          ) : (
            <ul className="divide-y divide-[#F7E6EA] text-sm">
              {modal.supplier.items.map((i) => (
                <li key={i.ingredient_id} className="flex justify-between py-2">
                  <span>{i.name}</span>
                  <span className="text-[#8A5A6B]">{Number(i.stock_qty).toLocaleString('en-US')} {i.unit} in stock</span>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}
    </div>
  );
}
