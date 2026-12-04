const test = require('node:test');
const assert = require('node:assert/strict');
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-for-unit-tests-32chars';

const express = require('express');
const jwt = require('jsonwebtoken');
const crearRutasVentas = require('../src/routes/ventas.routes').crearRutasVentas;
const { crearServicioVentas } = require('../src/services/ventas.service');
const manejarErrores = require('../src/middlewares/manejar-errores.middleware');

function filaVenta(id = 1) {
  return {
    id_venta: id,
    codigo: `VT-${id}`,
    id_cliente: 2,
    cliente: 'Cliente Mostrador',
    documento_cliente: '123',
    fecha: '2026-09-08',
    total: '100',
    pago: '100',
    saldo_pendiente: '0',
    tipo_transaccion: 'Contado',
    metodo_pago: 'Efectivo',
    estado: 'ACTIVA',
    detalles: [],
  };
}

test('rutas de ventas aplican filtros, permisos y bloqueos trazables', async (t) => {
  const repository = {
    async listar({ page, limit }) {
      return { data: [filaVenta()], meta: { page, limit, total: 1 } };
    },
    async listarParaReporte() { return [filaVenta()]; },
    async obtenerPorId(id) { return id === 1 ? filaVenta() : null; },
  };
  const rolesRepository = {
    async tieneRol(id, roles) {
      return roles.includes(id === 1 ? 'Administrador' : 'Vendedor');
    },
    async esAdministradorConPermiso(id, permiso) {
      return id === 1 && permiso === 'Gestionar Ventas';
    },
  };
  const servicio = crearServicioVentas(repository, {
    async generarPdfVentas() { return Buffer.from('%PDF-test'); },
    async generarExcelVentas() { return Buffer.from('xlsx-test'); },
  });
  const app = express();
  app.use(express.json());
  app.use('/api/v1', crearRutasVentas({
    service: servicio,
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

  assert.equal((await fetch(`${baseUrl}/ventas`)).status, 401);
  const listado = await fetch(`${baseUrl}/ventas?q=VT&desde=2026-09-01`, {
    headers: headers(vendedor),
  });
  assert.equal(listado.status, 200);
  assert.equal((await listado.json()).data[0].total, 100);
  const borradores = await fetch(`${baseUrl}/ventas?estado=EN_PROCESO`, {
    headers: headers(vendedor),
  });
  assert.equal(borradores.status, 200);

  assert.equal((await fetch(`${baseUrl}/ventas?limit=101`, {
    headers: headers(admin),
  })).status, 422);
  assert.equal((await fetch(`${baseUrl}/ventas/99`, {
    headers: headers(admin),
  })).status, 404);
  assert.equal((await fetch(`${baseUrl}/reportes/ventas?formato=pdf`, {
    headers: headers(admin),
  })).status, 422);
  assert.equal((await fetch(`${baseUrl}/reportes/ventas?formato=pdf&desde=2026-09-01&hasta=2026-09-30`, {
    headers: headers(vendedor),
  })).status, 403);

  const reporte = await fetch(
    `${baseUrl}/reportes/ventas?formato=pdf&desde=2026-09-01&hasta=2026-09-30`,
    { headers: headers(admin) }
  );
  assert.equal(reporte.status, 200);
  assert.match(reporte.headers.get('content-disposition'), /reporte-ventas\.pdf/);

  const ventaInvalida = await fetch(`${baseUrl}/ventas`, {
    method: 'POST',
    headers: headers(admin, true),
    body: JSON.stringify({ id_cliente: 2, metodo_pago: 'efectivo', productos: [] }),
  });
  assert.equal(ventaInvalida.status, 422);
  const crearBloqueada = await fetch(`${baseUrl}/ventas`, {
    method: 'POST',
    headers: headers(admin, true),
    body: JSON.stringify({
      id_cliente: 2,
      metodo_pago: 'efectivo',
      productos: [{ id_producto: 1, cantidad: 1 }],
    }),
  });
  assert.equal(crearBloqueada.status, 501);

  const anulacionNoAutorizada = await fetch(`${baseUrl}/ventas/1/anulacion`, {
    method: 'PATCH',
    headers: headers(vendedor, true),
    body: JSON.stringify({ motivo: 'Error', confirmar: true }),
  });
  assert.equal(anulacionNoAutorizada.status, 403);

  const anulacionBloqueada = await fetch(`${baseUrl}/ventas/1/anulacion`, {
    method: 'PATCH',
    headers: headers(admin, true),
    body: JSON.stringify({ motivo: 'Error', confirmar: true }),
  });
  assert.equal(anulacionBloqueada.status, 501);
});
