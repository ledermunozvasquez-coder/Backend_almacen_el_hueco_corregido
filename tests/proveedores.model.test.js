const test = require('node:test');
const assert = require('node:assert/strict');
const { crearProveedor } = require('../src/models/proveedor.model');

test('crearProveedor conserva los campos físicos y no reasigna el nombre a razón social/contacto', () => {
  const proveedor = crearProveedor({
    id_proveedor: '3',
    tipo_documento: 'NIT',
    documento: '812345678',
    primer_nombre: 'Textiles del Sur',
    segundo_nombre: null,
    primer_apellido: null,
    segundo_apellido: null,
    nit: '812345678',
    telefono: '6041234567',
    correo: 'ventas@example.test',
    fecha_creacion: '2026-09-01',
    fecha_actualizacion: null,
  });

  assert.equal(proveedor.id_proveedor, 3);
  assert.equal(proveedor.nombre_registrado, 'Textiles del Sur');
  assert.equal(proveedor.razon_social, null);
  assert.equal(proveedor.nombre_contacto, null);
  assert.equal(proveedor.estado, null);
  assert.equal(proveedor.nit, '812345678');
});

test('crearProveedor transforma compras y totales en el modelo de detalle', () => {
  const proveedor = crearProveedor({
    id_proveedor: 3,
    nit: '812345678',
    ultimas_compras: [{
      id_compra: '8',
      codigo: 'COMP-008',
      total: '120000.00',
      fecha_compra: '2026-09-01 10:00:00',
    }],
  });

  assert.equal(proveedor.ultimas_compras[0].id_compra, 8);
  assert.equal(proveedor.ultimas_compras[0].total, 120000);
});
