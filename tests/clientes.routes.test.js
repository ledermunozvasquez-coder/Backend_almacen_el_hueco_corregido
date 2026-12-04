const test = require('node:test');
const assert = require('node:assert/strict');
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-for-unit-tests-32chars';

const express = require('express');
const jwt = require('jsonwebtoken');
const crearRutasClientes = require('../src/routes/clientes.routes').crearRutasClientes;
const manejarErrores = require('../src/middlewares/manejar-errores.middleware');

function filaCliente() {
  return {
    id_cliente: 1,
    tipo_documento: 'Cédula',
    documento: '1234567890',
    primer_nombre: 'Ana',
    segundo_nombre: null,
    primer_apellido: 'Pérez',
    segundo_apellido: null,
    telefono: '3001234567',
    correo: 'ana@example.test',
    fecha_creacion: '2026-09-01',
    fecha_actualizacion: null,
    estado_cliente: 1,
    tipo_cliente: 'Al Detal',
    porcentaje_tipo_cliente: '25.00',
    creditos: [],
    ultimos_pedidos: [],
  };
}

function clienteValido() {
  return {
    tipo_cliente: 'detal',
    nombre_contacto: 'Ana',
    apellido: 'Pérez',
    tipo_documento: 'Cédula',
    numero_documento: '1234567890',
    correo: 'ana@example.test',
    telefono: '3001234567',
    direccion: 'Calle 1',
    ciudad: 'Medellín',
    acepta_tratamiento_datos: true,
  };
}

test('rutas de clientes aplican roles, validaciones y exponen límites del esquema', async (t) => {
  const repository = {
    async listar({ page, limit }) {
      return { data: [filaCliente()], meta: { page, limit, total: 1 } };
    },
    async obtenerPorId(id) { return id === 1 ? filaCliente() : null; },
    async existeDocumento() { return false; },
    async obtenerTipoCliente() { return { id: 2, nombre: 'Al Detal' }; },
    async contarPedidos() { return 0; },
    async contarPedidosPendientes() { return 1; },
    async actualizar() { return true; },
  };
  const rolesRepository = {
    async tieneRol(id, roles) {
      return roles.includes(id === 1 ? 'Administrador' : 'Vendedor');
    },
  };
  const app = express();
  app.use(express.json());
  app.use('/api/v1', crearRutasClientes({
    repository,
    rolesRepository,
    jwtSecret: process.env.JWT_SECRET,
  }));
  app.use(manejarErrores);

  const server = app.listen(0);
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    server.closeAllConnections();
  }));
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
  const admin = jwt.sign({ sub: '1' }, process.env.JWT_SECRET);
  const vendedor = jwt.sign({ sub: '2' }, process.env.JWT_SECRET);
  const headers = (token, json = false) => ({
    Authorization: `Bearer ${token}`,
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  });

  assert.equal((await fetch(`${baseUrl}/clientes`)).status, 401);

  const lista = await fetch(`${baseUrl}/clientes?tipo=detal&estado=activo`, {
    headers: headers(vendedor),
  });
  assert.equal(lista.status, 200);
  const listaJson = await lista.json();
  assert.equal(listaJson.data[0].estado, 'activo');
  assert.ok(listaJson.meta.campos_no_disponibles.includes('Clientes.acepta_tratamiento_datos'));

  const detalle = await fetch(`${baseUrl}/clientes/1`, {
    headers: headers(vendedor),
  });
  assert.equal(detalle.status, 200);
  assert.equal((await detalle.json()).data.nombre_registrado, 'Ana Pérez');
  assert.equal((await fetch(`${baseUrl}/clientes/99`, {
    headers: headers(vendedor),
  })).status, 404);

  const sinConsentimiento = await fetch(`${baseUrl}/clientes`, {
    method: 'POST',
    headers: headers(vendedor, true),
    body: JSON.stringify({ ...clienteValido(), acepta_tratamiento_datos: false }),
  });
  assert.equal(sinConsentimiento.status, 422);

  const altaBloqueada = await fetch(`${baseUrl}/clientes`, {
    method: 'POST',
    headers: headers(vendedor, true),
    body: JSON.stringify(clienteValido()),
  });
  assert.equal(altaBloqueada.status, 501);

  const actualizacionBloqueada = await fetch(`${baseUrl}/clientes/1`, {
    method: 'PUT',
    headers: headers(vendedor, true),
    body: JSON.stringify({ direccion: 'Calle nueva 10' }),
  });
  assert.equal(actualizacionBloqueada.status, 501);

  const desactivacionPendiente = await fetch(`${baseUrl}/clientes/1/estado`, {
    method: 'PATCH',
    headers: headers(admin, true),
    body: JSON.stringify({ estado: 'inactivo' }),
  });
  assert.equal(desactivacionPendiente.status, 409);

  const desactivacionConfirmada = await fetch(`${baseUrl}/clientes/1/estado`, {
    method: 'PATCH',
    headers: headers(admin, true),
    body: JSON.stringify({
      estado: 'inactivo',
      confirmar_pedidos_pendientes: true,
    }),
  });
  assert.equal(desactivacionConfirmada.status, 200);

  const borrarVendedor = await fetch(`${baseUrl}/clientes/1`, {
    method: 'DELETE',
    headers: headers(vendedor),
  });
  assert.equal(borrarVendedor.status, 403);

  const borrarAdministrador = await fetch(`${baseUrl}/clientes/1`, {
    method: 'DELETE',
    headers: headers(admin),
  });
  assert.equal(borrarAdministrador.status, 200);
});
