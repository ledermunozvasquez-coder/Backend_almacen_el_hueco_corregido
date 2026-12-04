const test = require('node:test');
const assert = require('node:assert/strict');
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-for-unit-tests-32chars';

const express = require('express');
const jwt = require('jsonwebtoken');
const crearRutas = require('../src/routes/indicadores.routes').crearRutasIndicadores;
const manejarErrores = require('../src/middlewares/manejar-errores.middleware');

test('indicadores exigen Admin, validan filtros y exponen límites del esquema', async (t) => {
  const repository = {
    async consultarPeriodo() { return { total_ventas: 100, semanas: [] }; },
    async listarVentasProducto() {
      return [{ id_producto: 1, producto: 'Jean', unidades_vendidas: '2', valor_vendido: '100' }];
    },
    async listarVentasPorCategoria() {
      return [{ id_categoria: 1, categoria: 'Ropa', unidades_vendidas: '2', valor_vendido: '100' }];
    },
    async consultarTotalesMes() {
      return { total_compras: 0, total_ventas: 100 };
    },
    async listarExistenciasPorCategoria() {
      return [{ id_categoria: 1, categoria: 'Ropa', unidades_en_existencia: '5' }];
    },
  };
  const rolesRepository = {
    async esAdministradorConPermiso(id, permiso) {
      return id === 1 && permiso === 'Gestionar Ventas';
    },
  };
  const app = express();
  app.use('/api/v1', crearRutas({
    repository,
    rolesRepository,
    jwtSecret: process.env.JWT_SECRET,
    generadores: { async generarPdfPareto() { return Buffer.from('%PDF-test'); } },
  }));
  app.use(manejarErrores);

  const server = app.listen(0);
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    server.closeAllConnections();
  }));
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/indicadores`;
  const admin = jwt.sign({ sub: '1' }, process.env.JWT_SECRET);
  const vendedor = jwt.sign({ sub: '2' }, process.env.JWT_SECRET);
  const headers = (token) => ({ Authorization: `Bearer ${token}` });

  assert.equal((await fetch(`${baseUrl}/ventas-categoria?desde=2026-10-01&hasta=2026-10-31`)).status, 401);
  assert.equal((await fetch(`${baseUrl}/ventas-categoria?desde=2026-10-01&hasta=2026-10-31`, {
    headers: headers(vendedor),
  })).status, 403);
  assert.equal((await fetch(`${baseUrl}/ventas-comparativo?periodos=2026-10`, {
    headers: headers(admin),
  })).status, 422);

  const comparativo = await fetch(`${baseUrl}/ventas-comparativo?periodos=2026-10,2026-11`, {
    headers: headers(admin),
  });
  assert.equal(comparativo.status, 200);
  assert.equal((await comparativo.json()).data.length, 2);

  const vendedorNoDisponible = await fetch(
    `${baseUrl}/pareto-productos?desde=2026-10-01&hasta=2026-10-31&vendedor=2`,
    { headers: headers(admin) }
  );
  assert.equal(vendedorNoDisponible.status, 501);

  const categoria = await fetch(
    `${baseUrl}/ventas-categoria?desde=2026-10-01&hasta=2026-10-31`,
    { headers: headers(admin) }
  );
  assert.equal(categoria.status, 200);
});
