import { pool } from "../config/db.js";

export const listarCategorias = async ({ buscar = "", limite = 10, offset = 0 }) => {
  const condiciones = ["activo = 1"];
  const params = [];

  if (buscar) {
    const patron = `%${buscar}%`;
    condiciones.push(
      "(codigo LIKE ? OR nombre LIKE ? OR descripcion LIKE ? OR pasillo LIKE ? OR tipo_almacenamiento LIKE ?)"
    );
    params.push(patron, patron, patron, patron, patron);
  }

  const where = `WHERE ${condiciones.join(" AND ")}`;

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM sti_g01_categorias ${where}`,
    params
  );

  const [datos] = await pool.query(
    `SELECT id, codigo, nombre, descripcion, pasillo, tipo_almacenamiento, activo, created_at, updated_at
     FROM sti_g01_categorias
     ${where}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, limite, offset]
  );

  return { total, datos };
};

export const resumenCategorias = async () => {
  const [rows] = await pool.query(
    `SELECT id, nombre
     FROM sti_g01_categorias
     WHERE activo = 1
     ORDER BY nombre ASC`
  );
  return rows;
};

export const obtenerCategoriaPorId = async (id) => {
  const [rows] = await pool.query(
    `SELECT id, codigo, nombre, descripcion, pasillo, tipo_almacenamiento, activo, created_at, updated_at
     FROM sti_g01_categorias
     WHERE id = ? AND activo = 1
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
};

export const crearCategoria = async ({
  codigo,
  nombre,
  descripcion = null,
  pasillo,
  tipo_almacenamiento,
}) => {
  const [result] = await pool.query(
    `INSERT INTO sti_g01_categorias (codigo, nombre, descripcion, pasillo, tipo_almacenamiento)
     VALUES (?, ?, ?, ?, ?)`,
    [codigo, nombre, descripcion, pasillo, tipo_almacenamiento]
  );
  return obtenerCategoriaPorId(result.insertId);
};

export const actualizarCategoriaCompleta = async (
  id,
  { codigo, nombre, descripcion = null, pasillo, tipo_almacenamiento }
) => {
  const [result] = await pool.query(
    `UPDATE sti_g01_categorias
     SET codigo = ?, nombre = ?, descripcion = ?, pasillo = ?, tipo_almacenamiento = ?
     WHERE id = ? AND activo = 1`,
    [codigo, nombre, descripcion, pasillo, tipo_almacenamiento, id]
  );

  if (result.affectedRows === 0) return null;
  return obtenerCategoriaPorId(id);
};

export const actualizarCategoriaParcial = async (id, campos) => {
  const columnas = Object.keys(campos);
  const sets = columnas.map((col) => `${col} = ?`).join(", ");
  const valores = columnas.map((col) => campos[col]);

  const [result] = await pool.query(
    `UPDATE sti_g01_categorias
     SET ${sets}
     WHERE id = ? AND activo = 1`,
    [...valores, id]
  );

  if (result.affectedRows === 0) return null;
  return obtenerCategoriaPorId(id);
};

export const eliminarCategoriaLogico = async (id) => {
  const [result] = await pool.query(
    `UPDATE sti_g01_categorias
     SET activo = 0
     WHERE id = ? AND activo = 1`,
    [id]
  );
  return result.affectedRows;
};
