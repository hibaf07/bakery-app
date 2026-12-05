'use client';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { input, label, card, btnSoft, btnPrimary, th, rs, Pill, Modal } from '@/components/ui';

export default function OrderDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [pay, setPay] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(
    () => api(`/api/orders/${id}`).then(setData).catch((e) => setError(e.message)),
    [id]
  );
  useEffect(() => {
    load();
  }, [load]);

  if (!data) return <p className="p-8 text-[#3E2723]">{error || 'Loading...'}</p>;
  const { order, items, payments, staff } = data;
  const canRefund = order.paid > 0 && !['ready', 'delivered', 'collected'].includes(order.status);
  const setP = (k) => (e) => setPay({ ...pay, [k]: e.target.value });

  async function update(body) {
    setError('');
    try {
      await api(`/api/orders/${id}`, { method: 'PATCH', body });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  function openPayment(type) {
    const half = Math.max(order.total / 2 - order.paid, 0);
    const amount = type === 'refund' ? order.paid : type === 'advance' && half ? half : order.amount_owed;
    setPay({ payment_type: type, amount, method: 'cash' });
  }

  async function savePayment() {
    await api(`/api/orders/${id}`, { method: 'POST', body: pay });
    setPay(null);
    await load();
  }

  return (
    <div className="max-w-3xl p-8 text-[#3E2723]">
      <style>{'@media print { aside { display: none !important; } }'}</style>

      <Link href="/orders" className="text-sm underline print:hidden">Back to orders</Link>
      <div className="my-4 flex items-center justify-between">
        <h1 className="font-serif text-3xl font-bold">Order #{order.order_id}</h1>
        <div className="flex items-center gap-3">
          <Pill tone="amber">{order.status}</Pill>
          <button onClick={() => window.print()} className={`${btnSoft} print:hidden`}>Print summary</button>
        </div>
      </div>

      {error && <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className={`${card} mb-4 text-sm leading-7`}>
        <div><b>Customer:</b> {order.customer} {order.phones && `(${order.phones})`}</div>
        <div><b>Ordered:</b> {order.order_date} | <b>Scheduled:</b> {order.scheduled_date}</div>
        <div className="capitalize"><b>Type:</b> {order.order_type}</div>
        {order.delivery_address && <div><b>Address:</b> {order.delivery_address}</div>}
        <div><b>Design notes:</b> {order.design_notes || 'None'}</div>
      </div>

      <div className={`${card} mb-4`}>
        <table className="w-full text-left text-sm">
          <thead>
            <tr><th className={th}>Item</th><th className={th}>Qty</th><th className={th}>Price</th><th className={th}>Amount</th></tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.item_no} className="border-t border-[#F0D5DC]">
                <td className="py-2">{i.name}</td><td>{i.quantity}</td>
                <td>{rs(i.unit_price)}</td><td>{rs(i.quantity * i.unit_price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-3 text-right text-sm">
          <div>Total: <b>{rs(order.total)}</b></div>
          <div>Paid: {rs(order.paid)}</div>
          <div>Owed: {rs(order.amount_owed)}</div>
        </div>
      </div>

      <div className={`${card} mb-4 text-sm`}>
        <h2 className="mb-2 font-semibold">Payments</h2>
        {payments.map((p) => (
          <div key={p.payment_id} className="flex justify-between border-t border-[#F0D5DC] py-2 capitalize">
            <span>{p.pay_date} | {p.payment_type} | {p.method}</span>
            <span>{rs(p.amount)}</span>
          </div>
        ))}
        {!payments.length && <p className="text-[#8A5A6B]">No payments yet.</p>}
        <div className="mt-3 flex gap-2 print:hidden">
          {order.amount_owed > 0 && order.status !== 'cancelled' && (
            <>
              <button className={btnSoft} onClick={() => openPayment('advance')}>Record advance</button>
              <button className={btnSoft} onClick={() => openPayment('balance')}>Record balance</button>
            </>
          )}
          {canRefund && <button className={btnSoft} onClick={() => openPayment('refund')}>Refund</button>}
        </div>
      </div>

      <div className={`${card} print:hidden`}>
        <label className={label}>Assigned to</label>
        <select className={input} value={order.emp_id} onChange={(e) => update({ emp_id: Number(e.target.value) })}>
          {staff.map((s) => (
            <option key={s.emp_id} value={s.emp_id}>{s.name} ({s.role})</option>
          ))}
        </select>
        <div className="mt-3 flex gap-2">
          {order.next.map((s) => (
            <button key={s} className={`${btnPrimary} capitalize`}
              onClick={() => (s !== 'cancelled' || window.confirm('Cancel this order?')) && update({ status: s })}>
              {s === 'cancelled' ? 'Cancel order' : `Mark ${s}`}
            </button>
          ))}
        </div>
      </div>

      {pay && (
        <Modal title={`Record ${pay.payment_type}`} onClose={() => setPay(null)} onSubmit={savePayment}>
          <label className={label}>Amount (Rs)</label>
          <input type="number" min="0.01" step="0.01" required className={input} value={pay.amount} onChange={setP('amount')} />
          <label className={`${label} mt-3`}>Method</label>
          <select className={input} value={pay.method} onChange={setP('method')}>
            <option value="cash">Cash</option>
            <option value="online">Online</option>
            <option value="e-card">E-card</option>
          </select>
        </Modal>
      )}
    </div>
  );
}
