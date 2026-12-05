'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Modal, input, label, card, btnSoft, btnPrimary, th } from '@/components/ui';

const ROLES = ['Owner', 'Kitchen helper', 'Rider'];
const EMPTY = { name: '', role: 'Rider', phone: '', username: '', password: '' };

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});

  const load = useCallback(async () => {
    try {
      const d = await api('/api/employees');
      setEmployees(d.employees);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function add(e) {
    e.preventDefault();
    setAdding(true);
    try {
      await api('/api/employees', { method: 'POST', body: form });
      setForm(EMPTY);
      setError('');
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setAdding(false);
    }
  }

  async function toggle(emp) {
    try {
      await api(`/api/employees/${emp.employee_id}`, { method: 'PATCH', body: { active: !emp.active } });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  function openEdit(emp) {
    setEditing(emp);
    setEditForm({ name: emp.name, role: emp.role, phone: emp.phone || '', password: '' });
  }

  async function saveEdit() {
    await api(`/api/employees/${editing.employee_id}`, { method: 'PUT', body: editForm });
    setEditing(null);
    load();
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const setE = (k) => (e) => setEditForm({ ...editForm, [k]: e.target.value });

  return (
    <div className="p-8 text-[#3E2723]">
      <h1 className="mb-6 font-serif text-4xl font-bold">Employees</h1>

      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      <section className={`${card} mb-4`}>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#F0D5DC] text-[#8A5A6B]">
              <th className={th}>Name</th><th className={th}>Role</th><th className={th}>Username</th>
              <th className={th}>Phone</th><th className={th}>Active</th><th />
            </tr>
          </thead>
          <tbody>
            {employees.map((emp) => (
              <tr key={emp.employee_id} className="border-b border-[#F7E6EA]">
                <td className="py-3 pr-3">{emp.name}</td>
                <td className="py-3 pr-3">{emp.role}</td>
                <td className="py-3 pr-3">{emp.username}</td>
                <td className="py-3 pr-3">{emp.phone || '—'}</td>
                <td className="py-3 pr-3">{emp.active ? 'Yes' : 'No'}</td>
                <td className="whitespace-nowrap py-3 text-right">
                  <button onClick={() => openEdit(emp)} className={`${btnSoft} mr-2`}>Edit</button>
                  {emp.role !== 'Owner' && (
                    <button onClick={() => toggle(emp)} className={btnSoft}>
                      {emp.active ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <form onSubmit={add} className={card}>
        <h2 className="mb-3 font-serif text-lg font-bold">Add employee</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[160px] flex-1">
            <label className={label}>Name</label>
            <input required className={input} value={form.name} onChange={set('name')} />
          </div>
          <div>
            <label className={label}>Role</label>
            <select className={input} value={form.role} onChange={set('role')}>
              {ROLES.map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div className="min-w-[160px] flex-1">
            <label className={label}>Phone</label>
            <input className={input} value={form.phone} onChange={set('phone')} />
          </div>
          <div className="min-w-[160px] flex-1">
            <label className={label}>Username</label>
            <input required className={input} value={form.username} onChange={set('username')} />
          </div>
          <div className="min-w-[160px] flex-1">
            <label className={label}>Temporary password</label>
            <input required type="text" className={input} value={form.password} onChange={set('password')} />
          </div>
          <button type="submit" disabled={adding} className={btnPrimary}>{adding ? 'Saving...' : 'Save'}</button>
        </div>
      </form>

      {editing && (
        <Modal title={`Edit · ${editing.username}`} onClose={() => setEditing(null)} onSubmit={saveEdit}>
          <label className={label}>Name</label>
          <input required className={input} value={editForm.name} onChange={setE('name')} />
          <label className={`${label} mt-3`}>Role</label>
          <select className={input} value={editForm.role} onChange={setE('role')}>
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </select>
          <label className={`${label} mt-3`}>Phone</label>
          <input className={input} value={editForm.phone} onChange={setE('phone')} />
          <label className={`${label} mt-3`}>New password (leave blank to keep current)</label>
          <input type="text" className={input} value={editForm.password} onChange={setE('password')} />
        </Modal>
      )}
    </div>
  );
}