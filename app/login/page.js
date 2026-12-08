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
    <div className="relative flex min-h-screen items-center justify-center bg-[#FDF0F0] p-4">
      {/* background picture, fitted to the page */}
      <div
        className="fixed inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/login-bg.jpg')" }}
      />

      {/* gradient frame */}
      <div className="relative w-full max-w-lg rounded-[1.75rem] bg-gradient-to-br from-[#C0386A] via-[#F4B860] to-[#3E2723] p-[5px] shadow-[0_20px_60px_rgba(190,40,100,0.35)]">
        {/* login box */}
        <form
          onSubmit={submit}
          className={`${card} relative w-full !rounded-3xl !border-0 !shadow-none p-10`}
        >
          <h1 className="mb-8 text-center font-serif text-4xl font-bold text-[#3E2723]">Sweet Crumb</h1>

          <label className={label} htmlFor="username">Username</label>
          <input id="username" required className={`${input} !py-3 !text-base !border-2 !border-pink-200 focus:!border-[#C0386A] focus:!outline-none focus:!ring-4 focus:!ring-pink-200`} value={form.username} onChange={set('username')} />

          <label className={`${label} mt-5`} htmlFor="password">Password</label>
          <input id="password" type="password" required className={`${input} !py-3 !text-base !border-2 !border-pink-200 focus:!border-[#C0386A] focus:!outline-none focus:!ring-4 focus:!ring-pink-200`} value={form.password} onChange={set('password')} />

          {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

          <button type="submit" disabled={busy} className={`${btnPrimary} mt-5 w-full !py-3 !text-base`}>
            {busy ? 'Logging in...' : 'Log in'}
          </button>
        </form>
      </div>
    </div>
  );
}