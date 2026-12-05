import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { fail } from '@/lib/http';
import { updateOrder, RuleError } from '@/lib/queries/orderDetail';

const bad = (error) => NextResponse.json({ error }, { status: 400 });

// prep queue and ingredient stock
export async function GET() {
  try {
    const orders = await db.query(
      `SELECT o.order_id, o.status, o.design_notes,
              to_char(o.scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
              (SELECT string_agg(i.quantity || ' x ' || p.name, ', ' ORDER BY i.item_no)
                 FROM order_item i JOIN product p USING (product_id)
                WHERE i.order_id = o.order_id) AS items
       FROM orders o
       WHERE o.status IN ('confirmed', 'in progress')
       ORDER BY o.scheduled_date, o.order_id`
    );
    const ingredients = await db.query(
      'SELECT ingredient_id, name, unit, stock_qty::float8 FROM ingredient ORDER BY name'
    );
    return NextResponse.json({ orders: orders.rows, ingredients: ingredients.rows });
  } catch (err) {
    return fail('GET /api/kitchen', err);
  }
}

// Start prep / Mark ready
export async function PATCH(req) {
  try {
    const { order_id, status } = await req.json();
    if (!['in progress', 'ready'].includes(status)) return bad('Not allowed from the kitchen');
    await updateOrder(db, Number(order_id), { status });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof RuleError) return bad(err.message);
    if (err.constraint === 'ingredient_stock_qty_check') return bad('Not enough ingredient stock to start this order');
    return fail('PATCH /api/kitchen', err);
  }
}

// extra usage (spills, waste); recipe amounts are deducted by trg_deduct_stock
export async function POST(req) {
  try {
    const b = await req.json();
    const id = Number(b.ingredient_id);
    const qty = Number(b.quantity);
    if (!Number.isInteger(id) || id <= 0 || !(qty >= 0.01)) return bad('Choose an ingredient and a quantity');
    const { rowCount } = await db.query(
      `UPDATE ingredient SET stock_qty = stock_qty - $2
       WHERE ingredient_id = $1 AND stock_qty >= $2`,
      [id, qty]
    );
    if (!rowCount) return bad('Not enough stock for that quantity');
    return NextResponse.json({ ok: true });
  } catch (err) {
    return fail('POST /api/kitchen', err);
  }
}
