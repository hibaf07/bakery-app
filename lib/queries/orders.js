export async function createOrder(db, o, empId) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO orders (scheduled_date, order_type, delivery_address, design_notes, customer_id, emp_id)
       VALUES ($1, $2, $3, NULLIF(TRIM($4), ''), $5, $6)
       RETURNING order_id`,
      [
        o.scheduled_date,
        o.order_type,
        o.order_type === 'delivery' ? o.delivery_address.trim() : null,
        o.design_notes ?? '',
        o.customer_id,
        empId,
      ]
    );
    const orderId = rows[0].order_id;
    for (const item of o.items) {
      // procedure copies the current product price (rule R5)
      await client.query('CALL add_order_item($1, $2, $3)', [orderId, item.product_id, item.quantity]);
    }
    await client.query('COMMIT');
    return orderId;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function listOrders(db, { q = '', status = '', type = '' }) {
  const term = q.trim().replace(/^#/, '').replace(/[\\%_]/g, '\\$&');
  const { rows } = await db.query(
    `SELECT order_id, customer, to_char(scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
            order_type, status, total::float8, amount_owed::float8
     FROM order_summary
     WHERE ($1 = '' OR order_id::text = $1 OR customer ILIKE '%' || $1 || '%')
       AND ($2 = '' OR status = $2)
       AND ($3 = '' OR order_type = $3)
     ORDER BY order_id DESC`,
    [term, status, type]
  );
  return rows;
}
