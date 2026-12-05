export async function listCustomers(db, search = '') {
  const clean = search.trim().replace(/[\\%_]/g, '\\$&');
  const term = `%${clean}%`;
  const { rows } = await db.query(
    `SELECT
       c.customer_id, c.first_name, c.last_name, c.email, c.address,
       COALESCE((SELECT ARRAY_AGG(cp.phone ORDER BY cp.phone)
                 FROM customer_phone cp
                 WHERE cp.customer_id = c.customer_id), '{}') AS phones,
       (SELECT COUNT(*)::INT FROM orders o
         WHERE o.customer_id = c.customer_id) AS order_count
     FROM customer c
     WHERE $1 = '%%'
        OR CONCAT(c.first_name, ' ', c.last_name) ILIKE $1
        OR COALESCE(c.email, '') ILIKE $1
        OR EXISTS (SELECT 1 FROM customer_phone p
                   WHERE p.customer_id = c.customer_id AND p.phone ILIKE $1)
     ORDER BY c.customer_id DESC;`,
    [term]
  );
  return rows;
}

function cleanPhones(phones = []) {
  return [...new Set(phones.map((p) => String(p).trim()).filter(Boolean))];
}

export async function createCustomer(db, { first_name, last_name, email, address, phones = [] }) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO customer (first_name, last_name, email, address)
       VALUES ($1, $2, NULLIF(TRIM($3), ''), NULLIF(TRIM($4), ''))
       RETURNING *;`,
      [first_name.trim(), last_name.trim(), email ?? '', address ?? '']
    );
    const customer = rows[0];
    const list = cleanPhones(phones);
    for (const phone of list) {
      await client.query(
        `INSERT INTO customer_phone (customer_id, phone)
         VALUES ($1, $2) ON CONFLICT DO NOTHING;`,
        [customer.customer_id, phone]
      );
    }
    await client.query('COMMIT');
    return { ...customer, phones: list };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function updateCustomer(db, id, { first_name, last_name, email, address, phones = [] }) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE customer
       SET first_name = $2, last_name = $3,
           email = NULLIF(TRIM($4), ''), address = NULLIF(TRIM($5), '')
       WHERE customer_id = $1
       RETURNING *;`,
      [id, first_name.trim(), last_name.trim(), email ?? '', address ?? '']
    );
    if (!rows[0]) {
      await client.query('ROLLBACK');
      return null;
    }
    await client.query('DELETE FROM customer_phone WHERE customer_id = $1', [id]);
    const list = cleanPhones(phones);
    for (const phone of list) {
      await client.query(
        'INSERT INTO customer_phone (customer_id, phone) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [id, phone]
      );
    }
    await client.query('COMMIT');
    return { ...rows[0], phones: list };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getCustomerOrders(db, customerId) {
  const { rows } = await db.query(
    `SELECT o.order_id, o.order_date, o.scheduled_date, o.order_type, o.status
     FROM orders o
     WHERE o.customer_id = $1
     ORDER BY o.order_date DESC, o.order_id DESC;`,
    [customerId]
  );
  return rows;
}