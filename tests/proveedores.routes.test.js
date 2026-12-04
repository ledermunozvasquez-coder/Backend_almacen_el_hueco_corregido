const test = require('node:test');
const assert = require('node:assert/strict');
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-for-unit-tests-32chars';

const express = require('express');
const jwt = require('jsonwebtoken');
const crearRutasProveedores = require('../src/routes/proveedores.routes').crearRutasProveedores;
const manejarErrores = require('../src/middlewares/manejar-errores.middleware');

function proveedorFila(id) {
  return {
    id_proveedor: id,
    tipo_documento: 'NIT',
    documento: `80000000${id}`,
    primer_nombre: 'Textiles del Sur',
    nit: `80000000${id}`,
    telefono: '6041234567',
    correo: 'ventas@example.test',
    fecha_creacion: '2026-09-01',
    fecha_actualizacion: null,
    ultimas_compras: [],
  };
}

function proveedorValido() {
  return {
    nit: '812345678',
    razon_social: 'Textiles del Sur S.A.S.',
    regimen: 'responsable_iva',
    ciudad: 'Medellín',
    ubicacion: 'Centro',
    direccion: 'Calle 10 # 20-30',
    nombre_contacto: 'Ana',
    apellido_contacto: 'Pérez',
    tipo_documento_contacto: 'CC',
    documento_contacto: '12345678',
    correo: 'ana@example.test',
    telefono: '3001234567',
  };
}

test('rutas de proveedores respetan roles, validación y límites del esquema', async (t) => {
  const repository = {
    async listar({ page, limit }) {
      return {
        data: [proveedorFila(2)],
        meta: { page, limit, total: 1 },
      };
    },
    async obtenerPorId(id) {
      return id === 1 || id === 2 ? proveedorFila(id) : null;
    },
    async existeNit() { return false; },
    async contarCompras(id) { return id === 1 ? 2 : 0; },
    async eliminar() { return true; },
  };
  const rolesRepository = {
    async tieneRol(id, roles) {
      return [1, 2].includes(id)
        && roles.includes(id === 1 ? 'Administrador' : 'Vendedor');
    },
    async esAdministradorConPermiso(id, permiso) {
      return id === 1 && permiso === 'Gestionar Compras';
    },
  };
  const app = express();
  app.use(express.json());
  app.use('/api/v1', crearRutasProveedores({
    repository,
    rolesRepository,
    jwtSecret: process.env.JWT_SECRET,
  }));
  app.use(manejarErrores);

  const server = app.listen(0);
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
  const admin = jwt.sign({ sub: '1' }, process.env.JWT_SECRET);
  const vendedor = jwt.sign({ sub: '2' }, process.env.JWT_SECRET);
  const headers = (token, json = false) => ({
    Authorization: `Bearer ${token}`,
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  });

  assert.equal((await fetch(`${baseUrl}/proveedores`)).status, 401);

  const listado = await fetch(`${baseUrl}/proveedores?page=1`, {
    headers: headers(vendedor),
  });
  assert.equal(listado.status, 200);
  const listadoJson = await listado.json();
  assert.equal(listadoJson.data[0].estado, null);
  assert.equal(listadoJson.meta.estado_verificado, false);

  const detalle = await fetch(`${baseUrl}/proveedores/2`, {
    headers: headers(vendedor),
  });
  assert.equal(detalle.status, 200);
  assert.equal((await detalle.json()).data.id_proveedor, 2);

  const filtroEstado = await fetch(`${baseUrl}/proveedores?estado=activo`, {
    headers: headers(admin),
  });
  assert.equal(filtroEstado.status, 501);

  const paginaInvalida = await fetch(`${baseUrl}/proveedores?page=0`, {
    headers: headers(admin),
  });
  assert.equal(paginaInvalida.status, 422);

  const altaBloqueada = await fetch(`${baseUrl}/proveedores`, {
    method: 'POST',
    headers: headers(admin, true),
    body: JSON.stringify(proveedorValido()),
  });
  assert.equal(altaBloqueada.status, 501);
  assert.equal((await altaBloqueada.json()).error.code, 'ESQUEMA_PROVEEDORES_PENDIENTE');

  const altaVendedor = await fetch(`${baseUrl}/proveedores`, {
    method: 'POST',
    headers: headers(vendedor, true),
    body: JSON.stringify(proveedorValido()),
  });
  assert.equal(altaVendedor.status, 403);

  const correoInvalido = await fetch(`${baseUrl}/proveedores`, {
    method: 'POST',
    headers: headers(admin, true),
    body: JSON.stringify({ ...proveedorValido(), correo: 'no-es-correo' }),
  });
  assert.equal(correoInvalido.status, 422);

  const nitConCompras = await fetch(`${baseUrl}/proveedores/1`, {
    method: 'PUT',
    headers: headers(admin, true),
    body: JSON.stringify({ nit: '999999999' }),
  });
  assert.equal(nitConCompras.status, 409);

  const estadoNoDisponible = await fetch(`${baseUrl}/proveedores/2/estado`, {
    method: 'PATCH',
    headers: headers(admin, true),
    body: JSON.stringify({ estado: 'inactivo' }),
  });
  assert.equal(estadoNoDisponible.status, 501);

  const estadoConCampoExtra = await fetch(`${baseUrl}/proveedores/2/estado`, {
    method: 'PATCH',
    headers: headers(admin, true),
    body: JSON.stringify({ estado: 'inactivo', razon_social: 'Otro' }),
  });
  assert.equal(estadoConCampoExtra.status, 422);

  const proveedorConCompras = await fetch(`${baseUrl}/proveedores/1`, {
    method: 'DELETE',
    headers: headers(admin),
  });
  assert.equal(proveedorConCompras.status, 409);

  const proveedorSinCompras = await fetch(`${baseUrl}/proveedores/2`, {
    method: 'DELETE',
    headers: headers(admin),
  });
  assert.equal(proveedorSinCompras.status, 200);
  assert.equal((await proveedorSinCompras.json()).data.eliminado, true);
});
