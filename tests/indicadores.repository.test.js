const test = require('node:test');
const assert = require('node:assert/strict');
const repository = require('../src/repositories/indicadores.repository');

test('consultarPeriodo incluye solo ventas confirmadas y parametriza ambas fechas', async () => {
  const consultas = [];
  const connection = {
    async execute(sql, parametros) {
      consultas.push({ sql, parametros });
      return sql.includes('YEARWEEK')
        ? [[{ semana: 202640, inicio_semana: '2026-10-05', total_ventas: '120' }]]
        : [[{ total_ventas: '120' }]];
    },
  };
  const resultado = await repository.consultarPeriodo({
    desde: '2026-10-01',
    hasta: '2026-11-01',
  }, connection);

  assert.equal(resultado.total_ventas, 120);
  assert.equal(resultado.semanas[0].total_ventas, '120');
  assert.equal(consultas.length, 2);
  for (const consulta of consultas) {
    assert.match(consulta.sql, /v\.estado = 'ACTIVA'/);
    assert.deepEqual(consulta.parametros, ['2026-10-01', '2026-11-01']);
  }
});

test('consultas de productos y categorías usan relaciones físicas y fechas parametrizadas', async () => {
  const consultas = [];
  const connection = {
    async execute(sql, parametros) {
      consultas.push({ sql, parametros });
      return [[]];
    },
  };
  await repository.listarVentasProducto({ desde: 'd', hasta: 'h' }, connection);
  await repository.listarVentasPorCategoria({ desde: 'd', hasta: 'h' }, connection);
  assert.match(consultas[0].sql, /Detalle_Venta dv/);
  assert.match(consultas[1].sql, /Categoria c ON c\.id = p\.Categoria_id/);
  assert.deepEqual(consultas.map((consulta) => consulta.parametros), [['d', 'h'], ['d', 'h']]);
});

test('resumen mensual y existencias agregan tablas físicas con fechas parametrizadas', async () => {
  const consultas = [];
  const connection = {
    async execute(sql, parametros) {
      consultas.push({ sql, parametros });
      return [[{
        total_compras: '40',
        total_ventas: '60',
        id_categoria: 1,
        categoria: 'Ropa',
        unidades_en_existencia: '5',
      }]];
    },
  };
  await repository.consultarTotalesMes({
    desde: '2026-10-01',
    hasta: '2026-11-01',
  }, connection);
  await repository.listarExistenciasPorCategoria(connection);
  assert.match(consultas[0].sql, /FROM Compras c/);
  assert.deepEqual(consultas[0].parametros, ['2026-10-01', '2026-11-01']);
  assert.match(consultas[2].sql, /Inventario i ON i\.Producto_id = p\.id/);
  assert.equal(consultas[2].parametros, undefined);
});
