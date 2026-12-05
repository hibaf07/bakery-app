'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Modal, input, label, card, btnSoft, btnPrimary, th, rs } from '@/components/ui';

const CATEGORIES = ['Cakes', 'Cupcakes', 'Pastries', 'Other'];

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [selected, setSelected] = useState(null);
  const [rows, setRows] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', category: 'Cakes', base_price: '' });
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const loadProducts = useCallback(async () => {
    try {
      const d = await api('/api/products');
      setProducts(d.products);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    loadProducts();
    api('/api/inventory').then((d) => setIngredients(d.ingredients)).catch(() => {});
  }, [loadProducts]);

  async function selectProduct(p) {
    setSelected(p);
    setMsg('');
    try {
      const d = await api(`/api/products/${p.product_id}/recipe`);
      setRows(d.recipe.map((r) => ({ ingredient_id: r.ingredient_id, quantity_g: r.quantity_g })));
    } catch (e) {
      setError(e.message);
    }
  }

  function addRow() {
    const used = new Set(rows.map((r) => Number(r.ingredient_id)));
    const next = ingredients.find((i) => !used.has(i.ingredient_id));
    if (!next) return setMsg('All ingredients are already in this recipe.');
    setRows([...rows, { ingredient_id: next.ingredient_id, quantity_g: '' }]);
  }

  const updateRow = (i, patch) => setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  async function saveRecipe() {
    setBusy(true);
    setMsg('');
    try {
      await api(`/api/products/${selected.product_id}/recipe`, { method: 'PUT', body: { items: rows } });
      setMsg('Recipe saved.');
      loadProducts();
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function addProduct() {
    await api('/api/products', { method: 'POST', body: addForm });
    setShowAdd(false);
    setAddForm({ name: '', category: 'Cakes', base_price: '' });
    loadProducts();
  }

  return (
    <div className="p-8 text-[#3E2723]">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-4xl font-bold">Products</h1>
        <button onClick={() => setShowAdd(true)} className="rounded-full bg-[#C2386B] px-6 py-3 text-sm font-bold text-white">
          + Add product
        </button>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={card}>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#F0D5DC] text-[#8A5A6B]">
                <th className={th}>Product</th><th className={th}>Category</th>
                <th className={th}>Base price</th><th className={th}>Recipe</th><th />
              </tr>
            </thead>
            <tbody>
              {products.length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-[#8A5A6B]">No products yet.</td></tr>
              ) : products.map((p) => (
                <tr key={p.product_id}
                  className={`border-b border-[#F7E6EA] ${selected?.product_id === p.product_id ? 'bg-[#FFF6F7]' : ''}`}>
                  <td className="py-3 pr-3">{p.name}</td>
                  <td className="py-3 pr-3">{p.category}</td>
                  <td className="py-3 pr-3">{rs(p.base_price)}</td>
                  <td className="py-3 pr-3">{p.ingredient_count} ingredients</td>
                  <td className="py-3 text-right">
                    <button onClick={() => selectProduct(p)} className={btnSoft}>Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <aside className={`${card} h-fit`}>
          {!selected ? (
            <p className="text-sm text-[#8A5A6B]">Choose “Edit” on a product to edit its recipe.</p>
          ) : (
            <>
              <h2 className="mb-3 font-serif text-lg font-bold">Recipe · {selected.name}</h2>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#F0D5DC] text-[#8A5A6B]">
                    <th className={th}>Ingredient</th><th className={th}>Qty (g)</th><th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} className="border-b border-[#F7E6EA]">
                      <td className="py-2 pr-3">
                        <select className={input} value={r.ingredient_id}
                          onChange={(e) => updateRow(i, { ingredient_id: Number(e.target.value) })}>
                          {ingredients.map((ing) => (
                            <option key={ing.ingredient_id} value={ing.ingredient_id}>{ing.name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 pr-3">
                        <input type="number" min="0" className={input} value={r.quantity_g}
                          onChange={(e) => updateRow(i, { quantity_g: e.target.value })} />
                      </td>
                      <td className="py-2 text-right">
                        <button onClick={() => setRows(rows.filter((_, idx) => idx !== i))} className={btnSoft}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-4 flex items-center gap-2">
                <button onClick={addRow} className="rounded-full bg-[#F9D8E2] px-4 py-2 text-sm font-semibold text-[#8A1F4A]">
                  + Add ingredient
                </button>
                <button onClick={saveRecipe} disabled={busy} className={btnPrimary}>
                  {busy ? 'Saving...' : 'Save recipe'}
                </button>
              </div>
              {msg && <p className="mt-3 text-sm text-[#8A5A6B]">{msg}</p>}
            </>
          )}
        </aside>
      </div>

      {showAdd && (
        <Modal title="Add product" onClose={() => setShowAdd(false)} onSubmit={addProduct}>
          <label className={label}>Name</label>
          <input required className={input} value={addForm.name}
            onChange={(e) => setAddForm({ ...addForm, name: e.target.value })} />
          <label className={`${label} mt-3`}>Category</label>
          <select className={input} value={addForm.category}
            onChange={(e) => setAddForm({ ...addForm, category: e.target.value })}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <label className={`${label} mt-3`}>Base price (Rs)</label>
          <input required type="number" min="0" className={input} value={addForm.base_price}
            onChange={(e) => setAddForm({ ...addForm, base_price: e.target.value })} />
        </Modal>
      )}
    </div>
  );
}