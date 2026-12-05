import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { fail } from '@/lib/http';

const ORDERS_CTE = `
  WITH o AS (
    SELECT o.order_id, o.scheduled_date,
           LOWER(REPLACE(o.status, ' ', '_')) AS st,
           COALESCE((SELECT SUM(oi.quantity * oi.unit_price) FROM order_item oi
                     WHERE oi.order_id = o.order_id), 0) AS total,
           COALESCE((SELECT SUM(CASE WHEN LOWER(p.payment_type) = 'refund' THEN -p.amount ELSE p.amount END)
                     FROM payment p WHERE p.order_id = o.order_id), 0) AS paid
    FROM orders o
  )`;

export async function GET() {
  try {
    const kpi = await db.query(`
      ${ORDERS_CTE}
      SELECT
        COUNT(*) FILTER (WHERE st NOT IN ('delivered','cancelled'))::int AS active_orders,
        COUNT(*) FILTER (WHERE st NOT IN ('delivered','cancelled')
                           AND scheduled_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 7)::int AS due_in_7_days,
        COUNT(*) FILTER (WHERE st = 'ready')::int AS ready,
        COALESCE(SUM(total - paid) FILTER (WHERE st NOT IN ('delivered','cancelled')), 0)::float8 AS outstanding
      FROM o;`);

    const production = await db.query(`
      SELECT o.order_id, LOWER(REPLACE(o.status, ' ', '_')) AS status,
             STRING_AGG(p.name || CASE WHEN oi.quantity > 1 THEN ' x' || oi.quantity ELSE '' END, ', ') AS item
      FROM orders o
      JOIN order_item oi ON oi.order_id = o.order_id
      JOIN product p ON p.product_id = oi.product_id
      WHERE LOWER(REPLACE(o.status, ' ', '_')) IN ('confirmed','in_progress','ready')
        AND (o.scheduled_date = CURRENT_DATE OR LOWER(REPLACE(o.status, ' ', '_')) = 'in_progress')
      GROUP BY o.order_id, o.status
      ORDER BY o.scheduled_date, o.order_id
      LIMIT 10;`);

    const low = await db.query(`
      SELECT ingredient_id, name, unit, stock_qty::float8 AS stock_qty, reorder_level::float8 AS reorder_level
      FROM ingredient WHERE stock_qty <= reorder_level ORDER BY name;`);

    return NextResponse.json({
      kpi: { ...kpi.rows[0], low_stock: low.rows.length },
      production: production.rows,
      lowStock: low.rows,
    });
  } catch (err) {
    return fail('GET /api/dashboard', err);
  }
}