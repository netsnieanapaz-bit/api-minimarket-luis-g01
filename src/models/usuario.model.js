import { pool } from "../config/db.js";

export const buscarPorUsuario = async (usuario) => {
  const [rows] = await pool.query(
    `SELECT
       u.id,
       u.username AS usuario,
       u.password_hash,
       u.nombre_completo AS nombre,
       u.email,
       r.nombre AS rol
     FROM sti_g01_usuarios u
     INNER JOIN sti_g01_roles r ON r.id = u.rol_id
     WHERE u.username = ? AND u.activo = 1 AND r.activo = 1
     LIMIT 1`,
    [usuario]
  );

  return rows[0] || null;
};
