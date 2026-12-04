const { pool } = require('../config/base-datos');

const CAMPOS_COMPRA = `
  SELECT c.id AS id_compra,
         c.codigo,
         c.Proveedores_id AS id_proveedor,
         c.valor_total AS total,
         c.observaciones,
         c.fecha_creacion AS fecha_registro,
         c.fecha_actualizacion,
         p.nit_proveedor AS nit_proveedor,
         CONCAT_WS(' ', p.primer_nombre, p.segundo_nombre,
                   p.primer_apellido, p.segundo_apellido) AS proveedor
  FROM Compras c
  INNER JOIN Proveedores p ON p.id = c.Proveedores_id`;

function construirFiltros({ q, proveedor, desde, hasta }) {
  const condiciones = [];
  const parametros = [];

  if (q) {
    condiciones.push(`(
      LOWER(c.codigo) LIKE LOWER(?) OR
      CAST(c.valor_total AS CHAR) LIKE ? OR
      LOWER(p.nit_proveedor) LIKE LOWER(?) OR
      LOWER(p.primer_nombre) LIKE LOWER(?) OR
      LOWER(p.segundo_nombre) LIKE LOWER(?) OR
      LOWER(p.primer_apellido) LIKE LOWER(?) OR
      LOWER(p.segundo_apellido) LIKE LOWER(?)
    )`);
    parametros.push(...Array(7).fill(`%${q}%`));
  }
  if (proveedor) {
    if (/^\d+$/.test(proveedor)) {
      condiciones.push('(c.Proveedores_id = ? OR p.nit_proveedor = ?)');
      parametros.push(Number(proveedor), proveedor);
    } else {
      condiciones.push(`(
        LOWER(p.nit_proveedor) LIKE LOWER(?) OR
        LOWER(CONCAT_WS(' ', p.primer_nombre, p.segundo_nombre,
                        p.primer_apellido, p.segundo_apellido)) LIKE LOWER(?)
      )`);
      parametros.push(`%${proveedor}%`, `%${proveedor}%`);
    }
  }
  if (desde) {
    condiciones.push('c.fecha_creacion >= ?');
    parametros.push(desde);
  }
  if (hasta) {
    condiciones.push('c.fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)');
    parametros.push(hasta);
  }

  return {
    where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    parametros,
  };
}

async function listar({ page, limit, q, proveedor, desde, hasta }, connection = pool) {
  const filtros = construirFiltros({ q, proveedor, desde, hasta });
  const offset = (page - 1) * limit;
  const [filas] = await connection.execute(
    `${CAMPOS_COMPRA}
     ${filtros.where}
     ORDER BY c.fecha_creacion DESC, c.id DESC
     LIMIT ? OFFSET ?`,
    [...filtros.parametros, limit, offset]
  );
  const [conteo] = await connection.execute(
    `SELECT COUNT(*) AS total
     FROM Compras c
     INNER JOIN Proveedores p ON p.id = c.Proveedores_id
     ${filtros.where}`,
    filtros.parametros
  );
  return {
    data: filas,
    meta: { page, limit, total: Number(conteo[0].total) },
  };
}

async function obtenerPorId(id, connection = pool) {
  const [compras] = await connection.execute(
    `${CAMPOS_COMPRA} WHERE c.id = ? LIMIT 1`,
    [id]
  );
  if (compras.length === 0) {
    return null;
  }
  const [detalles] = await connection.execute(
    `SELECT dc.id AS id_detalle,
            dc.Producto_id AS id_producto,
            p.nombre AS producto,
            dc.cantidad,
            dc.precio_unitario AS costo_unitario,
            dc.precio_total AS subtotal,
            dc.fecha_compra
     FROM Detalle_Compra dc
     INNER JOIN Producto p ON p.id = dc.Producto_id
     WHERE dc.Compras_id = ?
     ORDER BY dc.id`,
    [id]
  );
  return { ...compras[0], detalles };
}

async function listarDelPeriodo({ desde, hasta }, connection = pool) {
  const [filas] = await connection.execute(
    `${CAMPOS_COMPRA}
     WHERE c.fecha_creacion >= ?
       AND c.fecha_creacion < ?
     ORDER BY c.fecha_creacion DESC, c.id DESC`,
    [desde, hasta]
  );
  return filas;
}

module.exports = {
  listar,
  obtenerPorId,
  listarDelPeriodo,
};
