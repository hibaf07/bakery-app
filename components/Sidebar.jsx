'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

const LINKS = [
  { href: '/', label: 'Dashboard' },
  { href: '/orders', label: 'Orders' },
  { href: '/customers', label: 'Customers' },
  { href: '/products', label: 'Products' },
  { href: '/inventory', label: 'Inventory' },
  { href: '/suppliers', label: 'Suppliers' },
  { href: '/employees', label: 'Employees' },
  { href: '/reports', label: 'Reports' },
];

export default function Sidebar({ user }) {
  const pathname = usePathname();
  const router = useRouter();

  const isActive = (href) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  async function logout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' }); // Person A's route (A1)
    } catch {}
    router.push('/login');
  }

  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col bg-[#3E2723] p-3 text-[#FDF0F0]">
      <div className="px-3 py-4 font-serif text-2xl font-bold text-white">Sweet Crumb</div>

      <nav className="mt-2 flex flex-col gap-1">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-xl px-3 py-2.5 text-[15px] ${
              isActive(l.href)
                ? 'bg-[#F8C1D5] font-medium text-[#3E2723]'
                : 'text-[#F3DADF] hover:bg-white/10'
            }`}
          >
            {l.label}
          </Link>
        ))}
      </nav>

      <div className="mt-auto">
        <div className="px-3 pb-3 text-sm leading-snug">
          <div>{user.name}</div>
          <div>{user.role}</div>
        </div>
        <button
          onClick={logout}
          className="w-full rounded-xl bg-[#5A423D] py-2.5 text-sm text-white hover:bg-[#6a504a]"
        >
          Log out
        </button>
      </div>
    </aside>
  );
}