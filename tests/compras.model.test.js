const test = require('node:test');
const assert = require('node:assert/strict');
const { crearCompra } = require('../src/models/compra.model');

test('crearCompra representa campos físicos y deja estado/método ausentes explícitos', () => {
  const compra = crearCompra({
    id_compra: '8',
    codigo: 'COMP-008',
    id_proveedor: '2',
    proveedor: 'Textiles del Sur',
    nit_proveedor: '812345678',
    total: '120000.00',
    observaciones: 'Reposición',
    fecha_registro: '2026-09-10 10:00:00',
    fecha_actualizacion: null,
  });

  assert.equal(compra.id_compra, 8);
  assert.equal(compra.id_proveedor, 2);
  assert.equal(compra.total, 120000);
  assert.equal(compra.fecha_compra, null);
  assert.equal(compra.metodo_pago, null);
  assert.equal(compra.estado, null);
});

test('crearCompra normaliza detalles físicos sin alterar los importes', () => {
  const compra = crearCompra({
    id_compra: 8,
    codigo: 'COMP-008',
    id_proveedor: 2,
    total: '120000',
    detalles: [{
      id_detalle: '4',
      id_producto: '3',
      producto: 'Jean azul',
      cantidad: '2',
      costo_unitario: '60000',
      subtotal: '120000',
      fecha_compra: '2026-09-10 10:00:00',
    }],
  });

  assert.deepEqual(compra.detalles[0], {
    id_detalle: 4,
    id_producto: 3,
    producto: 'Jean azul',
    cantidad: 2,
    costo_unitario: 60000,
    subtotal: 120000,
    fecha_compra: '2026-09-10 10:00:00',
  });
});
