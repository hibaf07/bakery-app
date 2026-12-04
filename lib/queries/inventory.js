export async function listIngredients(db) {
  const { rows } = await db.query(
    `SELECT i.ingredient_id, i.name, i.unit,
            i.stock_qty::float8 AS stock_qty, i.reorder_level::float8 AS reorder_level,
            i.supplier_id, s.name AS supplier_name
     FROM ingredient i LEFT JOIN supplier s ON s.supplier_id = i.supplier_id
     ORDER BY i.name;`
  );
  return rows;
}

export async function createIngredient(db, { name, unit, stock_qty, reorder_level, supplier_id }) {
  const { rows } = await db.query(
    `INSERT INTO ingredient (name, unit, stock_qty, reorder_level, supplier_id)
     VALUES ($1, $2, $3, $4, $5) RETURNING *;`,
    [name.trim(), unit, stock_qty, reorder_level, supplier_id || null]
  );
  return rows[0];
}

export async function updateIngredient(db, id, { reorder_level, supplier_id }) {
  const { rows } = await db.query(
    `UPDATE ingredient SET reorder_level = $2, supplier_id = $3
     WHERE ingredient_id = $1 RETURNING *;`,
    [id, reorder_level, supplier_id || null]
  );
  return rows[0] || null;
}

export async function restockIngredient(db, id, qty) {
  const { rows } = await db.query(
    `UPDATE ingredient SET stock_qty = stock_qty + $2
     WHERE ingredient_id = $1 RETURNING *;`,
    [id, qty]
  );
  return rows[0] || null;
}