import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { fail } from '@/lib/http';
import { getOrder, recordPayment, updateOrder, RuleError } from '@/lib/queries/orderDetail';

const bad = (error, status = 400) => NextResponse.json({ error }, { status });

async function getId(params) {
  const n = Number((await params).id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function handle(label, err) {
  if (err instanceof RuleError) return bad(err.message);
  if (err.constraint === 'ingredient_stock_qty_check') return bad('Not enough ingredient stock to start this order');
  if (err.code === 'P0001') return bad(err.message); // raised by a trigger
  return fail(label, err);
}

export async function GET(req, { params }) {
  try {
    const id = await getId(params);
    const data = id && (await getOrder(db, id));
    return data ? NextResponse.json(data) : bad('Order not found', 404);
  } catch (err) {
    return handle('GET /api/orders/[id]', err);
  }
}

// record a payment
export async function POST(req, { params }) {
  try {
    const id = await getId(params);
    if (!id) return bad('Invalid order');
    const b = await req.json();
    const amount = Number(b.amount);
    if (!['advance', 'balance', 'refund'].includes(b.payment_type)) return bad('Choose a payment type');
    if (!['cash', 'online', 'e-card'].includes(b.method)) return bad('Choose a payment method');
    if (!(amount > 0)) return bad('Enter an amount above 0');
    await recordPayment(db, id, { ...b, amount });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return handle('POST /api/orders/[id]', err);
  }
}

// change status or assigned employee
export async function PATCH(req, { params }) {
  try {
    const id = await getId(params);
    if (!id) return bad('Invalid order');
    await updateOrder(db, id, await req.json());
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handle('PATCH /api/orders/[id]', err);
  }
}
