export async function listProducts(db) {
  const { rows } = await db.query(
    `SELECT p.product_id, p.name, p.category, p.base_price::float8 AS base_price,
            (SELECT COUNT(*)::int FROM used_in u WHERE u.product_id = p.product_id) AS ingredient_count
     FROM product p ORDER BY p.name;`
  );
  return rows;
}

export async function createProduct(db, { name, category, base_price }) {
  const { rows } = await db.query(
    `INSERT INTO product (name, category, base_price) VALUES ($1, $2, $3)
     RETURNING product_id, name, category, base_price::float8 AS base_price;`,
    [name.trim(), category, base_price]
  );
  return rows[0];
}

export async function getRecipe(db, productId) {
  const { rows } = await db.query(
    `SELECT u.ingredient_id, i.name, u.quantity_g::float8 AS quantity_g
     FROM used_in u JOIN ingredient i ON i.ingredient_id = u.ingredient_id
     WHERE u.product_id = $1 ORDER BY i.name;`,
    [productId]
  );
  return rows;
}

export async function saveRecipe(db, productId, items) {
  const seen = new Map();
  items.forEach((it) => seen.set(Number(it.ingredient_id), Number(it.quantity_g)));
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM used_in WHERE product_id = $1', [productId]);
    for (const [ingredientId, qty] of seen) {
      await client.query(
        'INSERT INTO used_in (product_id, ingredient_id, quantity_g) VALUES ($1, $2, $3)',
        [productId, ingredientId, qty]
      );
    }
    await client.query('COMMIT');
    return seen.size;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}