import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { listCustomers, createCustomer, getCustomerOrders } from '@/lib/queries/customers';
import { fail } from '@/lib/http';

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const customerId = searchParams.get('customerId');

    if (customerId) {
      const id = Number(customerId);
      if (!Number.isInteger(id) || id <= 0) {
        return NextResponse.json({ error: 'Invalid customerId' }, { status: 400 });
      }
      return NextResponse.json({ orders: await getCustomerOrders(db, id) });
    }

    const customers = await listCustomers(db, searchParams.get('q') || '');
    return NextResponse.json({ customers });
  } catch (err) {
    return fail('GET /api/customers', err);
  }
}

export async function POST(req) {
  try {
    const body = await req.json();
    if (!body.first_name?.trim() || !body.last_name?.trim()) {
      return NextResponse.json({ error: 'First name and last name are required' }, { status: 400 });
    }
    const phones = Array.isArray(body.phones) ? body.phones : [];
    const customer = await createCustomer(db, { ...body, phones });
    return NextResponse.json({ customer }, { status: 201 });
  } catch (err) {
    if (err.code === '23505') {
      return NextResponse.json({ error: 'Email already exists' }, { status: 409 });
    }
    return fail('POST /api/customers', err);
  }
}