import { pool } from "../config/db.js";

export const listarVentas = async ({ buscar = "", limite = 10, offset = 0 }) => {
  const condiciones = ["v.activo = 1"];
  const params = [];

  if (buscar) {
    const patron = `%${buscar}%`;
    condiciones.push(
      "(v.numero_boleta LIKE ? OR p.nombre LIKE ? OR u.username LIKE ? OR u.nombre_completo LIKE ? OR v.metodo_pago LIKE ? OR v.estado LIKE ?)"
    );
    params.push(patron, patron, patron, patron, patron, patron);
  }

  const where = `WHERE ${condiciones.join(" AND ")}`;

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM sti_g01_ventas v
     INNER JOIN sti_g01_productos p ON p.id = v.producto_id
     INNER JOIN sti_g01_usuarios u ON u.id = v.usuario_id
     ${where}`,
    params
  );

  const [datos] = await pool.query(
    `SELECT
       v.id,
       v.numero_boleta,
       v.producto_id,
       p.nombre AS producto_nombre,
       v.usuario_id,
       u.username AS usuario,
       u.nombre_completo AS usuario_nombre,
       v.cantidad,
       v.precio_unitario,
       v.total,
       v.metodo_pago,
       v.estado,
       v.activo,
       v.created_at,
       v.updated_at
     FROM sti_g01_ventas v
     INNER JOIN sti_g01_productos p ON p.id = v.producto_id
     INNER JOIN sti_g01_usuarios u ON u.id = v.usuario_id
     ${where}
     ORDER BY v.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limite, offset]
  );

  return { total, datos };
};

export const resumenVentas = async () => {
  const [rows] = await pool.query(
    `SELECT id, numero_boleta
     FROM sti_g01_ventas
     WHERE activo = 1
     ORDER BY id DESC`
  );
  return rows;
};

export const obtenerVentaPorId = async (id) => {
  const [rows] = await pool.query(
    `SELECT
       v.id,
       v.numero_boleta,
       v.producto_id,
       p.nombre AS producto_nombre,
       v.usuario_id,
       u.username AS usuario,
       u.nombre_completo AS usuario_nombre,
       v.cantidad,
       v.precio_unitario,
       v.total,
       v.metodo_pago,
       v.estado,
       v.activo,
       v.created_at,
       v.updated_at
     FROM sti_g01_ventas v
     INNER JOIN sti_g01_productos p ON p.id = v.producto_id
     INNER JOIN sti_g01_usuarios u ON u.id = v.usuario_id
     WHERE v.id = ? AND v.activo = 1
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
};

export const crearVenta = async ({
  numero_boleta,
  producto_id,
  usuario_id,
  cantidad,
  precio_unitario,
  total,
  metodo_pago,
  estado = "PAGADA",
}) => {
  const [result] = await pool.query(
    `INSERT INTO sti_g01_ventas
       (numero_boleta, producto_id, usuario_id, cantidad, precio_unitario, total, metodo_pago, estado)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      numero_boleta,
      producto_id,
      usuario_id,
      cantidad,
      precio_unitario,
      total,
      metodo_pago,
      estado,
    ]
  );
  return obtenerVentaPorId(result.insertId);
};

export const actualizarVentaCompleta = async (
  id,
  {
    numero_boleta,
    producto_id,
    usuario_id,
    cantidad,
    precio_unitario,
    total,
    metodo_pago,
    estado,
  }
) => {
  const [result] = await pool.query(
    `UPDATE sti_g01_ventas
     SET numero_boleta = ?,
         producto_id = ?,
         usuario_id = ?,
         cantidad = ?,
         precio_unitario = ?,
         total = ?,
         metodo_pago = ?,
         estado = ?
     WHERE id = ? AND activo = 1`,
    [
      numero_boleta,
      producto_id,
      usuario_id,
      cantidad,
      precio_unitario,
      total,
      metodo_pago,
      estado,
      id,
    ]
  );

  if (result.affectedRows === 0) return null;
  return obtenerVentaPorId(id);
};

export const actualizarVentaParcial = async (id, campos) => {
  const columnas = Object.keys(campos);
  const sets = columnas.map((col) => `${col} = ?`).join(", ");
  const valores = columnas.map((col) => campos[col]);

  const [result] = await pool.query(
    `UPDATE sti_g01_ventas
     SET ${sets}
     WHERE id = ? AND activo = 1`,
    [...valores, id]
  );

  if (result.affectedRows === 0) return null;
  return obtenerVentaPorId(id);
};

export const eliminarVentaLogico = async (id) => {
  const [result] = await pool.query(
    `UPDATE sti_g01_ventas
     SET activo = 0
     WHERE id = ? AND activo = 1`,
    [id]
  );
  return result.affectedRows;
};
