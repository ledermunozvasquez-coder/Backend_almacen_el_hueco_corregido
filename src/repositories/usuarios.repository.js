const { pool } = require('../config/base-datos');

async function ejecutarTransaccion(operacion, baseDatos = pool) {
  const conexion = await baseDatos.getConnection();
  try {
    await conexion.beginTransaction();
    const resultado = await operacion(conexion);
    await conexion.commit();
    return resultado;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

const CAMPOS_ACTUALIZABLES = Object.freeze({
  primer_nombre: 'primer_nombre',
  segundo_nombre: 'segundo_nombre',
  primer_apellido: 'primer_apellido',
  segundo_apellido: 'segundo_apellido',
  tipo_documento: 'tipo_documento',
  documento: 'documento',
  correo: 'correo',
  celular: 'telefono',
  direccion: 'direccion',
  contrasena: 'contrasenia',
  id_rol: 'ROL_id',
  estado: 'estado',
  autorizacion_datos: 'autorizacion_datos',
});

const SELECT_USUARIO = `
  SELECT u.id AS id_usuario,
         u.tipo_documento,
         u.documento,
         u.primer_nombre,
         u.segundo_nombre,
         u.primer_apellido,
         u.segundo_apellido,
         u.estado,
         u.direccion,
         u.telefono AS celular,
         u.correo,
         u.ROL_id AS id_rol,
         r.nombre AS rol
  FROM Usuario u
  INNER JOIN ROL r ON r.id = u.ROL_id`;

function construirFiltros({ rol, estado, q }) {
  const condiciones = [];
  const parametros = [];

  if (rol !== undefined) {
    condiciones.push('u.ROL_id = ?');
    parametros.push(rol);
  }
  if (estado !== undefined) {
    condiciones.push('u.estado = ?');
    parametros.push(estado);
  }
  if (q) {
    condiciones.push(`(
      LOWER(u.documento) LIKE LOWER(?)
      OR LOWER(u.primer_nombre) LIKE LOWER(?)
      OR LOWER(u.segundo_nombre) LIKE LOWER(?)
      OR LOWER(u.primer_apellido) LIKE LOWER(?)
      OR LOWER(u.segundo_apellido) LIKE LOWER(?)
      OR LOWER(u.correo) LIKE LOWER(?)
    )`);
    const termino = `%${q}%`;
    parametros.push(termino, termino, termino, termino, termino, termino);
  }

  return {
    where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    parametros,
  };
}

async function listar({ page, limit, rol, estado, q }, connection = pool) {
  const { where, parametros } = construirFiltros({ rol, estado, q });
  const offset = (page - 1) * limit;
  const [filas] = await connection.execute(
    `${SELECT_USUARIO}
     ${where}
     ORDER BY u.primer_apellido, u.primer_nombre, u.id
     LIMIT ? OFFSET ?`,
    [...parametros, limit, offset]
  );
  const [conteo] = await connection.execute(
    `SELECT COUNT(*) AS total
     FROM Usuario u
     ${where}`,
    parametros
  );

  return {
    data: filas,
    meta: { page, limit, total: Number(conteo[0].total) },
  };
}

async function obtenerPorId(id, connection = pool) {
  const [filas] = await connection.execute(
    `${SELECT_USUARIO} WHERE u.id = ? LIMIT 1`,
    [id]
  );
  return filas[0] || null;
}

async function existeRol(idRol, connection = pool) {
  const [filas] = await connection.execute(
    `SELECT id
     FROM ROL
     WHERE id = ? AND estado = 'activo'
     LIMIT 1
     FOR UPDATE`,
    [idRol]
  );
  return filas.length > 0;
}

async function crear(datos, connection = pool) {
  const [resultado] = await connection.execute(
    `INSERT INTO Usuario (
       tipo_documento, documento, primer_nombre, segundo_nombre,
       primer_apellido, segundo_apellido, estado, direccion, telefono,
       correo, contrasenia, autorizacion_datos, fecha_creacion, ROL_id
     ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, CURRENT_DATE, ?)`,
    [
      datos.tipo_documento,
      datos.documento,
      datos.primer_nombre,
      datos.segundo_nombre || null,
      datos.primer_apellido,
      datos.segundo_apellido || null,
      datos.direccion,
      datos.celular,
      datos.correo,
      datos.contrasena,
      datos.autorizacion_datos ? 1 : 0,
      datos.id_rol,
    ]
  );
  return obtenerPorId(resultado.insertId, connection);
}

async function actualizar(id, datos, connection = pool) {
  const campos = Object.keys(datos);
  if (campos.length === 0 || campos.some((campo) => !CAMPOS_ACTUALIZABLES[campo])) {
    throw new TypeError('Campos de actualización de usuario no permitidos');
  }

  const asignaciones = campos.map((campo) => `${CAMPOS_ACTUALIZABLES[campo]} = ?`);
  const valores = campos.map((campo) => datos[campo]);
  asignaciones.push('fecha_actualizacion = CURRENT_DATE');

  const [resultado] = await connection.execute(
    `UPDATE Usuario SET ${asignaciones.join(', ')} WHERE id = ?`,
    [...valores, id]
  );
  if (resultado.affectedRows === 0) {
    return null;
  }
  return obtenerPorId(id, connection);
}

async function listarParaReporte({ rol, estado }, connection = pool) {
  const filtros = construirFiltros({ rol, estado });
  const [filas] = await connection.execute(
    `${SELECT_USUARIO}
     ${filtros.where}
     ORDER BY r.nombre, u.primer_apellido, u.primer_nombre, u.id`,
    filtros.parametros
  );
  const [totales] = await connection.execute(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN u.estado = 1 THEN 1 ELSE 0 END) AS activos,
            SUM(CASE WHEN u.estado = 0 THEN 1 ELSE 0 END) AS inactivos
     FROM Usuario u
     ${filtros.where}`,
    filtros.parametros
  );

  return {
    data: filas,
    totales: {
      total: Number(totales[0].total || 0),
      activos: Number(totales[0].activos || 0),
      inactivos: Number(totales[0].inactivos || 0),
    },
  };
}

module.exports = {
  ejecutarTransaccion,
  listar,
  obtenerPorId,
  existeRol,
  crear,
  actualizar,
  listarParaReporte,
};
