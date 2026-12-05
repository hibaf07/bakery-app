'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Pill, card, th, rs } from '@/components/ui';

const TONE = { pending: 'pink', confirmed: 'amber', in_progress: 'amber', ready: 'green', delivered: 'green', cancelled: 'gray' };
const fmt = (n) => Number(n).toLocaleString('en-US');

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/dashboard').then(setData).catch((e) => setError(e.message));
  }, []);

  const k = data?.kpi;
  const cards = [
    ['Active orders', k?.active_orders],
    ['Due in 7 days', k?.due_in_7_days],
    ['Ready', k?.ready],
    ['Outstanding balance', k ? rs(k.outstanding) : undefined],
    ['Low-stock alerts', k?.low_stock],
  ];

  return (
    <div className="p-8 text-[#3E2723]">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-4xl font-bold">Dashboard</h1>
        <Link href="/orders/new" className="rounded-full bg-[#C2386B] px-6 py-3 text-sm font-bold text-white">
          + New order
        </Link>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {cards.map(([name, value]) => (
          <div key={name} className="rounded-2xl border border-[#F0D5DC] bg-white p-5">
            <div className="font-serif text-3xl font-bold text-[#C2386B]">{value ?? '—'}</div>
            <div className="mt-1 text-sm text-[#8A5A6B]">{name}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={card}>
          <h2 className="mb-3 font-serif text-xl font-bold">Today’s production</h2>
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-[#F0D5DC] text-[#8A5A6B]"><th className={th}>Item</th><th className={th}>Status</th></tr></thead>
            <tbody>
              {!data || data.production.length === 0 ? (
                <tr><td colSpan={2} className="py-6 text-center text-[#8A5A6B]">Nothing in production today.</td></tr>
              ) : data.production.map((p) => (
                <tr key={p.order_id} className="border-b border-[#F7E6EA]">
                  <td className="py-3 pr-3">{p.item}</td>
                  <td className="py-3"><Pill tone={TONE[p.status] || 'gray'}>{p.status.replace(/_/g, ' ')}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className={card}>
          <h2 className="mb-3 font-serif text-xl font-bold">Low-stock ingredients</h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#F0D5DC] text-[#8A5A6B]">
                <th className={th}>Item</th><th className={th}>Stock</th><th className={th}>Reorder at</th>
              </tr>
            </thead>
            <tbody>
              {!data || data.lowStock.length === 0 ? (
                <tr><td colSpan={3} className="py-6 text-center text-[#8A5A6B]">All stock levels are fine.</td></tr>
              ) : data.lowStock.map((i) => (
                <tr key={i.ingredient_id} className="border-b border-[#F7E6EA]">
                  <td className="py-3 pr-3">{i.name}</td>
                  <td className="py-3 pr-3">{fmt(i.stock_qty)} {i.unit}</td>
                  <td className="py-3">{fmt(i.reorder_level)} {i.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}