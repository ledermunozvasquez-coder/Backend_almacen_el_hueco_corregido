const { pool } = require('../config/base-datos');

const CAMPOS_PROVEEDOR = `
  SELECT p.id AS id_proveedor,
         p.tipo_documento,
         p.documento,
         p.primer_nombre,
         p.segundo_nombre,
         p.primer_apellido,
         p.segundo_apellido,
         p.nit_proveedor AS nit,
         p.telefono,
         p.correo_electronico AS correo,
         p.fecha_creacion,
         p.fecha_actualizacion
  FROM Proveedores p`;

function construirFiltros({ q }) {
  const condiciones = [];
  const parametros = [];
  if (q) {
    condiciones.push(`(
      LOWER(p.nit_proveedor) LIKE LOWER(?) OR
      LOWER(p.documento) LIKE LOWER(?) OR
      LOWER(p.telefono) LIKE LOWER(?) OR
      LOWER(p.correo_electronico) LIKE LOWER(?) OR
      LOWER(p.primer_nombre) LIKE LOWER(?) OR
      LOWER(p.segundo_nombre) LIKE LOWER(?) OR
      LOWER(p.primer_apellido) LIKE LOWER(?) OR
      LOWER(p.segundo_apellido) LIKE LOWER(?)
    )`);
    parametros.push(...Array(8).fill(`%${q}%`));
  }
  return {
    where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    parametros,
  };
}

async function listar({ page, limit, q }, connection = pool) {
  const filtros = construirFiltros({ q });
  const offset = (page - 1) * limit;
  const [filas] = await connection.execute(
    `${CAMPOS_PROVEEDOR}
     ${filtros.where}
     ORDER BY p.id
     LIMIT ? OFFSET ?`,
    [...filtros.parametros, limit, offset]
  );
  const [conteo] = await connection.execute(
    `SELECT COUNT(*) AS total FROM Proveedores p ${filtros.where}`,
    filtros.parametros
  );
  return {
    data: filas,
    meta: { page, limit, total: Number(conteo[0].total) },
  };
}

async function obtenerPorId(id, connection = pool) {
  const [filas] = await connection.execute(
    `${CAMPOS_PROVEEDOR} WHERE p.id = ? LIMIT 1`,
    [id]
  );
  if (filas.length === 0) {
    return null;
  }
  const [compras] = await connection.execute(
    `SELECT c.id AS id_compra,
            c.codigo,
            c.valor_total AS total,
            c.fecha_creacion AS fecha_compra,
            c.observaciones
     FROM Compras c
     WHERE c.Proveedores_id = ?
     ORDER BY c.fecha_creacion DESC, c.id DESC
     LIMIT 5`,
    [id]
  );
  return { ...filas[0], ultimas_compras: compras };
}

async function existeNit(nit, idExcluir, connection = pool) {
  const condiciones = ['nit_proveedor = ?'];
  const parametros = [nit];
  if (idExcluir !== undefined && idExcluir !== null) {
    condiciones.push('id <> ?');
    parametros.push(idExcluir);
  }
  const [filas] = await connection.execute(
    `SELECT id FROM Proveedores WHERE ${condiciones.join(' AND ')} LIMIT 1`,
    parametros
  );
  return filas.length > 0;
}

async function contarCompras(idProveedor, connection = pool) {
  const [filas] = await connection.execute(
    'SELECT COUNT(*) AS total FROM Compras WHERE Proveedores_id = ?',
    [idProveedor]
  );
  return Number(filas[0].total);
}

async function eliminar(idProveedor, connection = pool) {
  const [resultado] = await connection.execute(
    'DELETE FROM Proveedores WHERE id = ?',
    [idProveedor]
  );
  return resultado.affectedRows > 0;
}

module.exports = {
  listar,
  obtenerPorId,
  existeNit,
  contarCompras,
  eliminar,
};
