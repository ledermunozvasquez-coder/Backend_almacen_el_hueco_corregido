const { pool } = require('../config/base-datos');

const CAMPOS_CLIENTE = `
  SELECT c.id AS id_cliente,
         c.tipo_documento,
         c.documento,
         c.primer_nombre,
         c.segundo_nombre,
         c.primer_apellido,
         c.segundo_apellido,
         c.telefono,
         c.correo,
         c.fecha_creacion,
         c.fecha_actualizacion,
         c.estado_cliente,
         t.nombre AS tipo_cliente,
         t.porcentaje AS porcentaje_tipo_cliente
  FROM Clientes c
  INNER JOIN Tipo_Cliente t ON t.id = c.Tipo_Cliente_id`;

function construirFiltros({ q, tipo, estado }) {
  const condiciones = [];
  const parametros = [];

  if (q) {
    condiciones.push(`(
      LOWER(c.documento) LIKE LOWER(?) OR
      LOWER(c.tipo_documento) LIKE LOWER(?) OR
      LOWER(c.primer_nombre) LIKE LOWER(?) OR
      LOWER(c.segundo_nombre) LIKE LOWER(?) OR
      LOWER(c.primer_apellido) LIKE LOWER(?) OR
      LOWER(c.segundo_apellido) LIKE LOWER(?) OR
      LOWER(c.correo) LIKE LOWER(?) OR
      LOWER(c.telefono) LIKE LOWER(?)
    )`);
    parametros.push(...Array(8).fill(`%${q}%`));
  }
  if (tipo) {
    condiciones.push('LOWER(t.nombre) = LOWER(?)');
    parametros.push(tipo === 'mayorista' ? 'Mayorista' : 'Al Detal');
  }
  if (estado !== undefined) {
    condiciones.push('c.estado_cliente = ?');
    parametros.push(estado === 'activo' ? 1 : 0);
  }

  return {
    where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    parametros,
  };
}

async function listar({ page, limit, q, tipo, estado }, connection = pool) {
  const filtros = construirFiltros({ q, tipo, estado });
  const offset = (page - 1) * limit;
  const [filas] = await connection.execute(
    `${CAMPOS_CLIENTE}
     ${filtros.where}
     ORDER BY c.id
     LIMIT ? OFFSET ?`,
    [...filtros.parametros, limit, offset]
  );
  const [conteo] = await connection.execute(
    `SELECT COUNT(*) AS total
     FROM Clientes c
     INNER JOIN Tipo_Cliente t ON t.id = c.Tipo_Cliente_id
     ${filtros.where}`,
    filtros.parametros
  );
  return {
    data: filas,
    meta: { page, limit, total: Number(conteo[0].total) },
  };
}

async function obtenerPorId(id, connection = pool) {
  const [clientes] = await connection.execute(
    `${CAMPOS_CLIENTE} WHERE c.id = ? LIMIT 1`,
    [id]
  );
  if (clientes.length === 0) {
    return null;
  }

  const [creditos] = await connection.execute(
    `SELECT cr.id AS id_credito,
            cr.cupo_maximo,
            cr.cuotas,
            cr.saldo_pendiente,
            cr.estado_credito,
            cr.fecha_creacion
     FROM Credito cr
     WHERE cr.Clientes_id = ?
     ORDER BY cr.fecha_creacion DESC, cr.id DESC`,
    [id]
  );
  const [pedidos] = await connection.execute(
    `SELECT p.id AS id_pedido,
            p.codigo,
            p.fecha_pedido,
            p.estado,
            p.fecha_vencimiento,
            COUNT(dp.id) AS cantidad_detalles
     FROM Pedidos p
     LEFT JOIN Detalle_pedido dp ON dp.Pedidos_id = p.id
     WHERE p.Clientes_id = ?
     GROUP BY p.id, p.codigo, p.fecha_pedido, p.estado, p.fecha_vencimiento
     ORDER BY p.fecha_pedido DESC, p.id DESC
     LIMIT 5`,
    [id]
  );
  return { ...clientes[0], creditos, ultimos_pedidos: pedidos };
}

async function existeDocumento(documento, idExcluir, connection = pool) {
  const condiciones = ['documento = ?'];
  const parametros = [documento];
  if (idExcluir !== undefined && idExcluir !== null) {
    condiciones.push('id <> ?');
    parametros.push(idExcluir);
  }
  const [filas] = await connection.execute(
    `SELECT id FROM Clientes WHERE ${condiciones.join(' AND ')} LIMIT 1`,
    parametros
  );
  return filas.length > 0;
}

async function obtenerTipoCliente(tipo, connection = pool) {
  const nombre = tipo === 'mayorista' ? 'Mayorista' : 'Al Detal';
  const [filas] = await connection.execute(
    `SELECT id, nombre, porcentaje
     FROM Tipo_Cliente
     WHERE LOWER(nombre) = LOWER(?)
     LIMIT 1`,
    [nombre]
  );
  return filas[0] || null;
}

async function contarPedidos(id, connection = pool) {
  const [filas] = await connection.execute(
    'SELECT COUNT(*) AS total FROM Pedidos WHERE Clientes_id = ?',
    [id]
  );
  return Number(filas[0].total);
}

async function contarPedidosPendientes(id, connection = pool) {
  const [filas] = await connection.execute(
    `SELECT COUNT(*) AS total
     FROM Pedidos
     WHERE Clientes_id = ?
       AND LOWER(estado) IN ('pendiente', 'confirmado', 'preparando')`,
    [id]
  );
  return Number(filas[0].total);
}

async function actualizar(id, cambios, connection = pool) {
  const columnas = {
    tipo_documento: 'tipo_documento',
    documento: 'documento',
    primer_nombre: 'primer_nombre',
    segundo_nombre: 'segundo_nombre',
    primer_apellido: 'primer_apellido',
    segundo_apellido: 'segundo_apellido',
    telefono: 'telefono',
    correo: 'correo',
    Tipo_Cliente_id: 'Tipo_Cliente_id',
    estado_cliente: 'estado_cliente',
  };
  const entradas = Object.entries(cambios)
    .filter(([campo]) => Object.prototype.hasOwnProperty.call(columnas, campo));
  if (entradas.length === 0) {
    return false;
  }
  const asignaciones = entradas.map(([campo]) => `${columnas[campo]} = ?`);
  const valores = entradas.map(([, valor]) => valor);
  const [resultado] = await connection.execute(
    `UPDATE Clientes
     SET ${asignaciones.join(', ')}, fecha_actualizacion = CURRENT_DATE()
     WHERE id = ?`,
    [...valores, id]
  );
  if (resultado.affectedRows > 0) {
    return true;
  }
  const [filas] = await connection.execute(
    'SELECT id FROM Clientes WHERE id = ? LIMIT 1',
    [id]
  );
  return filas.length > 0;
}

module.exports = {
  listar,
  obtenerPorId,
  existeDocumento,
  obtenerTipoCliente,
  contarPedidos,
  contarPedidosPendientes,
  actualizar,
};
