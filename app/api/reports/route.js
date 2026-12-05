import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { fail } from '@/lib/http';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    if (!DATE.test(from || '') || !DATE.test(to || '') || from > to) {
      return NextResponse.json({ error: 'Choose a valid From and To date' }, { status: 400 });
    }

    const weekly = await db.query(
      `SELECT TO_CHAR(DATE_TRUNC('week', o.order_date), 'YYYY-MM-DD') AS week_start,
              COUNT(DISTINCT o.order_id)::int AS orders,
              COALESCE(SUM(oi.quantity * oi.unit_price), 0)::float8 AS sales
       FROM orders o LEFT JOIN order_item oi ON oi.order_id = o.order_id
       WHERE o.order_date::date BETWEEN $1 AND $2
         AND LOWER(o.status) <> 'cancelled'
       GROUP BY 1 ORDER BY 1;`,
      [from, to]
    );

    const top = await db.query(
      `SELECT p.name, SUM(oi.quantity)::int AS sold
       FROM order_item oi
       JOIN orders o ON o.order_id = oi.order_id
       JOIN product p ON p.product_id = oi.product_id
       WHERE o.order_date::date BETWEEN $1 AND $2
         AND LOWER(o.status) <> 'cancelled'
       GROUP BY p.name ORDER BY sold DESC LIMIT 10;`,
      [from, to]
    );

    return NextResponse.json({ weekly: weekly.rows, top: top.rows });
  } catch (err) {
    return fail('GET /api/reports', err);
  }
}