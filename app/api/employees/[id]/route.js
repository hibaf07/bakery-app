import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { fail } from '@/lib/http';
import { updateEmployee, setEmployeeActive, ROLES } from '@/lib/queries/employees';

async function getId(params) {
  const { id } = await params;
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function PUT(req, { params }) {
  try {
    const id = await getId(params);
    if (!id) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    const b = await req.json();
    if (!b.name?.trim() || !ROLES.includes(b.role)) {
      return NextResponse.json({ error: 'Name and role are required' }, { status: 400 });
    }
    if (b.password && b.password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }
    const employee = await updateEmployee(db, id, b);
    if (!employee) return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
    return NextResponse.json({ employee });
  } catch (err) {
    return fail('PUT /api/employees/[id]', err);
  }
}

// Deactivate / reactivate
export async function PATCH(req, { params }) {
  try {
    const id = await getId(params);
    if (!id) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    const { active } = await req.json();
    const employee = await setEmployeeActive(db, id, Boolean(active));
    if (!employee) return NextResponse.json({ error: 'Not found (the owner cannot be deactivated)' }, { status: 404 });
    return NextResponse.json({ employee });
  } catch (err) {
    return fail('PATCH /api/employees/[id]', err);
  }
}