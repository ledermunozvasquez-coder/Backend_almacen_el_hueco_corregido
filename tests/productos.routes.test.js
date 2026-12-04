const test = require('node:test');
const assert = require('node:assert/strict');
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-for-unit-tests-32chars';

const express = require('express');
const jwt = require('jsonwebtoken');
const crearRutasProductos = require('../src/routes/productos.routes').crearRutasProductos;
const manejarErrores = require('../src/middlewares/manejar-errores.middleware');

test('rutas de productos exponen catálogo, protegen gestión y notifican límites del esquema', async (t) => {
  const productosRepository = {
    async listar({ page, limit }) {
      return {
        data: [{
          id_producto: 2,
          nombre: 'Jean azul',
          id_categoria: 1,
          categoria: 'Jeans',
          precio_venta: '50000.00',
          estado: 1,
          existencia_fisica: 10,
          stock_minimo: 2,
        }],
        meta: { page, limit, total: 1 },
      };
    },
    async listarCatalogo() {
      return [{
        id_producto: 2,
        nombre: 'Jean azul',
        id_categoria: 1,
        categoria: 'Jeans',
        precio_venta: '50000.00',
        estado: 1,
        existencia_fisica: 10,
        stock_minimo: 2,
      }];
    },
    async listarSinVentas() {
      return [];
    },
    async obtenerPorId(id) {
      return id === 2 ? {
        id_producto: 2,
        nombre: 'Jean azul',
        id_categoria: 1,
        categoria: 'Jeans',
        precio_venta: '50000.00',
        estado: 1,
        existencia_fisica: 10,
        stock_minimo: 2,
      } : null;
    },
  };
  const rolesRepository = {
    async tienePermiso(idUsuario, permiso) {
      return idUsuario === 1 && permiso === 'Gestionar Productos';
    },
    async esAdministradorConPermiso(idUsuario, permiso) {
      return idUsuario === 1 && permiso === 'Gestionar Inventario';
    },
  };
  const inventarioService = {
    async ajustarExistencias(datos) {
      return { id_producto: datos.idProducto, cantidad_actual: datos.cantidadFisica };
    },
    async listarMovimientos() {
      return { data: [], meta: { page: 1, limit: 10, total: 0 } };
    },
  };
  const app = express();
  app.use(express.json());
  app.use('/api/v1', crearRutasProductos({
    productosRepository,
    rolesRepository,
    inventarioService,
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
  const authorization = (token) => ({ Authorization: `Bearer ${token}` });

  const catalogo = await fetch(`${baseUrl}/catalogo?q=jean`);
  assert.equal(catalogo.status, 200);
  assert.equal((await catalogo.json()).data[0].nombre, 'Jean azul');

  const filtroNoSoportado = await fetch(`${baseUrl}/catalogo?talla=30`);
  assert.equal(filtroNoSoportado.status, 501);

  assert.equal((await fetch(`${baseUrl}/productos`)).status, 401);
  assert.equal((await fetch(`${baseUrl}/productos`, {
    headers: authorization(vendedor),
  })).status, 403);

  const lista = await fetch(`${baseUrl}/productos?page=1`, {
    headers: authorization(admin),
  });
  assert.equal(lista.status, 200);
  assert.equal((await lista.json()).meta.costo_oculto, true);

  const invalida = await fetch(`${baseUrl}/productos?page=0`, {
    headers: authorization(admin),
  });
  assert.equal(invalida.status, 422);

  const altaBloqueada = await fetch(`${baseUrl}/productos`, {
    method: 'POST',
    headers: {
      ...authorization(admin),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      codigo: 'JSD-2045-30-AZ',
      nombre: 'Jean slim dama',
      id_categoria: 1,
      talla: '30',
      color: 'azul',
      costo: 40000,
      existencia_inicial: 12,
      stock_minimo: 2,
    }),
  });
  assert.equal(altaBloqueada.status, 501);
  assert.equal((await altaBloqueada.json()).error.code, 'ESQUEMA_PRODUCTOS_PENDIENTE');

  const costoInvalido = await fetch(`${baseUrl}/productos`, {
    method: 'POST',
    headers: {
      ...authorization(admin),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      codigo: 'JSD-2045-30-AZ',
      nombre: 'Jean slim dama',
      id_categoria: 1,
      talla: '30',
      color: 'azul',
      costo: -1,
      existencia_inicial: 12,
      stock_minimo: 2,
    }),
  });
  assert.equal(costoInvalido.status, 422);

  const edicionExistencia = await fetch(`${baseUrl}/productos/2`, {
    method: 'PUT',
    headers: {
      ...authorization(admin),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ existencia_inicial: 9 }),
  });
  assert.equal(edicionExistencia.status, 422);

  const rangoInvertido = await fetch(
    `${baseUrl}/productos/2/comportamiento?desde=2026-02-01&hasta=2026-01-01`,
    { headers: authorization(admin) }
  );
  assert.equal(rangoInvertido.status, 422);

  const ajusteVendedor = await fetch(`${baseUrl}/productos/2/ajustes`, {
    method: 'POST',
    headers: {
      ...authorization(vendedor),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ cantidad_fisica: 12, motivo: 'Conteo físico' }),
  });
  assert.equal(ajusteVendedor.status, 403);

  const ajusteAdmin = await fetch(`${baseUrl}/productos/2/ajustes`, {
    method: 'POST',
    headers: {
      ...authorization(admin),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ cantidad_fisica: 12, motivo: 'Conteo físico' }),
  });
  assert.equal(ajusteAdmin.status, 201);
  assert.equal((await ajusteAdmin.json()).data.cantidad_actual, 12);

  const sinVentas = await fetch(`${baseUrl}/productos/sin-ventas?meses=6`, {
    headers: authorization(admin),
  });
  assert.equal(sinVentas.status, 200);
});
