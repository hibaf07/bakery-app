import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { fail } from '@/lib/http';

const bad = (error) => NextResponse.json({ error }, { status: 400 });

// ready delivery orders
export async function GET() {
  try {
    const { rows } = await db.query(
      `SELECT o.order_id, o.delivery_address, o.design_notes, s.customer,
              s.amount_owed::float8,
              to_char(o.scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
              (SELECT string_agg(phone, ', ') FROM customer_phone p
                WHERE p.customer_id = o.customer_id) AS phones
       FROM orders o JOIN order_summary s USING (order_id)
       WHERE o.order_type = 'delivery' AND o.status = 'ready'
       ORDER BY o.scheduled_date, o.order_id`
    );
    return NextResponse.json({ orders: rows });
  } catch (err) {
    return fail('GET /api/rider', err);
  }
}

// record the balance (if any) and mark delivered, in one transaction
export async function POST(req) {
  let client;
  try {
    const b = await req.json();
    const id = Number(b.order_id);
    if (!Number.isInteger(id) || id <= 0) return bad('Invalid order');
    if (!['cash', 'online', 'e-card'].includes(b.method)) return bad('Choose a payment method');

    client = await db.connect();
    await client.query('BEGIN');
    const found = await client.query(
      `SELECT 1 FROM orders
       WHERE order_id = $1 AND order_type = 'delivery' AND status = 'ready' FOR UPDATE`,
      [id]
    );
    if (!found.rowCount) {
      await client.query('ROLLBACK');
      return bad('This order is not waiting for delivery');
    }
    const { rows } = await client.query(
      'SELECT amount_owed FROM order_summary WHERE order_id = $1',
      [id]
    );
    if (Number(rows[0].amount_owed) > 0) {
      await client.query('CALL record_payment($1, $2, $3, $4)', [id, 'balance', rows[0].amount_owed, b.method]);
    }
    await client.query("UPDATE orders SET status = 'delivered' WHERE order_id = $1", [id]);
    await client.query('COMMIT');
    return NextResponse.json({ ok: true });
  } catch (err) {
    await client?.query('ROLLBACK');
    return fail('POST /api/rider', err);
  } finally {
    client?.release();
  }
}
