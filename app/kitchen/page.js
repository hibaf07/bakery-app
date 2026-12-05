'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { input, label, card, btnSoft, btnPrimary, Pill, Modal } from '@/components/ui';

export default function KitchenPage() {
  const [orders, setOrders] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [usage, setUsage] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(
    () =>
      api('/api/kitchen')
        .then((d) => {
          setOrders(d.orders);
          setIngredients(d.ingredients);
        })
        .catch((e) => setError(e.message)),
    []
  );
  useEffect(() => {
    load();
  }, [load]);

  async function move(order_id, status) {
    setError('');
    try {
      await api('/api/kitchen', { method: 'PATCH', body: { order_id, status } });
    } catch (e) {
      setError(e.message);
    }
    await load();
  }

  async function saveUsage() {
    await api('/api/kitchen', { method: 'POST', body: usage });
    setUsage(null);
    await load();
  }

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' });
    window.location.assign('/login');
  }

  const setU = (k) => (e) => setUsage({ ...usage, [k]: e.target.value });

  return (
    <div className="min-h-screen bg-[#FDF0F0] p-8 text-[#3E2723]">
      <div className="mx-auto max-w-3xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-serif text-3xl font-bold">Kitchen prep queue</h1>
          <div className="flex gap-2">
            <button className={btnSoft} onClick={() => setUsage({ ingredient_id: '', quantity: '' })}>
              Log extra usage
            </button>
            <button className={btnSoft} onClick={logout}>Log out</button>
          </div>
        </div>

        {error && <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        {orders.map((o) => (
          <div key={o.order_id} className={`${card} mb-3 text-sm`}>
            <div className="mb-2 flex justify-between">
              <b>Order #{o.order_id} | due {o.scheduled_date}</b>
              <Pill tone="amber">{o.status}</Pill>
            </div>
            <p>{o.items}</p>
            <p className="my-2"><b>Design notes:</b> {o.design_notes || 'None'}</p>
            <button className={btnPrimary}
              onClick={() => move(o.order_id, o.status === 'confirmed' ? 'in progress' : 'ready')}>
              {o.status === 'confirmed' ? 'Start prep' : 'Mark ready'}
            </button>
          </div>
        ))}
        {!orders.length && <p className="text-sm">Nothing to prepare.</p>}
      </div>

      {usage && (
        <Modal title="Log extra ingredient usage" onClose={() => setUsage(null)} onSubmit={saveUsage}>
          <label className={label}>Ingredient</label>
          <select required className={input} value={usage.ingredient_id} onChange={setU('ingredient_id')}>
            <option value="">Choose an ingredient</option>
            {ingredients.map((i) => (
              <option key={i.ingredient_id} value={i.ingredient_id}>
                {i.name} ({i.stock_qty} {i.unit} left)
              </option>
            ))}
          </select>
          <label className={`${label} mt-3`}>Quantity used (in the unit shown)</label>
          <input type="number" min="0.01" step="0.01" required className={input}
            value={usage.quantity} onChange={setU('quantity')} />
        </Modal>
      )}
    </div>
  );
}
