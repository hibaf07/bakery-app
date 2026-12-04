export async function listProducts(db) {
  const { rows } = await db.query(
    `SELECT p.product_id, p.name, p.category, p.price::float8 AS base_price,
            (SELECT COUNT(*)::int FROM recipe r WHERE r.product_id = p.product_id) AS ingredient_count
     FROM product p ORDER BY p.name;`
  );
  return rows;
}

export async function createProduct(db, { name, category, base_price }) {
  const { rows } = await db.query(
    `INSERT INTO product (name, category, price) VALUES ($1, $2, $3)
     RETURNING product_id, name, category, price::float8 AS base_price;`,
    [name.trim(), category, base_price]
  );
  return rows[0];
}

export async function getRecipe(db, productId) {
  const { rows } = await db.query(
    `SELECT r.ingredient_id, i.name, r.qty_required::float8 AS quantity_g
     FROM recipe r JOIN ingredient i ON i.ingredient_id = r.ingredient_id
     WHERE r.product_id = $1 ORDER BY i.name;`,
    [productId]
  );
  return rows;
}

export async function saveRecipe(db, productId, items) {
  const seen = new Map();
  items.forEach((it) => {
    const qty = Number(it.quantity_g ?? it.qty_required);
    if (it.ingredient_id && Number.isFinite(qty) && qty > 0) {
      seen.set(Number(it.ingredient_id), qty);
    }
  });
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM recipe WHERE product_id = $1', [productId]);
    for (const [ingredientId, qty] of seen) {
      await client.query(
        'INSERT INTO recipe (product_id, ingredient_id, qty_required) VALUES ($1, $2, $3)',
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