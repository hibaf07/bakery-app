import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { fail } from '@/lib/http';
import { COOKIE, readToken } from '@/lib/session';
import { createOrder, listOrders } from '@/lib/queries/orders';

const bad = (error) => NextResponse.json({ error }, { status: 400 });
const positive = (n) => Number.isInteger(Number(n)) && Number(n) > 0;

export async function GET(req) {
  try {
    const p = new URL(req.url).searchParams;
    const orders = await listOrders(db, {
      q: p.get('q') ?? '',
      status: p.get('status') ?? '',
      type: p.get('type') ?? '',
    });
    return NextResponse.json({ orders });
  } catch (err) {
    return fail('GET /api/orders', err);
  }
}

export async function POST(req) {
  try {
    const user = readToken(req.cookies.get(COOKIE)?.value);
    if (!user) return NextResponse.json({ error: 'Please log in' }, { status: 401 });

    const b = await req.json();
    if (!positive(b.customer_id)) return bad('Choose a customer');
    if (!b.scheduled_date) return bad('Choose a scheduled date');
    if (!['pickup', 'delivery'].includes(b.order_type)) return bad('Choose pickup or delivery');
    if (b.order_type === 'delivery' && !b.delivery_address?.trim()) return bad('Enter the delivery address');
    if (!Array.isArray(b.items) || !b.items.length) return bad('Add at least one item');
    if (!b.items.every((i) => positive(i.product_id) && positive(i.quantity))) {
      return bad('Each item needs a product and a quantity of 1 or more');
    }

    return NextResponse.json({ order_id: await createOrder(db, b, user.id) }, { status: 201 });
  } catch (err) {
    // orders_check1 is the one-week notice rule in schema.sql
    if (err.constraint === 'orders_check1') return bad('Orders need at least 7 days notice');
    return fail('POST /api/orders', err);
  }
}
