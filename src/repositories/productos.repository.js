const { pool } = require('../config/base-datos');

const SELECT_PRODUCTOS = `
  SELECT p.id AS id_producto,
         p.nombre,
         p.Categoria_id AS id_categoria,
         c.nombre AS categoria,
         p.precio_venta,
         p.estado,
         i.cantidad AS existencia_fisica,
         i.stock_minimo
  FROM Producto p
  INNER JOIN Categoria c ON c.id = p.Categoria_id
  LEFT JOIN Inventario i ON i.Producto_id = p.id`;

function construirFiltros({ categoria, estado, q }, alias = 'p') {
  const condiciones = [];
  const parametros = [];
  if (categoria !== undefined) {
    condiciones.push(`${alias}.Categoria_id = ?`);
    parametros.push(categoria);
  }
  if (estado !== undefined) {
    condiciones.push(`${alias}.estado = ?`);
    parametros.push(estado);
  }
  if (q) {
    if (/^\d+$/.test(q)) {
      condiciones.push(`(${alias}.id = ? OR LOWER(${alias}.nombre) LIKE LOWER(?))`);
      parametros.push(Number(q), `%${q}%`);
    } else {
      condiciones.push(`LOWER(${alias}.nombre) LIKE LOWER(?)`);
      parametros.push(`%${q}%`);
    }
  }
  return {
    where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    parametros,
  };
}

async function listar({ page, limit, categoria, estado, q }, connection = pool) {
  const filtros = construirFiltros({ categoria, estado, q });
  const offset = (page - 1) * limit;
  const [filas] = await connection.execute(
    `${SELECT_PRODUCTOS}
     ${filtros.where}
     ORDER BY p.nombre, p.id
     LIMIT ? OFFSET ?`,
    [...filtros.parametros, limit, offset]
  );
  const [conteo] = await connection.execute(
    `SELECT COUNT(*) AS total FROM Producto p ${filtros.where}`,
    filtros.parametros
  );
  return {
    data: filas,
    meta: { page, limit, total: Number(conteo[0].total) },
  };
}

async function obtenerPorId(id, connection = pool) {
  const [filas] = await connection.execute(
    `${SELECT_PRODUCTOS} WHERE p.id = ? LIMIT 1`,
    [id]
  );
  return filas[0] || null;
}

async function listarCatalogo({ categoria, q }, connection = pool) {
  const filtros = construirFiltros({ categoria, q, estado: 1 });
  const [filas] = await connection.execute(
    `${SELECT_PRODUCTOS}
     ${filtros.where}
     ORDER BY c.nombre, p.nombre, p.id`,
    filtros.parametros
  );
  return filas;
}

async function listarSinVentas({ meses }, connection = pool) {
  const [filas] = await connection.execute(
    `SELECT p.id AS id_producto,
            p.nombre,
            p.Categoria_id AS id_categoria,
            c.nombre AS categoria,
            p.precio_venta,
            p.estado,
            i.cantidad AS existencia_fisica,
            i.stock_minimo,
            MAX(v.fecha_creacion) AS ultima_venta
     FROM Producto p
     INNER JOIN Categoria c ON c.id = p.Categoria_id
     LEFT JOIN Inventario i ON i.Producto_id = p.id
     LEFT JOIN Detalle_Venta dv ON dv.Producto_id = p.id
     LEFT JOIN Ventas v
       ON v.id = dv.Ventas_id AND v.estado = 'ACTIVA'
     WHERE p.estado = 1
     GROUP BY p.id, p.nombre, p.Categoria_id, c.nombre,
              p.precio_venta, p.estado, i.cantidad, i.stock_minimo
     HAVING MAX(v.fecha_creacion) IS NULL
         OR MAX(v.fecha_creacion) < DATE_SUB(CURRENT_DATE, INTERVAL ? MONTH)
     ORDER BY ultima_venta, p.nombre, p.id`,
    [meses]
  );
  return filas;
}

async function listarVentasSemanales({ idProducto, desde, hasta }, connection = pool) {
  const [filas] = await connection.execute(
    `SELECT YEARWEEK(v.fecha_creacion, 3) AS semana,
            SUM(dv.cantidad) AS unidades_vendidas,
            SUM(dv.precio_total) AS total_vendido
     FROM Detalle_Venta dv
     INNER JOIN Ventas v ON v.id = dv.Ventas_id
     WHERE dv.Producto_id = ?
       AND v.estado = 'ACTIVA'
       AND v.fecha_creacion >= ?
       AND v.fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)
     GROUP BY YEARWEEK(v.fecha_creacion, 3)
     ORDER BY semana`,
    [idProducto, desde, hasta]
  );
  return filas;
}

async function listarExistenciasBajas(connection = pool) {
  const [filas] = await connection.execute(
    `SELECT p.id AS id_producto,
            p.nombre,
            p.Categoria_id AS id_categoria,
            c.nombre AS categoria,
            p.precio_venta,
            i.cantidad AS existencia_fisica,
            i.stock_minimo,
            ultima.fecha_compra AS ultima_fecha_compra,
            CONCAT_WS(' ', pr.primer_nombre, pr.segundo_nombre,
                      pr.primer_apellido, pr.segundo_apellido) AS ultimo_proveedor
     FROM Producto p
     INNER JOIN Categoria c ON c.id = p.Categoria_id
     INNER JOIN Inventario i ON i.Producto_id = p.id
     LEFT JOIN Detalle_Compra ultima
       ON ultima.id = (
         SELECT dc.id
         FROM Detalle_Compra dc
         WHERE dc.Producto_id = p.id
         ORDER BY dc.fecha_compra DESC, dc.id DESC
         LIMIT 1
       )
     LEFT JOIN Compras co ON co.id = ultima.Compras_id
     LEFT JOIN Proveedores pr ON pr.id = co.Proveedores_id
     WHERE p.estado = 1
       AND i.cantidad <= i.stock_minimo
     ORDER BY i.cantidad, i.stock_minimo DESC, p.nombre`,
    []
  );
  return filas;
}

module.exports = {
  listar,
  obtenerPorId,
  listarCatalogo,
  listarSinVentas,
  listarVentasSemanales,
  listarExistenciasBajas,
};
