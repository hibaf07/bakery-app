import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { updateCustomer } from '@/lib/queries/customers';

export async function PUT(req, { params }) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    }
    const body = await req.json();
    if (!body.first_name?.trim() || !body.last_name?.trim()) {
      return NextResponse.json({ error: 'First name and last name are required' }, { status: 400 });
    }
    const phones = Array.isArray(body.phones) ? body.phones : [];
    const customer = await updateCustomer(db, id, { ...body, phones });
    if (!customer) return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    return NextResponse.json({ customer });
  } catch (err) {
    if (err.code === '23505') {
      return NextResponse.json({ error: 'Email already exists' }, { status: 409 });
    }
    console.error('PUT /api/customers/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update customer' }, { status: 500 });
  }
}