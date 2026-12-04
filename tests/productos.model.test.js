const test = require('node:test');
const assert = require('node:assert/strict');
const { crearProducto } = require('../src/models/producto.model');

test('crearProducto normaliza valores SQL sin incluir campos de costo', () => {
  const producto = crearProducto({
    id_producto: 4,
    nombre: 'Jean azul',
    id_categoria: 2,
    categoria: 'Jeans',
    precio_venta: '50000.00',
    estado: 1,
    existencia_fisica: '12',
    stock_minimo: '3',
    precio_compra: '40000.00',
  });

  assert.deepEqual(producto, {
    id_producto: 4,
    nombre: 'Jean azul',
    id_categoria: 2,
    categoria: 'Jeans',
    precio_venta: 50000,
    estado: 'activo',
    existencia_fisica: 12,
    stock_minimo: 3,
  });
  assert.equal(Object.hasOwn(producto, 'precio_compra'), false);
});

test('crearProducto representa producto sin fila de inventario y muestra venta más reciente', () => {
  const producto = crearProducto({
    id_producto: 4,
    nombre: 'Jean azul',
    id_categoria: 2,
    categoria: 'Jeans',
    precio_venta: '50000.00',
    estado: 0,
    existencia_fisica: null,
    stock_minimo: null,
    ultima_venta: null,
  }, { catalogo: true });

  assert.equal(producto.existencia_fisica, null);
  assert.equal(producto.stock_minimo, null);
  assert.equal(producto.agotado_fisicamente, true);
  assert.equal(producto.estado, 'inactivo');
  assert.equal(producto.ultima_venta, null);
});
