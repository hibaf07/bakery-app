import Sidebar from '@/components/Sidebar';

export default function OwnerLayout({ children }) {
  // TODO: replace with the real logged-in user once Person A's session (A1) works
  const user = { name: 'Saima Rashid', role: 'Owner' };

  return (
    <div className="flex min-h-screen bg-[#FDF0F0]">
      <Sidebar user={user} />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}