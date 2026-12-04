'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { input, label, card, th, rs } from '@/components/ui';

const iso = (d) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};
const short = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

function weekLabel(startStr) {
  const s = new Date(startStr + 'T00:00:00');
  const e = new Date(s);
  e.setDate(e.getDate() + 6);
  return `${short(s)} – ${short(e)}`;
}

export default function ReportsPage() {
  const now = new Date();
  const [from, setFrom] = useState(iso(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [to, setTo] = useState(iso(new Date(now.getFullYear(), now.getMonth() + 1, 0)));
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const run = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api(`/api/reports?from=${from}&to=${to}`));
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => { run(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="p-8 text-[#3E2723]">
      <h1 className="mb-6 font-serif text-4xl font-bold">Reports</h1>

      <div className="mb-4 flex items-end gap-3">
        <div>
          <label className={label}>From</label>
          <input type="date" className={input} value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className={label}>To</label>
          <input type="date" className={input} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <button onClick={run} disabled={loading}
          className="rounded-full bg-[#C2386B] px-7 py-3 text-sm font-semibold text-white disabled:opacity-60">
          {loading ? 'Running...' : 'Run'}
        </button>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={card}>
          <h2 className="mb-3 font-serif text-xl font-bold">Sales by week</h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#F0D5DC] text-[#8A5A6B]">
                <th className={th}>Week</th><th className={th}>Orders</th><th className={th}>Sales</th>
              </tr>
            </thead>
            <tbody>
              {!data || data.weekly.length === 0 ? (
                <tr><td colSpan={3} className="py-6 text-center text-[#8A5A6B]">No sales in this range.</td></tr>
              ) : data.weekly.map((w) => (
                <tr key={w.week_start} className="border-b border-[#F7E6EA]">
                  <td className="py-3 pr-3">{weekLabel(w.week_start)}</td>
                  <td className="py-3 pr-3">{w.orders}</td>
                  <td className="py-3">{rs(w.sales)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className={card}>
          <h2 className="mb-3 font-serif text-xl font-bold">Top products</h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#F0D5DC] text-[#8A5A6B]">
                <th className={th}>Product</th><th className={th}>Sold</th>
              </tr>
            </thead>
            <tbody>
              {!data || data.top.length === 0 ? (
                <tr><td colSpan={2} className="py-6 text-center text-[#8A5A6B]">No products sold in this range.</td></tr>
              ) : data.top.map((p) => (
                <tr key={p.name} className="border-b border-[#F7E6EA]">
                  <td className="py-3 pr-3">{p.name}</td>
                  <td className="py-3">{p.sold}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}