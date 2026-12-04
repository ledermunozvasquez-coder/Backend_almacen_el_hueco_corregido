const test = require('node:test');
const assert = require('node:assert/strict');
const repository = require('../src/repositories/ventas.repository');

test('listar filtra ventas con parámetros, paginación y orden estable', async () => {
  const consultas = [];
  const connection = {
    async execute(sql, parametros) {
      consultas.push({ sql, parametros });
      if (sql.includes('COUNT(*)')) return [[{ total: 1 }]];
      return [[{
        id_venta: 1,
        codigo: 'VT-001',
        total: '125',
      }]];
    },
  };

  const resultado = await repository.listar({
    page: 2,
    limit: 5,
    q: 'a%_',
    estado: 'ACTIVA',
    desde: '2026-09-01',
    hasta: '2026-09-30',
    cliente: 'Ana',
    fecha: undefined,
  }, connection);

  assert.equal(resultado.meta.total, 1);
  assert.equal(consultas.length, 2);
  assert.match(consultas[0].sql, /DATE_ADD\(\?, INTERVAL 1 DAY\)/);
  assert.match(consultas[0].sql, /ORDER BY v\.fecha_creacion DESC, v\.id DESC/);
  assert.match(consultas[0].sql, /LIMIT \? OFFSET \?/);
  assert.ok(consultas[0].parametros.includes('%a%_%'));
  assert.ok(consultas[0].parametros.includes('ACTIVA'));
  assert.ok(consultas[0].parametros.includes('2026-09-30'));
  assert.equal(consultas[0].parametros.at(-2), 5);
  assert.equal(consultas[0].parametros.at(-1), 5);
});

test('el reporte no suma borradores en proceso como ventas realizadas', async () => {
  let consulta;
  await repository.listarParaReporte({}, {
    async execute(sql) {
      consulta = sql;
      return [[]];
    },
  });
  assert.match(consulta, /UPPER\(v\.estado\) <> 'EN_PROCESO'/);
});

test('obtenerPorId consulta cabecera y líneas con parámetros', async () => {
  const consultas = [];
  const connection = {
    async execute(sql, parametros) {
      consultas.push({ sql, parametros });
      return sql.includes('Detalle_Venta')
        ? [[{ id_detalle: 7, id_producto: 3, subtotal: '50' }]]
        : [[{ id_venta: 1, total: '50' }]];
    },
  };

  const venta = await repository.obtenerPorId(1, connection);
  assert.equal(venta.detalles[0].id_detalle, 7);
  assert.deepEqual(consultas.map((consulta) => consulta.parametros), [[1], [1]]);
});

test('registra cambios de venta en la bitácora con actor y valores serializados', async () => {
  let llamada;
  await repository.registrarHistorial({
    idVenta: 17,
    accion: 'ANULAR',
    anteriores: { estado: 'ACTIVA' },
    nuevos: { estado: 'ANULADA' },
    idUsuario: 4,
  }, {
    async execute(sql, parametros) {
      llamada = { sql, parametros };
      return [{ affectedRows: 1 }];
    },
  });

  assert.match(llamada.sql, /INSERT INTO HistorialCambios/);
  assert.deepEqual(llamada.parametros, [
    17,
    'ANULAR',
    JSON.stringify({ estado: 'ACTIVA' }),
    JSON.stringify({ estado: 'ANULADA' }),
    4,
  ]);
});

test('persiste el costo histórico de venta en el detalle cuando está habilitado por migración 011', async () => {
  let llamada;
  await repository.insertarDetalle({
    cantidad: 2,
    precio_unitario: 25,
    precio_total: 50,
    costo_unitario: 20,
    Ventas_id: 7,
    Producto_id: 3,
  }, {
    async execute(sql, parametros) {
      llamada = { sql, parametros };
      return [{ affectedRows: 1 }];
    },
  });

  assert.match(llamada.sql, /costo_unitario/);
  assert.deepEqual(llamada.parametros, [2, 25, 50, 20, 7, 3]);
});
