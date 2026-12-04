const test = require('node:test');
const assert = require('node:assert/strict');
const { crearCliente } = require('../src/models/cliente.model');

test('crearCliente normaliza los campos físicos y declara ausentes sin inferirlos', () => {
  const cliente = crearCliente({
    id_cliente: 4,
    tipo_documento: 'Cédula',
    documento: '3344556677',
    primer_nombre: 'Lucía',
    segundo_nombre: null,
    primer_apellido: 'Pérez',
    segundo_apellido: null,
    telefono: '3154445566',
    correo: 'lucia@example.test',
    fecha_creacion: '2026-09-06',
    fecha_actualizacion: null,
    estado_cliente: 1,
    tipo_cliente: 'Al Detal',
    porcentaje_tipo_cliente: '25.00',
  });

  assert.equal(cliente.id_cliente, 4);
  assert.equal(cliente.nombre_registrado, 'Lucía Pérez');
  assert.equal(cliente.tipo_cliente, 'Al Detal');
  assert.equal(cliente.porcentaje_tipo_cliente, 25);
  assert.equal(cliente.estado, 'activo');
  assert.equal(cliente.razon_social, null);
  assert.equal(cliente.acepta_tratamiento_datos, null);
});
