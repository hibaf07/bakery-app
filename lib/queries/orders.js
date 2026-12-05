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
