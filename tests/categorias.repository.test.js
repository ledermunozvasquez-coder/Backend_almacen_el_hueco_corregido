const test = require('node:test');
const assert = require('node:assert/strict');
const repository = require('../src/repositories/categorias.repository');

test('listar filtra estado y búsqueda por id/nombre con parámetros', async () => {
  const llamadas = [];
  const connection = {
    async execute(sql, parametros) {
      llamadas.push({ sql, parametros });
      return sql.includes('COUNT(*)')
        ? [[{ total: '1' }]]
        : [[{
          id_categoria: 2,
          nombre: 'Jeans',
          estado: 1,
          cantidad_productos: '3',
        }]];
    },
  };

  const resultado = await repository.listar({
    page: 1,
    limit: 10,
    estado: 1,
    q: '2',
  }, connection);

  assert.equal(resultado.data[0].nombre, 'Jeans');
  assert.deepEqual(llamadas[0].parametros, [1, 2, '%2%', 10, 0]);
  assert.deepEqual(llamadas[1].parametros, [1, 2, '%2%']);
  assert.match(llamadas[0].sql, /LEFT JOIN Producto p ON p\.Categoria_id = c\.id/);
});

test('detalle consulta productos asociados mediante Categoria_id', async () => {
  let llamadaProductos;
  const connection = {
    async execute(sql, parametros) {
      if (sql.includes('LEFT JOIN Producto')) {
        return [[{
          id_categoria: 2,
          nombre: 'Jeans',
          descripcion: null,
          fecha_creacion: '2026-09-01',
          fecha_actualizacion: null,
          estado: 1,
          cantidad_productos: 1,
        }]];
      }
      llamadaProductos = { sql, parametros };
      return [[{ id_producto: 8, nombre: 'Jean azul', estado: 1 }]];
    },
  };

  const categoria = await repository.obtenerPorId(2, connection);
  assert.equal(categoria.productos[0].id_producto, 8);
  assert.deepEqual(llamadaProductos.parametros, [2]);
  assert.match(llamadaProductos.sql, /WHERE Categoria_id = \?/);
});
