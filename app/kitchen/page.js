'use client';
import { api } from '@/lib/api';
import { btnPrimary } from '@/components/ui';

// Placeholder until the kitchen prep queue (A5) is built
export default function KitchenPage() {
  async function logout() {
    await api('/api/auth/logout', { method: 'POST' });
    window.location.assign('/login');
  }
  return (
    <div className="min-h-screen bg-[#FDF0F0] p-8 text-[#3E2723]">
      <h1 className="mb-4 font-serif text-3xl font-bold">Kitchen</h1>
      <p className="mb-4">Coming next.</p>
      <button onClick={logout} className={btnPrimary}>Log out</button>
    </div>
  );
}
