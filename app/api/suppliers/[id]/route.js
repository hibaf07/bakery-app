import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { fail } from '@/lib/http';
import { updateSupplier ,deleteSupplier } from '@/lib/queries/suppliers';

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

export async function DELETE(_req, { params }) {
  try {
    const { id: raw } = await params;
    const id = Number(raw);
    if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    const deleted = await deleteSupplier(db, id);
    if (!deleted) return NextResponse.json({ error: 'Supplier not found' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err.code === '23503') {
      return NextResponse.json(
        { error: 'This supplier still supplies ingredients. Assign those ingredients to another supplier first.' },
        { status: 409 }
      );
    }
    return fail('DELETE /api/suppliers/[id]', err);
  }
}
