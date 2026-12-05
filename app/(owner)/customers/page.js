'use client';

import { useCallback, useEffect, useState } from 'react';

const EMPTY = { first_name: '', last_name: '', email: '', address: '', phones: [''] };

const STATUS_STYLE = {
  pending: 'bg-[#F9D8E2] text-[#8A1F4A]',
  confirmed: 'bg-[#FCE5C0] text-[#7A4A00]',
  in_progress: 'bg-[#FCE5C0] text-[#7A4A00]',
  ready: 'bg-[#D6EFD9] text-[#1F5A2A]',
  delivered: 'bg-[#D6EFD9] text-[#1F5A2A]',
  cancelled: 'bg-gray-200 text-gray-600',
};

function StatusPill({ status }) {
  const key = String(status || '').toLowerCase().replace(/\s+/g, '_');
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${STATUS_STYLE[key] || 'bg-gray-100 text-gray-700'}`}>
      {String(status || '').replace(/_/g, ' ')}
    </span>
  );
}

function shortDate(d) {
  const date = new Date(d);
  return isNaN(date) ? '' : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function CustomerModal({ customer, onClose, onSaved }) {
  const editing = Boolean(customer);
  const [form, setForm] = useState(
    editing
      ? {
          first_name: customer.first_name,
          last_name: customer.last_name,
          email: customer.email || '',
          address: customer.address || '',
          phones: customer.phones?.length ? customer.phones : [''],
        }
      : EMPTY
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const setPhone = (i, v) =>
    setForm({ ...form, phones: form.phones.map((p, idx) => (idx === i ? v : p)) });
  const removePhone = (i) => {
    const next = form.phones.filter((_, idx) => idx !== i);
    setForm({ ...form, phones: next.length ? next : [''] });
  };

  async function submit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await fetch(
        editing ? `/api/customers/${customer.customer_id}` : '/api/customers',
        {
          method: editing ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...form, phones: form.phones.filter((p) => p.trim()) }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not save customer');
        return;
      }
      onSaved();
    } catch {
      setError('Network error while saving');
    } finally {
      setSaving(false);
    }
  }

  const input =
    'w-full rounded-xl border border-[#F0D5DC] bg-[#FFF6F7] px-3 py-2.5 text-sm text-[#3E2723] focus:border-[#C2386B] focus:outline-none';
  const label = 'mb-1 block text-xs text-[#8A5A6B]';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3E2723]/50 p-4">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="mb-4 font-serif text-xl font-bold text-[#3E2723]">
          {editing ? 'Edit customer' : 'Add customer'}
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>First name</label>
            <input required className={input} value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
          </div>
          <div>
            <label className={label}>Last name</label>
            <input required className={input} value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
          </div>
        </div>

        <label className={`${label} mt-3`}>Email</label>
        <input type="email" className={input} value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} />

        <label className={`${label} mt-3`}>Address</label>
        <input className={input} value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })} />

        <label className={`${label} mt-3`}>Phone number</label>
        <div className="space-y-2">
          {form.phones.map((p, i) => (
            <div key={i} className="flex gap-2">
              <input className={input} value={p} placeholder="03xx xxxxxxx"
                onChange={(e) => setPhone(i, e.target.value)} />
              {form.phones.length > 1 && (
                <button type="button" onClick={() => removePhone(i)}
                  className="rounded-xl bg-[#F9D8E2] px-3 text-sm text-[#8A1F4A]">
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
        <button type="button"
          onClick={() => setForm({ ...form, phones: [...form.phones, ''] })}
          className="mt-3 rounded-full bg-[#F9D8E2] px-4 py-2 text-sm font-semibold text-[#8A1F4A]">
          + Add another phone
        </button>

        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose}
            className="rounded-full bg-[#F9D8E2] px-5 py-2 text-sm font-semibold text-[#8A1F4A]">
            Cancel
          </button>
          <button type="submit" disabled={saving}
            className="rounded-full bg-[#C2386B] px-6 py-2 text-sm font-semibold text-white disabled:opacity-60">
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // null | { customer: obj | null }
  const [selected, setSelected] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // debounced search + reload
  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/customers?q=${encodeURIComponent(search)}`, { signal: ctrl.signal });
        const data = await res.json();
        if (res.ok) {
          setCustomers(data.customers || []);
          setError('');
        } else setError(data.error || 'Failed to load customers');
      } catch (e) {
        if (e.name !== 'AbortError') setError('Network error while loading customers');
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [search, reloadKey]);

  const loadOrders = useCallback(async (customer) => {
    setSelected(customer);
    setLoadingOrders(true);
    setOrders([]);
    try {
      const res = await fetch(`/api/customers?customerId=${customer.customer_id}`);
      const data = await res.json();
      if (res.ok) setOrders(data.orders || []);
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  function handleSaved() {
    const editedId = modal?.customer?.customer_id;
    setModal(null);
    setReloadKey((k) => k + 1);
    if (editedId && selected?.customer_id === editedId) setSelected(null);
  }

  return (
    <div className="p-8 text-[#3E2723]">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-4xl font-bold">Customers</h1>
        <button onClick={() => setModal({ customer: null })}
          className="rounded-full bg-[#C2386B] px-6 py-3 text-sm font-bold text-white">
          + Add customer
        </button>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        {/* Directory */}
        <section className="rounded-2xl border border-[#F0D5DC] bg-white p-5">
          <label className="mb-1 block text-xs text-[#8A5A6B]">Search name or phone</label>
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            className="mb-4 w-full rounded-xl border border-[#F0D5DC] bg-[#FFF6F7] px-3 py-2.5 text-sm focus:border-[#C2386B] focus:outline-none" />

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#F0D5DC] text-[#8A5A6B]">
                  <th className="py-2 pr-3 font-semibold">Name</th>
                  <th className="py-2 pr-3 font-semibold">Phone</th>
                  <th className="py-2 pr-3 font-semibold">Address</th>
                  <th className="py-2 pr-3 font-semibold">Orders</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="py-8 text-center text-[#8A5A6B]">Loading customers...</td></tr>
                ) : customers.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-[#8A5A6B]">No customers found.</td></tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.customer_id}
                      className={`border-b border-[#F7E6EA] ${selected?.customer_id === c.customer_id ? 'bg-[#FFF6F7]' : ''}`}>
                      <td className="py-3 pr-3">{c.first_name} {c.last_name}</td>
                      <td className="py-3 pr-3">{c.phones?.length ? c.phones.join(' / ') : '—'}</td>
                      <td className="py-3 pr-3">{c.address || '—'}</td>
                      <td className="py-3 pr-3">{c.order_count}</td>
                      <td className="whitespace-nowrap py-3 text-right">
                        <button onClick={() => setModal({ customer: c })}
                          className="mr-2 rounded-full bg-[#F9D8E2] px-4 py-1.5 text-xs font-semibold text-[#8A1F4A]">
                          Edit
                        </button>
                        <button onClick={() => loadOrders(c)}
                          className="rounded-full bg-[#F9D8E2] px-4 py-1.5 text-xs font-semibold text-[#8A1F4A]">
                          Past orders
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Past orders panel */}
        <aside className="h-fit rounded-2xl border border-[#F0D5DC] bg-white p-5">
          {!selected ? (
            <p className="text-sm text-[#8A5A6B]">Choose “Past orders” on a customer to see their history.</p>
          ) : (
            <>
              <h2 className="mb-3 font-serif text-lg font-bold">
                {selected.first_name} {selected.last_name[0]}. · past orders
              </h2>
              {loadingOrders ? (
                <p className="text-sm text-[#8A5A6B]">Loading...</p>
              ) : orders.length === 0 ? (
                <p className="text-sm text-[#8A5A6B]">No orders yet.</p>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#F0D5DC] text-[#8A5A6B]">
                      <th className="py-2 font-semibold">Order</th>
                      <th className="py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.order_id} className="border-b border-[#F7E6EA]">
                        <td className="py-2.5">#{o.order_id} · {shortDate(o.scheduled_date)}</td>
                        <td className="py-2.5"><StatusPill status={o.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </aside>
      </div>

      {modal && (
        <CustomerModal customer={modal.customer} onClose={() => setModal(null)} onSaved={handleSaved} />
      )}
    </div>
  );
}