'use client';
import { useState } from 'react';

export const input =
  'w-full rounded-xl border border-[#F0D5DC] bg-[#FFF6F7] px-3 py-2.5 text-sm text-[#3E2723] focus:border-[#C2386B] focus:outline-none';
export const label = 'mb-1 block text-xs text-[#8A5A6B]';
export const card = 'rounded-2xl border border-[#F0D5DC] bg-white p-5';
export const btnSoft = 'rounded-full bg-[#F9D8E2] px-4 py-1.5 text-xs font-semibold text-[#8A1F4A]';
export const btnPrimary =
  'rounded-full bg-[#C2386B] px-6 py-2 text-sm font-semibold text-white disabled:opacity-60';
export const th = 'py-2 pr-3 font-semibold';
export const rs = (n) => 'Rs ' + Number(n || 0).toLocaleString('en-US');

export function Pill({ children, tone = 'green' }) {
  const tones = {
    green: 'bg-[#D6EFD9] text-[#1F5A2A]',
    pink: 'bg-[#F9D8E2] text-[#8A1F4A]',
    amber: 'bg-[#FCE5C0] text-[#7A4A00]',
    gray: 'bg-gray-200 text-gray-600',
  };
  return <span className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${tones[tone]}`}>{children}</span>;
}

export function Modal({ title, onClose, onSubmit, children, submitLabel = 'Save', readOnly = false }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handle(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSubmit?.();
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3E2723]/50 p-4">
      <form onSubmit={handle} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="mb-4 font-serif text-xl font-bold text-[#3E2723]">{title}</h2>
        {children}
        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose}
            className="rounded-full bg-[#F9D8E2] px-5 py-2 text-sm font-semibold text-[#8A1F4A]">
            {readOnly ? 'Close' : 'Cancel'}
          </button>
          {!readOnly && (
            <button type="submit" disabled={saving} className={btnPrimary}>
              {saving ? 'Saving...' : submitLabel}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}