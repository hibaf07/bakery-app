export async function listSuppliers(db) {
  const { rows } = await db.query(
    `SELECT s.supplier_id, s.name, s.email, s.phone, s.address,
            COALESCE(
              json_agg(json_build_object('ingredient_id', i.ingredient_id, 'name', i.name,
                                         'stock_qty', i.stock_qty::float8, 'unit', i.unit)
                       ORDER BY i.name) FILTER (WHERE i.ingredient_id IS NOT NULL),
              '[]') AS items
     FROM supplier s LEFT JOIN ingredient i ON i.supplier_id = s.supplier_id
     GROUP BY s.supplier_id ORDER BY s.name;`
  );
  return rows;
}

export async function createSupplier(db, { name, email, phone, address }) {
  const { rows } = await db.query(
    `INSERT INTO supplier (name, email, phone, address)
     VALUES ($1, NULLIF(TRIM($2), ''), NULLIF(TRIM($3), ''), NULLIF(TRIM($4), '')) RETURNING *;`,
    [name.trim(), email ?? '', phone ?? '', address ?? '']
  );
  return rows[0];
}

export async function updateSupplier(db, id, { name, email, phone, address }) {
  const { rows } = await db.query(
    `UPDATE supplier SET name = $2, email = NULLIF(TRIM($3), ''),
            phone = NULLIF(TRIM($4), ''), address = NULLIF(TRIM($5), '')
     WHERE supplier_id = $1 RETURNING *;`,
    [id, name.trim(), email ?? '', phone ?? '', address ?? '']
  );
  return rows[0] || null;
}

export async function deleteSupplier(db, id) {
  const { rowCount } = await db.query('DELETE FROM supplier WHERE supplier_id = $1;', [id]);
  return rowCount > 0;
}
