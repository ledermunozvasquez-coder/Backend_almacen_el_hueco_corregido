const { pool } = require('../config/base-datos');

async function obtenerUsuarioPorCorreo(correo, connection = pool) {
  const [filas] = await connection.execute(
    `SELECT u.id AS id_usuario,
            u.tipo_documento,
            u.documento,
            u.primer_nombre,
            u.segundo_nombre,
            u.primer_apellido,
            u.segundo_apellido,
            u.estado,
            u.direccion,
            u.telefono AS celular,
            TRIM(u.correo) AS correo,
            u.contrasenia AS hash_contrasena,
            u.ROL_id AS id_rol,
            r.nombre AS rol
     FROM Usuario u
     INNER JOIN ROL r ON r.id = u.ROL_id
     WHERE LOWER(TRIM(u.correo)) = LOWER(?)
     LIMIT 1`,
    [correo]
  );
  return filas[0] || null;
}

async function actualizarHashContrasena(idUsuario, hash, connection = pool) {
  const [resultado] = await connection.execute(
    `UPDATE Usuario
     SET contrasenia = ?, fecha_actualizacion = CURRENT_DATE
     WHERE id = ?`,
    [hash, idUsuario]
  );
  return resultado.affectedRows > 0;
}

module.exports = {
  obtenerUsuarioPorCorreo,
  actualizarHashContrasena,
};
