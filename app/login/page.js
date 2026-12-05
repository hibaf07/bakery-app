'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { input, label, card, btnPrimary } from '@/components/ui';

export default function LoginPage() {
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { home } = await api('/api/auth/login', { method: 'POST', body: form });
      window.location.assign(home);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FDF0F0] p-4">
      <form onSubmit={submit} className={`${card} w-full max-w-sm`}>
        <h1 className="mb-5 text-center font-serif text-2xl font-bold text-[#3E2723]">Sweet Crumb</h1>
        <label className={label} htmlFor="username">Username</label>
        <input id="username" required className={input} value={form.username} onChange={set('username')} />
        <label className={`${label} mt-3`} htmlFor="password">Password</label>
        <input id="password" type="password" required className={input} value={form.password} onChange={set('password')} />
        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={busy} className={`${btnPrimary} mt-5 w-full`}>
          {busy ? 'Logging in...' : 'Log in'}
        </button>
      </form>
    </div>
  );
}
