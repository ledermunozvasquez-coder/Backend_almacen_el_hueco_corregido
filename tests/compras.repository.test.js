const test = require('node:test');
const assert = require('node:assert/strict');
const repository = require('../src/repositories/compras.repository');

test('listar filtra q, proveedor y fechas mediante parámetros', async () => {
  const llamadas = [];
  const connection = {
    async execute(sql, parametros) {
      llamadas.push({ sql, parametros });
      return sql.includes('COUNT(*)')
        ? [[{ total: '3' }]]
        : [[{ id_compra: 1, codigo: 'COMP-001' }]];
    },
  };
  const resultado = await repository.listar({
    page: 2,
    limit: 5,
    q: 'COMP',
    proveedor: 'Textiles',
    desde: '2026-09-01',
    hasta: '2026-09-30',
  }, connection);

  assert.equal(resultado.data[0].codigo, 'COMP-001');
  assert.deepEqual(resultado.meta, { page: 2, limit: 5, total: 3 });
  assert.deepEqual(llamadas[0].parametros, [
    ...Array(7).fill('%COMP%'),
    '%Textiles%',
    '%Textiles%',
    '2026-09-01',
    '2026-09-30',
    5,
    5,
  ]);
  assert.deepEqual(llamadas[1].parametros, [
    ...Array(7).fill('%COMP%'),
    '%Textiles%',
    '%Textiles%',
    '2026-09-01',
    '2026-09-30',
  ]);
  assert.match(llamadas[0].sql, /ORDER BY c\.fecha_creacion DESC, c\.id DESC/);
  assert.match(llamadas[0].sql, /DATE_ADD\(\?, INTERVAL 1 DAY\)/);
});

test('proveedor numérico filtra por id o NIT exacto', async () => {
  const llamadas = [];
  const connection = {
    async execute(sql, parametros) {
      llamadas.push({ sql, parametros });
      return sql.includes('COUNT(*)')
        ? [[{ total: '0' }]]
        : [[]];
    },
  };
  await repository.listar({
    page: 1,
    limit: 10,
    proveedor: '812345678',
  }, connection);

  assert.deepEqual(llamadas[0].parametros, [812345678, '812345678', 10, 0]);
  assert.match(llamadas[0].sql, /c\.Proveedores_id = \? OR p\.nit_proveedor = \?/);
  assert.deepEqual(llamadas[1].parametros, [812345678, '812345678']);
});

test('detalle consulta compra y líneas con producto usando ids parametrizados', async () => {
  const llamadas = [];
  const connection = {
    async execute(sql, parametros) {
      llamadas.push({ sql, parametros });
      return sql.includes('FROM Detalle_Compra')
        ? [[{ id_detalle: 3, producto: 'Jean', cantidad: 2 }]]
        : [[{ id_compra: 9, codigo: 'COMP-009' }]];
    },
  };
  const compra = await repository.obtenerPorId(9, connection);

  assert.equal(compra.detalles[0].producto, 'Jean');
  assert.deepEqual(llamadas.map((llamada) => llamada.parametros), [[9], [9]]);
  assert.match(llamadas[1].sql, /p\.id = dc\.Producto_id/);
});

test('listarDelPeriodo filtra por límites inclusivo/exclusivo', async () => {
  let llamada;
  const connection = {
    async execute(sql, parametros) {
      llamada = { sql, parametros };
      return [[{ id_compra: 4 }]];
    },
  };
  const filas = await repository.listarDelPeriodo({
    desde: '2026-09-01 00:00:00',
    hasta: '2026-10-01 00:00:00',
  }, connection);

  assert.equal(filas[0].id_compra, 4);
  assert.deepEqual(llamada.parametros, [
    '2026-09-01 00:00:00',
    '2026-10-01 00:00:00',
  ]);
  assert.match(llamada.sql, /c\.fecha_creacion < \?/);
});
