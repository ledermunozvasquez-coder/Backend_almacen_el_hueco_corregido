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

async function obtenerPorProducto(idProducto, conexion) {
  const [filas] = await conexion.execute(
    `SELECT i.id AS id_inventario,
            i.Producto_id AS id_producto,
            i.cantidad,
            i.stock_minimo,
            i.stock_maximo,
            i.fecha_actualizacion
     FROM Inventario i
     WHERE i.Producto_id = ?
     FOR UPDATE`,
    [idProducto]
  );
  return filas[0] || null;
}

async function obtenerEstadoProductoParaActualizar(idProducto, conexion) {
  const [filas] = await conexion.execute(
    `SELECT i.id AS id_inventario,
            i.Producto_id AS id_producto,
            i.cantidad AS stock_fisico,
            p.stock_reservado,
            p.estado AS estado_producto
     FROM Inventario i
     INNER JOIN Producto p ON p.id = i.Producto_id
     WHERE i.Producto_id = ?
     FOR UPDATE`,
    [idProducto]
  );
  return filas[0] || null;
}

async function actualizarCantidad(idInventario, cantidad, conexion) {
  await conexion.execute(
    `UPDATE Inventario
     SET cantidad = ?, fecha_actualizacion = CURRENT_DATE
     WHERE id = ?`,
    [cantidad, idInventario]
  );
}

async function actualizarReservado(idProducto, cantidad, conexion) {
  await conexion.execute(
    'UPDATE Producto SET stock_reservado = ? WHERE id = ?',
    [cantidad, idProducto]
  );
}

async function crearMovimiento(
  { tipo, cantidad, motivo, idInventario, idUsuario },
  conexion
) {
  const [resultado] = await conexion.execute(
    `INSERT INTO Movimiento_Inventario (
       tipo_movimiento, cantidad, motivo, fecha, Inventario_id, Usuario_id
     ) VALUES (?, ?, ?, CURRENT_TIMESTAMP, ?, ?)`,
    [tipo, cantidad, motivo || null, idInventario, idUsuario]
  );
  return Number(resultado.insertId);
}

async function obtenerMovimientos(
  { idProducto, page, limit, desde, hasta },
  connection = pool
) {
  const condiciones = ['i.Producto_id = ?'];
  const parametros = [idProducto];
  if (desde) {
    condiciones.push('m.fecha >= ?');
    parametros.push(desde);
  }
  if (hasta) {
    condiciones.push('m.fecha < DATE_ADD(?, INTERVAL 1 DAY)');
    parametros.push(hasta);
  }
  const where = `WHERE ${condiciones.join(' AND ')}`;
  const offset = (page - 1) * limit;
  const [filas] = await connection.execute(
    `SELECT m.id AS id_movimiento,
            m.tipo_movimiento,
            m.cantidad,
            m.motivo,
            m.fecha,
            u.id AS id_usuario,
            CONCAT_WS(' ', u.primer_nombre, u.segundo_nombre,
                      u.primer_apellido, u.segundo_apellido) AS usuario
     FROM Movimiento_Inventario m
     INNER JOIN Inventario i ON i.id = m.Inventario_id
     INNER JOIN Usuario u ON u.id = m.Usuario_id
     ${where}
     ORDER BY m.fecha DESC, m.id DESC
     LIMIT ? OFFSET ?`,
    [...parametros, limit, offset]
  );
  const [conteo] = await connection.execute(
    `SELECT COUNT(*) AS total
     FROM Movimiento_Inventario m
     INNER JOIN Inventario i ON i.id = m.Inventario_id
     ${where}`,
    parametros
  );
  return {
    data: filas,
    meta: { page, limit, total: Number(conteo[0].total) },
  };
}

module.exports = {
  ejecutarTransaccion,
  obtenerPorProducto,
  obtenerEstadoProductoParaActualizar,
  actualizarCantidad,
  actualizarReservado,
  crearMovimiento,
  obtenerMovimientos,
};
