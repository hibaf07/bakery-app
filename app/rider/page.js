'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { input, label, card, btnSoft, btnPrimary, rs, Modal } from '@/components/ui';

export default function RiderPage() {
  const [orders, setOrders] = useState([]);
  const [delivery, setDelivery] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(
    () => api('/api/rider').then((d) => setOrders(d.orders)).catch((e) => setError(e.message)),
    []
  );
  useEffect(() => {
    load();
  }, [load]);

  async function confirm() {
    await api('/api/rider', {
      method: 'POST',
      body: { order_id: delivery.order_id, method: delivery.method },
    });
    setDelivery(null);
    await load();
  }

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' });
    window.location.assign('/login');
  }

  return (
    <div className="min-h-screen bg-[#FDF0F0] p-4 text-[#3E2723] sm:p-8">
      <div className="mx-auto max-w-xl">
        <div className="mb-5 flex items-center justify-between">
          <h1 className="font-serif text-3xl font-bold">Deliveries</h1>
          <button className={btnSoft} onClick={logout}>Log out</button>
        </div>

        {error && <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        {orders.map((o) => (
          <div key={o.order_id} className={`${card} mb-3 text-sm leading-7`}>
            <b>Order #{o.order_id} | {o.scheduled_date}</b>
            <div>{o.customer}</div>
            <div><b>Phone:</b> {o.phones || 'None'}</div>
            <div><b>Address:</b> {o.delivery_address}</div>
            <div><b>Handling notes:</b> {o.design_notes || 'None'}</div>
            <div><b>Balance due:</b> {rs(o.amount_owed)}</div>
            <button className={`${btnPrimary} mt-2 w-full`} onClick={() => setDelivery({ ...o, method: 'cash' })}>
              {o.amount_owed > 0 ? 'Record balance & mark delivered' : 'Mark delivered'}
            </button>
          </div>
        ))}
        {!orders.length && <p className="text-sm">No deliveries waiting.</p>}
      </div>

      {delivery && (
        <Modal title={`Deliver order #${delivery.order_id}`} submitLabel="Confirm"
          onClose={() => setDelivery(null)} onSubmit={confirm}>
          <p className="mb-3 text-sm">Amount to collect: <b>{rs(delivery.amount_owed)}</b></p>
          {delivery.amount_owed > 0 && (
            <>
              <label className={label}>Payment method</label>
              <select className={input} value={delivery.method}
                onChange={(e) => setDelivery({ ...delivery, method: e.target.value })}>
                <option value="cash">Cash</option>
                <option value="online">Online</option>
                <option value="e-card">E-card</option>
              </select>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
