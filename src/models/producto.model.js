import { pool } from "../config/db.js";

export const listarProductos = async ({ buscar = "", limite = 10, offset = 0 }) => {
  const condiciones = ["p.activo = 1"];
  const params = [];

  if (buscar) {
    const patron = `%${buscar}%`;
    condiciones.push(
      "(p.codigo_barras LIKE ? OR p.nombre LIKE ? OR p.marca LIKE ? OR c.nombre LIKE ?)"
    );
    params.push(patron, patron, patron, patron);
  }

  const where = `WHERE ${condiciones.join(" AND ")}`;

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM sti_g01_productos p
     INNER JOIN sti_g01_categorias c ON c.id = p.categoria_id
     ${where}`,
    params
  );

  const [datos] = await pool.query(
    `SELECT
       p.id,
       p.codigo_barras,
       p.nombre,
       p.marca,
       p.precio,
       p.stock,
       p.categoria_id,
       c.nombre AS categoria_nombre,
       p.activo,
       p.created_at,
       p.updated_at
     FROM sti_g01_productos p
     INNER JOIN sti_g01_categorias c ON c.id = p.categoria_id
     ${where}
     ORDER BY p.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limite, offset]
  );

  return { total, datos };
};

export const resumenProductos = async () => {
  const [rows] = await pool.query(
    `SELECT id, nombre
     FROM sti_g01_productos
     WHERE activo = 1
     ORDER BY nombre ASC`
  );
  return rows;
};

export const obtenerProductoPorId = async (id) => {
  const [rows] = await pool.query(
    `SELECT
       p.id,
       p.codigo_barras,
       p.nombre,
       p.marca,
       p.precio,
       p.stock,
       p.categoria_id,
       c.nombre AS categoria_nombre,
       p.activo,
       p.created_at,
       p.updated_at
     FROM sti_g01_productos p
     INNER JOIN sti_g01_categorias c ON c.id = p.categoria_id
     WHERE p.id = ? AND p.activo = 1
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
};

export const crearProducto = async ({
  codigo_barras,
  nombre,
  marca,
  precio,
  stock,
  categoria_id,
}) => {
  const [result] = await pool.query(
    `INSERT INTO sti_g01_productos (codigo_barras, nombre, marca, precio, stock, categoria_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [codigo_barras, nombre, marca, precio, stock, categoria_id]
  );
  return obtenerProductoPorId(result.insertId);
};

export const actualizarProductoCompleto = async (
  id,
  { codigo_barras, nombre, marca, precio, stock, categoria_id }
) => {
  const [result] = await pool.query(
    `UPDATE sti_g01_productos
     SET codigo_barras = ?, nombre = ?, marca = ?, precio = ?, stock = ?, categoria_id = ?
     WHERE id = ? AND activo = 1`,
    [codigo_barras, nombre, marca, precio, stock, categoria_id, id]
  );

  if (result.affectedRows === 0) return null;
  return obtenerProductoPorId(id);
};

export const actualizarProductoParcial = async (id, campos) => {
  const columnas = Object.keys(campos);
  const sets = columnas.map((col) => `${col} = ?`).join(", ");
  const valores = columnas.map((col) => campos[col]);

  const [result] = await pool.query(
    `UPDATE sti_g01_productos
     SET ${sets}
     WHERE id = ? AND activo = 1`,
    [...valores, id]
  );

  if (result.affectedRows === 0) return null;
  return obtenerProductoPorId(id);
};

export const eliminarProductoLogico = async (id) => {
  const [result] = await pool.query(
    `UPDATE sti_g01_productos
     SET activo = 0
     WHERE id = ? AND activo = 1`,
    [id]
  );
  return result.affectedRows;
};
