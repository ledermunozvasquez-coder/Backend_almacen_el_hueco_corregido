const test = require('node:test');
const assert = require('node:assert/strict');
const repository = require('../src/repositories/inventario.repository');

test('ejecutarTransaccion confirma y libera la conexión', async () => {
  const eventos = [];
  const conexion = {
    async beginTransaction() { eventos.push('begin'); },
    async commit() { eventos.push('commit'); },
    async rollback() { eventos.push('rollback'); },
    release() { eventos.push('release'); },
  };
  const resultado = await repository.ejecutarTransaccion(
    async () => 'ok',
    { async getConnection() { return conexion; } }
  );

  assert.equal(resultado, 'ok');
  assert.deepEqual(eventos, ['begin', 'commit', 'release']);
});

test('ejecutarTransaccion revierte y libera ante error', async () => {
  const eventos = [];
  const conexion = {
    async beginTransaction() { eventos.push('begin'); },
    async commit() { eventos.push('commit'); },
    async rollback() { eventos.push('rollback'); },
    release() { eventos.push('release'); },
  };
  const esperado = new Error('fallo de operación');

  await assert.rejects(
    repository.ejecutarTransaccion(
      async () => { throw esperado; },
      { async getConnection() { return conexion; } }
    ),
    (error) => error === esperado
  );
  assert.deepEqual(eventos, ['begin', 'rollback', 'release']);
});

test('obtenerMovimientos aplica rango, paginación y parámetros', async () => {
  const llamadas = [];
  const connection = {
    async execute(sql, parametros) {
      llamadas.push({ sql, parametros });
      return sql.includes('COUNT(*)')
        ? [[{ total: '1' }]]
        : [[{ id_movimiento: 8, tipo_movimiento: 'ENTRADA' }]];
    },
  };
  const resultado = await repository.obtenerMovimientos({
    idProducto: 5,
    page: 2,
    limit: 10,
    desde: '2026-01-01',
    hasta: '2026-01-31',
  }, connection);

  assert.equal(resultado.data[0].tipo_movimiento, 'ENTRADA');
  assert.deepEqual(resultado.meta, { page: 2, limit: 10, total: 1 });
  assert.deepEqual(llamadas[0].parametros, [5, '2026-01-01', '2026-01-31', 10, 10]);
  assert.deepEqual(llamadas[1].parametros, [5, '2026-01-01', '2026-01-31']);
  assert.match(llamadas[0].sql, /Movimiento_Inventario/);
});

test('obtenerEstadoProductoParaActualizar bloquea producto e inventario con parámetros', async () => {
  let llamada;
  const connection = {
    async execute(sql, parametros) {
      llamada = { sql, parametros };
      return [[{
        id_inventario: 4,
        id_producto: 5,
        stock_fisico: 12,
        stock_reservado: 3,
        estado_producto: 1,
      }]];
    },
  };

  const fila = await repository.obtenerEstadoProductoParaActualizar(5, connection);

  assert.equal(fila.stock_reservado, 3);
  assert.deepEqual(llamada.parametros, [5]);
  assert.match(llamada.sql, /INNER JOIN Producto/);
  assert.match(llamada.sql, /FOR UPDATE/);
});

test('actualizarReservado modifica Producto con valores parametrizados', async () => {
  let llamada;
  const connection = {
    async execute(sql, parametros) {
      llamada = { sql, parametros };
      return [{ affectedRows: 1 }];
    },
  };

  await repository.actualizarReservado(5, 6, connection);

  assert.equal(llamada.sql, 'UPDATE Producto SET stock_reservado = ? WHERE id = ?');
  assert.deepEqual(llamada.parametros, [6, 5]);
});
