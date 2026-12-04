const test = require('node:test');
const assert = require('node:assert/strict');
const ErrorAplicacion = require('../src/utils/error-aplicacion');
const { crearServicioProductos } = require('../src/services/productos.service');

function filaProducto(id = 1) {
  return {
    id_producto: id,
    nombre: 'Jean azul',
    id_categoria: 2,
    categoria: 'Jeans',
    precio_venta: '50000.00',
    estado: 1,
    existencia_fisica: 10,
    stock_minimo: 2,
  };
}

test('listar normaliza filtros y no expone costo ni campos pendientes', async () => {
  let filtros;
  const servicio = crearServicioProductos({
    async listar(valor) {
      filtros = valor;
      return { data: [filaProducto()], meta: { page: 1, limit: 10, total: 1 } };
    },
  }, {});

  const resultado = await servicio.listar({ q: ' Jean ', estado: 'activo' });

  assert.deepEqual(filtros, {
    page: 1,
    limit: 10,
    categoria: undefined,
    estado: 1,
    q: 'Jean',
  });
  assert.equal(resultado.data[0].precio_venta, 50000);
  assert.equal(Object.hasOwn(resultado.data[0], 'precio_compra'), false);
  assert.equal(resultado.meta.costo_oculto, true);
  assert.ok(resultado.meta.campos_no_disponibles.includes('stock_reservado'));
});

test('obtener devuelve 404 cuando el producto no existe', async () => {
  const servicio = crearServicioProductos({
    async obtenerPorId() { return null; },
  }, {});

  await assert.rejects(servicio.obtener('99'), {
    statusCode: 404,
    code: 'PRODUCTO_NO_ENCONTRADO',
  });
});

test('catalogo permite búsqueda física pero bloquea talla y color ausentes', async () => {
  let filtros;
  const servicio = crearServicioProductos({
    async listarCatalogo(valor) {
      filtros = valor;
      return [filaProducto()];
    },
  }, {});

  const resultado = await servicio.catalogo({ categoria: '2', q: ' jean ' });
  assert.deepEqual(filtros, { categoria: 2, q: 'jean' });
  assert.equal(resultado.data[0].agotado_fisicamente, false);
  assert.equal(resultado.meta.precio_utilizado, 'Producto.precio_venta');

  await assert.rejects(
    servicio.catalogo({ talla: '30' }),
    { statusCode: 501, code: 'ESQUEMA_PRODUCTOS_PENDIENTE' }
  );
});

test('ajustes se delegan al servicio central de inventario', async () => {
  let ajuste;
  const servicio = crearServicioProductos({}, {
    async ajustarExistencias(datos) {
      ajuste = datos;
      return { id_movimiento: 3 };
    },
  });

  const resultado = await servicio.ajustarExistencias(
    '4',
    { cantidad_fisica: '12', motivo: 'Conteo físico' },
    { id: 8 }
  );
  assert.deepEqual(ajuste, {
    idProducto: 4,
    cantidadFisica: 12,
    motivo: 'Conteo físico',
    idUsuario: 8,
  });
  assert.deepEqual(resultado, { id_movimiento: 3 });
});

test('comportamiento combina ventas semanales y movimientos; falla si no existe el producto', async () => {
  const servicio = crearServicioProductos({
    async obtenerPorId() { return filaProducto(); },
    async listarVentasSemanales() {
      return [{ semana: '202625', unidades_vendidas: '2', total_vendido: '90.00' }];
    },
  }, {
    async listarMovimientos(filtros) {
      assert.deepEqual(filtros, {
        idProducto: 1,
        page: 1,
        limit: 10,
        desde: '2026-01-01',
        hasta: '2026-01-31',
      });
      return { data: [{ id_movimiento: 2 }], meta: { page: 1, limit: 10, total: 1 } };
    },
  });

  const resultado = await servicio.comportamiento(1, {
    desde: '2026-01-01',
    hasta: '2026-01-31',
  });
  assert.deepEqual(resultado.data.ventas_semanales, [{
    semana: 202625,
    unidades_vendidas: 2,
    total_vendido: 90,
  }]);
  assert.equal(resultado.data.movimientos[0].id_movimiento, 2);

  const ausente = crearServicioProductos({
    async obtenerPorId() { return null; },
  }, {});
  await assert.rejects(ausente.comportamiento(9, {}), {
    statusCode: 404,
    code: 'PRODUCTO_NO_ENCONTRADO',
  });
});

test('operaciones que requieren cambios SQL quedan bloqueadas con detalle', async () => {
  const servicio = crearServicioProductos({}, {});

  for (const operacion of [
    () => servicio.crear({}),
    () => servicio.agregarImagenes(1, [], { id: 1 }),
    () => servicio.actualizar(1, {}),
    () => servicio.cambiarEstado(1, {}),
    () => servicio.eliminar(1),
  ]) {
    await assert.rejects(operacion, (error) => {
      assert.ok(error instanceof ErrorAplicacion);
      assert.equal(error.statusCode, 501);
      assert.equal(error.code, 'ESQUEMA_PRODUCTOS_PENDIENTE');
      assert.ok(error.details.pendientes.length > 0);
      return true;
    });
  }
});
