// Error whose message is safe to show to the user
export class RuleError extends Error {}

// allowed next statuses ('confirmed' happens through record_payment)
export function nextStatuses({ status, order_type }) {
  return {
    pending: ['cancelled'],
    confirmed: ['in progress', 'cancelled'],
    'in progress': ['ready', 'cancelled'],
    ready: [order_type === 'delivery' ? 'delivered' : 'collected'],
  }[status] ?? [];
}

export async function getOrder(db, id) {
  const { rows } = await db.query(
    `SELECT o.order_id, o.status, o.order_type, o.delivery_address, o.design_notes, o.emp_id,
            to_char(o.order_date, 'YYYY-MM-DD') AS order_date,
            to_char(o.scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
            s.customer, s.total::float8, s.paid::float8, s.amount_owed::float8,
            (SELECT string_agg(phone, ', ') FROM customer_phone p
              WHERE p.customer_id = o.customer_id) AS phones
     FROM orders o JOIN order_summary s USING (order_id)
     WHERE o.order_id = $1`,
    [id]
  );
  if (!rows[0]) return null;
  const items = await db.query(
    `SELECT i.item_no, p.name, i.quantity, i.unit_price::float8
     FROM order_item i JOIN product p USING (product_id)
     WHERE i.order_id = $1 ORDER BY i.item_no`,
    [id]
  );
  const payments = await db.query(
    `SELECT payment_id, payment_type, amount::float8, method,
            to_char(pay_date, 'YYYY-MM-DD') AS pay_date
     FROM payment WHERE order_id = $1 ORDER BY payment_id`,
    [id]
  );
  const staff = await db.query(
    'SELECT emp_id, name, role FROM employee WHERE active OR emp_id = $1 ORDER BY name',
    [rows[0].emp_id]
  );
  return {
    order: { ...rows[0], next: nextStatuses(rows[0]) },
    items: items.rows,
    payments: payments.rows,
    staff: staff.rows,
  };
}

// runs the work in a transaction with the order row locked
async function withOrder(db, id, work) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT 1 FROM orders WHERE order_id = $1 FOR UPDATE', [id]);
    const { rows } = await client.query(
      `SELECT status, order_type, paid::float8, amount_owed::float8
       FROM order_summary WHERE order_id = $1`,
      [id]
    );
    if (!rows[0]) throw new RuleError('Order not found');
    await work(client, rows[0]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export function recordPayment(db, id, { payment_type, amount, method }) {
  return withOrder(db, id, async (client, o) => {
    if (payment_type === 'refund') {
      if (amount > o.paid) throw new RuleError('Refund is more than the amount paid');
    } else {
      if (o.status === 'cancelled') throw new RuleError('This order is cancelled');
      if (amount > o.amount_owed) throw new RuleError('Amount is more than the balance owed');
    }
    await client.query('CALL record_payment($1, $2, $3, $4)', [id, payment_type, amount, method]);
  });
}

export function updateOrder(db, id, { status, emp_id }) {
  return withOrder(db, id, async (client, o) => {
    if (status) {
      if (!nextStatuses(o).includes(status)) {
        throw new RuleError(`Cannot change from ${o.status} to ${status}`);
      }
      if (['delivered', 'collected'].includes(status) && o.amount_owed > 0) {
        throw new RuleError('Record the balance payment first');
      }
      // moving to 'in progress' fires trg_deduct_stock
      await client.query('UPDATE orders SET status = $2 WHERE order_id = $1', [id, status]);
    }
    if (emp_id) {
      await client.query('UPDATE orders SET emp_id = $2 WHERE order_id = $1', [id, emp_id]);
    }
  });
}
