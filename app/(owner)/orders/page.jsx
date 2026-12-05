'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { input, card, btnPrimary, th, rs, Pill } from '@/components/ui';

const STATUSES = ['', 'pending', 'confirmed', 'in progress', 'ready', 'delivered', 'collected', 'cancelled'];
const TONE = {
  pending: 'pink', confirmed: 'amber', 'in progress': 'amber',
  ready: 'green', delivered: 'green', collected: 'green', cancelled: 'gray',
};

export default function OrdersPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let stale = false; // ignore replies to older searches
    api(`/api/orders?${new URLSearchParams({ q, status, type })}`)
      .then((d) => {
        if (!stale) {
          setOrders(d.orders);
          setError('');
        }
      })
      .catch((e) => !stale && setError(e.message));
    return () => {
      stale = true;
    };
  }, [q, status, type]);

  return (
    <div className="p-8 text-[#3E2723]">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="font-serif text-3xl font-bold">Orders</h1>
        <Link href="/orders/new" className={btnPrimary}>+ New order</Link>
      </div>

      <div className="mb-3 flex gap-3">
        <input className={input} placeholder="Search by order ID or customer name"
          value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Fulfillment type" className={`${input} !w-40`}
          value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          <option value="pickup">Pickup</option>
          <option value="delivery">Delivery</option>
        </select>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button key={s} onClick={() => setStatus(s)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize ${
              status === s ? 'bg-[#C2386B] text-white' : 'bg-[#F9D8E2] text-[#8A1F4A]'
            }`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {error && <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className={`${card} overflow-x-auto`}>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#F0D5DC] text-[#8A5A6B]">
              <th className={th}>Order</th><th className={th}>Customer</th><th className={th}>Scheduled</th>
              <th className={th}>Type</th><th className={th}>Status</th><th className={th}>Total</th>
              <th className={th}>Owed</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.order_id} className="border-b border-[#F0D5DC]">
                <td className="py-3 pr-3">
                  <Link href={`/orders/${o.order_id}`} className="font-semibold underline">#{o.order_id}</Link>
                </td>
                <td className="pr-3">{o.customer}</td>
                <td className="pr-3">{o.scheduled_date}</td>
                <td className="pr-3 capitalize">{o.order_type}</td>
                <td className="pr-3"><Pill tone={TONE[o.status]}>{o.status}</Pill></td>
                <td className="pr-3">{rs(o.total)}</td>
                <td>{rs(o.amount_owed)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orders.length && <p className="py-6 text-center text-sm text-[#8A5A6B]">No orders found.</p>}
      </div>
    </div>
  );
}
