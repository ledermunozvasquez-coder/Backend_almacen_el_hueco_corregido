const test = require('node:test');
const assert = require('node:assert/strict');
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-for-unit-tests-32chars';

const express = require('express');
const jwt = require('jsonwebtoken');
const crearRutasCompras = require('../src/routes/compras.routes').crearRutasCompras;
const manejarErrores = require('../src/middlewares/manejar-errores.middleware');

function filaCompra(id = 1) {
  return {
    id_compra: id,
    codigo: `COMP-${String(id).padStart(3, '0')}`,
    id_proveedor: 2,
    proveedor: 'Textiles del Sur',
    nit_proveedor: '812345678',
    total: '120000',
    observaciones: 'Reposición',
    fecha_registro: '2026-09-10 10:00:00',
    fecha_actualizacion: null,
    detalles: [{
      id_detalle: 4,
      id_producto: 3,
      producto: 'Jean azul',
      cantidad: 2,
      costo_unitario: '60000',
      subtotal: '120000',
      fecha_compra: '2026-09-10 10:00:00',
    }],
  };
}

function compraValida(fecha = '2026-09-10') {
  return {
    id_proveedor: 2,
    metodo_pago: 'transferencia',
    fecha_compra: fecha,
    productos: [{
      id_producto: 3,
      cantidad: 2,
      costo_unitario: 60000,
    }],
  };
}

test('rutas de compras validan entradas, aplican roles y generan reportes PDF', async (t) => {
  const repository = {
    async listar({ page, limit }) {
      return { data: [filaCompra()], meta: { page, limit, total: 1 } };
    },
    async obtenerPorId(id) {
      return id === 1 ? filaCompra() : null;
    },
    async listarDelPeriodo() {
      return [filaCompra()];
    },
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
  app.use('/api/v1', crearRutasCompras({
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

  assert.equal((await fetch(`${baseUrl}/compras`)).status, 401);

  const lista = await fetch(`${baseUrl}/compras?page=1`, {
    headers: headers(vendedor),
  });
  assert.equal(lista.status, 200);
  const listaJson = await lista.json();
  assert.equal(listaJson.data[0].estado, null);
  assert.equal(listaJson.meta.fecha_usada, 'Compras.fecha_creacion (registro)');

  const estadoNoDisponible = await fetch(`${baseUrl}/compras?estado=anulada`, {
    headers: headers(admin),
  });
  assert.equal(estadoNoDisponible.status, 501);

  const detalle = await fetch(`${baseUrl}/compras/1`, {
    headers: headers(vendedor),
  });
  assert.equal(detalle.status, 200);
  assert.equal((await detalle.json()).data.detalles[0].producto, 'Jean azul');
  assert.equal((await fetch(`${baseUrl}/compras/99`, {
    headers: headers(vendedor),
  })).status, 404);

  const compraFutura = await fetch(`${baseUrl}/compras`, {
    method: 'POST',
    headers: headers(admin, true),
    body: JSON.stringify(compraValida('2999-01-01')),
  });
  assert.equal(compraFutura.status, 422);

  const compraSinDetalles = await fetch(`${baseUrl}/compras`, {
    method: 'POST',
    headers: headers(admin, true),
    body: JSON.stringify({ ...compraValida(), productos: [] }),
  });
  assert.equal(compraSinDetalles.status, 422);

  const costoCero = await fetch(`${baseUrl}/compras`, {
    method: 'POST',
    headers: headers(admin, true),
    body: JSON.stringify({
      ...compraValida(),
      productos: [{ id_producto: 3, cantidad: 1, costo_unitario: 0 }],
    }),
  });
  assert.equal(costoCero.status, 422);

  const vendedorCrea = await fetch(`${baseUrl}/compras`, {
    method: 'POST',
    headers: headers(vendedor, true),
    body: JSON.stringify(compraValida()),
  });
  assert.equal(vendedorCrea.status, 403);

  const altaBloqueada = await fetch(`${baseUrl}/compras`, {
    method: 'POST',
    headers: headers(admin, true),
    body: JSON.stringify(compraValida()),
  });
  assert.equal(altaBloqueada.status, 501);

  const anulacion = await fetch(`${baseUrl}/compras/1/anulacion`, {
    method: 'PATCH',
    headers: headers(admin, true),
    body: JSON.stringify({ motivo: 'Compra registrada por error' }),
  });
  assert.equal(anulacion.status, 501);

  const pdfCompra = await fetch(`${baseUrl}/compras/1/pdf`, {
    headers: headers(admin),
  });
  assert.equal(pdfCompra.status, 200);
  assert.match(pdfCompra.headers.get('content-type'), /application\/pdf/);
  assert.match(Buffer.from(await pdfCompra.arrayBuffer()).toString('ascii', 0, 5), /^%PDF-/);

  const reporte = await fetch(
    `${baseUrl}/reportes/compras?mes=2026-09&formato=pdf`,
    { headers: headers(vendedor) }
  );
  assert.equal(reporte.status, 200);
  assert.match(reporte.headers.get('content-type'), /application\/pdf/);

  const mesInvalido = await fetch(
    `${baseUrl}/reportes/compras?mes=2026-13&formato=pdf`,
    { headers: headers(vendedor) }
  );
  assert.equal(mesInvalido.status, 422);
});
