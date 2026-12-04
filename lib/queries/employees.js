import bcrypt from 'bcryptjs';

export const ROLES = ['Owner', 'Kitchen helper', 'Rider'];

export async function listEmployees(db) {
  const { rows } = await db.query(
    `SELECT employee_id, name, role, phone, username, active
     FROM employee ORDER BY employee_id;`
  );
  return rows;
}

export async function createEmployee(db, { name, role, phone, username, password }) {
  const hash = await bcrypt.hash(password, 10);
  const { rows } = await db.query(
    `INSERT INTO employee (name, role, phone, username, password_hash, active)
     VALUES ($1, $2, NULLIF(TRIM($3), ''), $4, $5, TRUE)
     RETURNING employee_id, name, role, phone, username, active;`,
    [name.trim(), role, phone ?? '', username.trim().toLowerCase(), hash]
  );
  return rows[0];
}

export async function updateEmployee(db, id, { name, role, phone, password }) {
  const hash = password ? await bcrypt.hash(password, 10) : null;
  const { rows } = await db.query(
    `UPDATE employee
     SET name = $2, role = $3, phone = NULLIF(TRIM($4), ''),
         password_hash = COALESCE($5, password_hash)
     WHERE employee_id = $1
     RETURNING employee_id, name, role, phone, username, active;`,
    [id, name.trim(), role, phone ?? '', hash]
  );
  return rows[0] || null;
}

export async function setEmployeeActive(db, id, active) {
  const { rows } = await db.query(
    `UPDATE employee SET active = $2 WHERE employee_id = $1 AND role <> 'Owner'
     RETURNING employee_id, name, role, phone, username, active;`,
    [id, active]
  );
  return rows[0] || null;
}