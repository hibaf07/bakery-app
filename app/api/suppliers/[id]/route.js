import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { fail } from '@/lib/http';
import { updateSupplier } from '@/lib/queries/suppliers';

export async function PUT(req, { params }) {
  try {
    const { id: raw } = await params;
    const id = Number(raw);
    if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    const b = await req.json();
    if (!b.name?.trim()) return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    const supplier = await updateSupplier(db, id, b);
    if (!supplier) return NextResponse.json({ error: 'Supplier not found' }, { status: 404 });
    return NextResponse.json({ supplier });
  } catch (err) {
    if (err.code === '23505') return NextResponse.json({ error: 'Supplier already exists' }, { status: 409 });
    return fail('PUT /api/suppliers/[id]', err);
  }
}