const test = require('node:test');
const assert = require('node:assert/strict');
const repository = require('../src/repositories/pedidos.repository');

test('listar filtra texto, estado, fechas y cliente con parámetros', async () => {
  const llamadas = [];
  const connection = {
    async execute(sql, parametros) {
      llamadas.push({ sql, parametros });
      return sql.includes('COUNT(*)')
        ? [[{ total: '4' }]]
        : [[{ id_pedido: 5, codigo: 'PED-005' }]];
    },
  };
  const resultado = await repository.listar({
    page: 2,
    limit: 5,
    q: 'PED',
    estado: 'pendiente',
    desde: '2026-09-01',
    hasta: '2026-09-30',
    cliente: '12345',
  }, connection);

  assert.equal(resultado.data[0].codigo, 'PED-005');
  assert.deepEqual(resultado.meta, { page: 2, limit: 5, total: 4 });
  assert.deepEqual(llamadas[0].parametros, [
    ...Array(8).fill('%PED%'),
    'pendiente',
    '2026-09-01',
    '2026-09-30',
    12345,
    '12345',
    5,
    5,
  ]);
  assert.deepEqual(llamadas[1].parametros, [
    ...Array(8).fill('%PED%'),
    'pendiente',
    '2026-09-01',
    '2026-09-30',
    12345,
    '12345',
  ]);
  assert.match(llamadas[0].sql, /ORDER BY p\.fecha_pedido DESC, p\.id DESC/);
  assert.match(llamadas[0].sql, /Detalle_pedido/);
});

test('obtenerPorId consulta pedido y líneas de producto con id parametrizado', async () => {
  const llamadas = [];
  const connection = {
    async execute(sql, parametros) {
      llamadas.push({ sql, parametros });
      return sql.includes('FROM Detalle_pedido')
        ? [[{ id_detalle: 4, producto: 'Jean azul' }]]
        : [[{ id_pedido: 8, codigo: 'PED-008' }]];
    },
  };
  const pedido = await repository.obtenerPorId(8, connection);

  assert.equal(pedido.detalles[0].producto, 'Jean azul');
  assert.deepEqual(llamadas.map((llamada) => llamada.parametros), [[8], [8]]);
  assert.match(llamadas[1].sql, /dp\.Pedidos_id = \?/);
});

test('obtiene el margen configurado del tipo de cliente activo con bloqueo', async () => {
  let llamada;
  const connection = {
    async execute(sql, parametros) {
      llamada = { sql, parametros };
      return [[{ porcentaje: '20.00' }]];
    },
  };
  const porcentaje = await repository.obtenerPorcentajeMargenCliente(9, connection);
  assert.equal(porcentaje, 20);
  assert.deepEqual(llamada.parametros, [9]);
  assert.match(llamada.sql, /JOIN Tipo_Cliente/);
  assert.match(llamada.sql, /estado_cliente = 1/);
  assert.match(llamada.sql, /FOR UPDATE/);
});

test('la consulta del producto de pedido recupera el costo para aplicar margen por cliente', async () => {
  let sql;
  const producto = await repository.verificarProductoExiste(3, {
    async execute(consulta) {
      sql = consulta;
      return [[{ id: 3, precio_compra: '10.00', precio_venta: '12.50' }]];
    },
  });
  assert.equal(producto.precio_compra, '10.00');
  assert.match(sql, /precio_compra/);
});

test('listarPedidosVencidosSinPago limita la selección a pedidos expirados sin crédito y saldo', async () => {
  let llamada;
  const connection = {
    async execute(sql, parametros) {
      llamada = { sql, parametros };
      return [[{ id: 8 }, { id: '12' }]];
    },
  };

  const ids = await repository.listarPedidosVencidosSinPago(connection);

  assert.deepEqual(ids, [8, 12]);
  assert.equal(llamada.parametros, undefined);
  assert.match(llamada.sql, /LOWER\(p\.estado\) = 'confirmado'/);
  assert.match(llamada.sql, /p\.credito_id IS NULL/);
  assert.match(llamada.sql, /p\.fecha_vencimiento <= CURRENT_TIMESTAMP/);
  assert.match(llamada.sql, /SUM\(a\.monto\)/);
});

