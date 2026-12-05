'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { input, label, card, btnSoft, btnPrimary, rs, Modal } from '@/components/ui';

const NEW_ITEM = { product_id: '', quantity: 1 };
const EMPTY = {
  customer_id: '', scheduled_date: '', order_type: 'pickup',
  delivery_address: '', design_notes: '', items: [NEW_ITEM],
};
const NEW_CUSTOMER = { first_name: '', last_name: '', phone: '', address: '' };

// date 7 days from today, as YYYY-MM-DD in local time
function earliestDate() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toLocaleDateString('en-CA');
}

export default function NewOrderPage() {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [quick, setQuick] = useState(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([api('/api/customers'), api('/api/products')])
      .then(([c, p]) => {
        setCustomers(c.customers);
        setProducts(p.products);
      })
      .catch((e) => setError(e.message));
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const setQ = (k) => (e) => setQuick({ ...quick, [k]: e.target.value });
  const setItem = (i, k, v) =>
    setForm({ ...form, items: form.items.map((it, n) => (n === i ? { ...it, [k]: v } : it)) });

  const priceOf = (id) => products.find((p) => p.product_id === Number(id))?.base_price ?? 0;
  const total = form.items.reduce((sum, it) => sum + priceOf(it.product_id) * Number(it.quantity || 0), 0);
  const tooSoon = form.scheduled_date && form.scheduled_date < earliestDate();

  function pickCustomer(e) {
    const c = customers.find((x) => x.customer_id === Number(e.target.value));
    setForm({ ...form, customer_id: e.target.value, delivery_address: c?.address ?? '' });
  }

  async function addCustomer() {
    const { customer } = await api('/api/customers', {
      method: 'POST',
      body: { ...quick, phones: [quick.phone] },
    });
    setCustomers((list) => [customer, ...list]);
    setForm((f) => ({ ...f, customer_id: String(customer.customer_id), delivery_address: customer.address ?? '' }));
    setQuick(null);
  }

  async function save(e) {
    e.preventDefault();
    setError('');
    setSaved(null);
    setBusy(true);
    try {
      const { order_id } = await api('/api/orders', { method: 'POST', body: form });
      setSaved({ id: order_id, total });
      setForm(EMPTY);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-3xl p-8 text-[#3E2723]">
      <h1 className="mb-5 font-serif text-3xl font-bold">New order</h1>

      {saved && (
        <p className="mb-4 rounded-xl bg-[#D6EFD9] px-4 py-3 text-sm text-[#1F5A2A]">
          Order #{saved.id} saved. 50% advance due: {rs(saved.total / 2)}
        </p>
      )}

      <form onSubmit={save} className="flex flex-col gap-4">
        <div className={card}>
          <label className={label}>Customer</label>
          <div className="flex gap-2">
            <select required className={input} value={form.customer_id} onChange={pickCustomer}>
              <option value="">Choose a customer</option>
              {customers.map((c) => (
                <option key={c.customer_id} value={c.customer_id}>
                  {c.first_name} {c.last_name} {c.phones?.[0] ? `(${c.phones[0]})` : ''}
                </option>
              ))}
            </select>
            <button type="button" className={`${btnSoft} shrink-0`} onClick={() => setQuick(NEW_CUSTOMER)}>
              + Quick add
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <label className={label}>Scheduled date</label>
              <input type="date" required min={earliestDate()} className={input}
                value={form.scheduled_date} onChange={set('scheduled_date')} />
            </div>
            <div>
              <label className={label}>Fulfillment</label>
              <select className={input} value={form.order_type} onChange={set('order_type')}>
                <option value="pickup">Pickup</option>
                <option value="delivery">Delivery</option>
              </select>
            </div>
          </div>
          {tooSoon && <p className="mt-2 text-sm text-red-700">Orders need at least 7 days notice.</p>}

          {form.order_type === 'delivery' && (
            <div className="mt-3">
              <label className={label}>Delivery address</label>
              <input required className={input} value={form.delivery_address} onChange={set('delivery_address')} />
            </div>
          )}
        </div>

        <div className={card}>
          <label className={label}>Items</label>
          {form.items.map((it, i) => (
            <div key={i} className="mb-2 flex items-center gap-2">
              <select required className={input} value={it.product_id}
                onChange={(e) => setItem(i, 'product_id', e.target.value)}>
                <option value="">Choose a product</option>
                {products.map((p) => (
                  <option key={p.product_id} value={p.product_id}>
                    {p.name} - {rs(p.base_price)}
                  </option>
                ))}
              </select>
              <input type="number" min="1" step="1" required aria-label="Quantity" className={`${input} !w-24`}
                value={it.quantity} onChange={(e) => setItem(i, 'quantity', e.target.value)} />
              <span className="w-28 shrink-0 text-right text-sm">{rs(priceOf(it.product_id) * it.quantity)}</span>
              {form.items.length > 1 && (
                <button type="button" className={btnSoft}
                  onClick={() => setForm({ ...form, items: form.items.filter((_, n) => n !== i) })}>
                  Remove
                </button>
              )}
            </div>
          ))}
          <button type="button" className={btnSoft}
            onClick={() => setForm({ ...form, items: [...form.items, NEW_ITEM] })}>
            + Add item
          </button>

          <label className={`${label} mt-4`}>Design notes</label>
          <textarea rows={3} className={input} value={form.design_notes} onChange={set('design_notes')} />

          <div className="mt-4 text-right text-sm">
            <div className="font-semibold">Total: {rs(total)}</div>
            <div>50% advance: {rs(total / 2)}</div>
          </div>
        </div>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={busy || tooSoon} className={`${btnPrimary} self-end`}>
          {busy ? 'Saving...' : 'Save order'}
        </button>
      </form>

      {quick && (
        <Modal title="Quick add customer" onClose={() => setQuick(null)} onSubmit={addCustomer}>
          <label className={label}>First name</label>
          <input required className={input} value={quick.first_name} onChange={setQ('first_name')} />
          <label className={`${label} mt-3`}>Last name</label>
          <input required className={input} value={quick.last_name} onChange={setQ('last_name')} />
          <label className={`${label} mt-3`}>Phone</label>
          <input required className={input} value={quick.phone} onChange={setQ('phone')} />
          <label className={`${label} mt-3`}>Address (optional)</label>
          <input className={input} value={quick.address} onChange={setQ('address')} />
        </Modal>
      )}
    </div>
  );
}
