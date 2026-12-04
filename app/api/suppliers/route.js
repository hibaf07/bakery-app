import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { fail } from '@/lib/http';
import { listSuppliers, createSupplier } from '@/lib/queries/suppliers';

export async function GET() {
  try {
    return NextResponse.json({ suppliers: await listSuppliers(db) });
  } catch (err) {
    return fail('GET /api/suppliers', err);
  }
}

export async function POST(req) {
  try {
    const b = await req.json();
    if (!b.name?.trim()) return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    return NextResponse.json({ supplier: await createSupplier(db, b) }, { status: 201 });
  } catch (err) {
    if (err.code === '23505') return NextResponse.json({ error: 'Supplier already exists' }, { status: 409 });
    return fail('POST /api/suppliers', err);
  }
}