'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Modal, Pill, input, label, card, btnSoft, th } from '@/components/ui';

const UNITS = ['kg', 'g', 'ml', 'pcs'];
const fmt = (n) => Number(n).toLocaleString('en-US');

export default function InventoryPage() {
  const [items, setItems] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // { type: 'add'|'restock'|'edit', item? }
  const [form, setForm] = useState({});

  const load = useCallback(async () => {
    try {
      const [a, b] = await Promise.all([api('/api/inventory'), api('/api/suppliers')]);
      setItems(a.ingredients);
      setSuppliers(b.suppliers);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const lowCount = items.filter((i) => i.stock_qty <= i.reorder_level).length;

  function open(type, item) {
    setModal({ type, item });
    if (type === 'add') setForm({ name: '', unit: 'g', stock_qty: '', reorder_level: '', supplier_id: suppliers[0]?.supplier_id || '' });
    if (type === 'restock') setForm({ quantity: '' });
    if (type === 'edit') setForm({ reorder_level: item.reorder_level, supplier_id: item.supplier_id || '' });
  }

  async function submit() {
    const { type, item } = modal;
    if (type === 'add') await api('/api/inventory', { method: 'POST', body: form });
    if (type === 'restock') await api(`/api/inventory/${item.ingredient_id}`, { method: 'PATCH', body: form });
    if (type === 'edit') await api(`/api/inventory/${item.ingredient_id}`, { method: 'PUT', body: form });
    setModal(null);
    load();
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const supplierSelect = (
    <select className={input} value={form.supplier_id} onChange={set('supplier_id')}>
      <option value="">— none —</option>
      {suppliers.map((s) => <option key={s.supplier_id} value={s.supplier_id}>{s.name}</option>)}
    </select>
  );

  return (
    <div className="p-8 text-[#3E2723]">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-4xl font-bold">Inventory</h1>
        <button onClick={() => open('add')} className="rounded-full bg-[#C2386B] px-6 py-3 text-sm font-bold text-white">
          + Add ingredient
        </button>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {lowCount > 0 && (
        <p className="mb-4 rounded-2xl bg-[#F9D3DB] px-5 py-4 text-sm text-[#8A1F4A]">
          {lowCount} ingredient{lowCount > 1 ? 's are' : ' is'} at or below {lowCount > 1 ? 'their' : 'its'} reorder level.
        </p>
      )}

      <section className={card}>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#F0D5DC] text-[#8A5A6B]">
              <th className={th}>Ingredient</th><th className={th}>Stock</th><th className={th}>Reorder at</th>
              <th className={th}>Status</th><th className={th}>Supplier</th><th />
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={6} className="py-8 text-center text-[#8A5A6B]">No ingredients yet.</td></tr>
            ) : items.map((i) => {
              const low = i.stock_qty <= i.reorder_level;
              return (
                <tr key={i.ingredient_id} className="border-b border-[#F7E6EA]">
                  <td className="py-3 pr-3">{i.name}</td>
                  <td className="py-3 pr-3">{fmt(i.stock_qty)} {i.unit}</td>
                  <td className="py-3 pr-3">{fmt(i.reorder_level)} {i.unit}</td>
                  <td className="py-3 pr-3"><Pill tone={low ? 'pink' : 'green'}>{low ? 'Low' : 'Normal'}</Pill></td>
                  <td className="py-3 pr-3">{i.supplier_name || '—'}</td>
                  <td className="whitespace-nowrap py-3 text-right">
                    <button onClick={() => open('restock', i)} className={`${btnSoft} mr-2`}>Restock</button>
                    <button onClick={() => open('edit', i)} className={btnSoft}>Edit</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {modal?.type === 'add' && (
        <Modal title="Add ingredient" onClose={() => setModal(null)} onSubmit={submit}>
          <label className={label}>Name</label>
          <input required className={input} value={form.name} onChange={set('name')} />
          <div className="mt-3 grid grid-cols-[80px_1fr_1fr] gap-3">
            <div>
              <label className={label}>Unit</label>
              <select className={input} value={form.unit} onChange={set('unit')}>
                {UNITS.map((u) => <option key={u}>{u}</option>)}
              </select>
            </div>
            <div>
              <label className={label}>Current stock</label>
              <input required type="number" min="0" className={input} value={form.stock_qty} onChange={set('stock_qty')} />
            </div>
            <div>
              <label className={label}>Reorder level</label>
              <input required type="number" min="0" className={input} value={form.reorder_level} onChange={set('reorder_level')} />
            </div>
          </div>
          <label className={`${label} mt-3`}>Supplier</label>
          {supplierSelect}
        </Modal>
      )}

      {modal?.type === 'restock' && (
        <Modal title={`Restock · ${modal.item.name}`} onClose={() => setModal(null)} onSubmit={submit} submitLabel="Add stock">
          <label className={label}>Quantity to add ({modal.item.unit})</label>
          <input required autoFocus type="number" min="1" className={input} value={form.quantity} onChange={set('quantity')} />
        </Modal>
      )}

      {modal?.type === 'edit' && (
        <Modal title={`Edit · ${modal.item.name}`} onClose={() => setModal(null)} onSubmit={submit}>
          <label className={label}>Reorder level ({modal.item.unit})</label>
          <input required type="number" min="0" className={input} value={form.reorder_level} onChange={set('reorder_level')} />
          <label className={`${label} mt-3`}>Supplier</label>
          {supplierSelect}
        </Modal>
      )}
    </div>
  );
}