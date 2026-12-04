const test = require('node:test');
const assert = require('node:assert/strict');
const repository = require('../src/repositories/productos.repository');

test('listar pagina y busca por id o nombre con parámetros', async () => {
  const llamadas = [];
  const connection = {
    async execute(sql, parametros) {
      llamadas.push({ sql, parametros });
      return sql.includes('COUNT(*)')
        ? [[{ total: '2' }]]
        : [[{
          id_producto: 7,
          nombre: 'Jean azul',
          id_categoria: 2,
          categoria: 'Jeans',
          precio_venta: '50000.00',
          estado: 1,
          existencia_fisica: 12,
          stock_minimo: 3,
        }]];
    },
  };

  const resultado = await repository.listar({
    page: 2,
    limit: 10,
    categoria: 2,
    estado: 1,
    q: '7',
  }, connection);

  assert.equal(resultado.data[0].nombre, 'Jean azul');
  assert.deepEqual(resultado.meta, { page: 2, limit: 10, total: 2 });
  assert.deepEqual(llamadas[0].parametros, [2, 1, 7, '%7%', 10, 10]);
  assert.deepEqual(llamadas[1].parametros, [2, 1, 7, '%7%']);
  assert.match(llamadas[0].sql, /LEFT JOIN Inventario i ON i\.Producto_id = p\.id/);
  assert.doesNotMatch(llamadas[0].sql, /stock_reservado|precio_mayorista|codigo/);
});

test('catalogo restringe productos activos y parametriza categoría/búsqueda', async () => {
  let llamada;
  const connection = {
    async execute(sql, parametros) {
      llamada = { sql, parametros };
      return [[{ id_producto: 3, nombre: 'Jean' }]];
    },
  };

  const filas = await repository.listarCatalogo({
    categoria: 4,
    q: 'JEAN',
  }, connection);

  assert.equal(filas.length, 1);
  assert.deepEqual(llamada.parametros, [4, 1, '%JEAN%']);
  assert.match(llamada.sql, /p\.estado = \?/);
});

test('listarSinVentas y ventas semanales usan tablas y filtros físicos', async () => {
  const llamadas = [];
  const connection = {
    async execute(sql, parametros) {
      llamadas.push({ sql, parametros });
      return [[{ id_producto: 3, semana: 202625, unidades_vendidas: '2', total_vendido: '90' }]];
    },
  };

  await repository.listarSinVentas({ meses: 6 }, connection);
  const ventas = await repository.listarVentasSemanales({
    idProducto: 3,
    desde: '2026-01-01',
    hasta: '2026-01-31',
  }, connection);

  assert.deepEqual(llamadas[0].parametros, [6]);
  assert.match(llamadas[0].sql, /Detalle_Venta/);
  assert.deepEqual(llamadas[1].parametros, [3, '2026-01-01', '2026-01-31']);
  assert.match(llamadas[1].sql, /YEARWEEK\(v\.fecha_creacion, 3\)/);
  assert.equal(ventas[0].unidades_vendidas, '2');
});

test('existencias bajas informa compra más reciente y su proveedor', async () => {
  let llamada;
  const connection = {
    async execute(sql, parametros) {
      llamada = { sql, parametros };
      return [[{ id_producto: 2, ultima_fecha_compra: '2026-05-01' }]];
    },
  };

  const filas = await repository.listarExistenciasBajas(connection);
  assert.equal(filas[0].ultima_fecha_compra, '2026-05-01');
  assert.deepEqual(llamada.parametros, []);
  assert.match(llamada.sql, /i\.cantidad <= i\.stock_minimo/);
  assert.match(llamada.sql, /Detalle_Compra/);
  assert.match(llamada.sql, /Proveedores/);
});
