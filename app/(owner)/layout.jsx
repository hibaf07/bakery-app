import { cookies } from 'next/headers';
import { COOKIE, readToken } from '@/lib/session';
import Sidebar from '@/components/Sidebar';

export default async function OwnerLayout({ children }) {
  const session = readToken((await cookies()).get(COOKIE)?.value);
  const user = { name: session?.name ?? '', role: 'Owner' };

  return (
    <div className="flex min-h-screen bg-[#FDF0F0]">
      <Sidebar user={user} />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}