import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { fail } from '@/lib/http';
import { listEmployees, createEmployee, ROLES } from '@/lib/queries/employees';

export async function GET() {
  try {
    return NextResponse.json({ employees: await listEmployees(db) });
  } catch (err) {
    return fail('GET /api/employees', err);
  }
}

export async function POST(req) {
  try {
    const b = await req.json();
    if (!b.name?.trim() || !b.username?.trim() || !ROLES.includes(b.role)) {
      return NextResponse.json({ error: 'Name, role and username are required' }, { status: 400 });
    }
    if (!b.password || b.password.length < 6) {
      return NextResponse.json({ error: 'Temporary password must be at least 6 characters' }, { status: 400 });
    }
    return NextResponse.json({ employee: await createEmployee(db, b) }, { status: 201 });
  } catch (err) {
    if (err.code === '23505') return NextResponse.json({ error: 'Username already taken' }, { status: 409 });
    return fail('POST /api/employees', err);
  }
}