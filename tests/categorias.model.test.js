const test = require('node:test');
const assert = require('node:assert/strict');
const { crearCategoria } = require('../src/models/categoria.model');

test('crearCategoria transforma el estado, el conteo y los productos físicos', () => {
  const categoria = crearCategoria({
    id_categoria: '3',
    nombre: 'Jeans',
    descripcion: null,
    estado: 0,
    fecha_creacion: '2026-09-01',
    fecha_actualizacion: null,
    cantidad_productos: '2',
    productos: [{ id_producto: '8', nombre: 'Jean azul', estado: 1 }],
  });

  assert.equal(categoria.id_categoria, 3);
  assert.equal(categoria.estado, 'inactiva');
  assert.equal(categoria.cantidad_productos, 2);
  assert.deepEqual(categoria.productos, [{
    id_producto: 8,
    nombre: 'Jean azul',
    estado: 'activo',
  }]);
  assert.equal(Object.hasOwn(categoria, 'id_categoria_padre'), false);
});
