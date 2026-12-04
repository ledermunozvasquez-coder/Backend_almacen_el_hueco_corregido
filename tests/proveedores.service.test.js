const test = require('node:test');
const assert = require('node:assert/strict');
const { crearServicioProveedores } = require('../src/services/proveedores.service');

function proveedorFila(id = 1) {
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

test('listar conserva los campos físicos y advierte que no puede verificar estado', async () => {
  let filtros;
  const servicio = crearServicioProveedores({
    async listar(valor) {
      filtros = valor;
      return { data: [proveedorFila()], meta: { page: 1, limit: 10, total: 1 } };
    },
  });
  const resultado = await servicio.listar({ q: ' Textiles ' });

  assert.deepEqual(filtros, { page: 1, limit: 10, q: 'Textiles' });
  assert.equal(resultado.data[0].nombre_registrado, 'Textiles del Sur');
  assert.equal(resultado.data[0].estado, null);
  assert.equal(resultado.meta.estado_verificado, false);
  assert.equal(resultado.meta.filtro_estado_aplicado, false);
  await assert.rejects(servicio.listar({ estado: 'activo' }), {
    statusCode: 501,
    code: 'ESQUEMA_PROVEEDORES_PENDIENTE',
  });
});

test('detalle modela compras y devuelve 404 cuando no existe', async () => {
  const servicio = crearServicioProveedores({
    async obtenerPorId(id) {
      return id === 1
        ? { ...proveedorFila(), ultimas_compras: [{ id_compra: 3, total: '100' }] }
        : null;
    },
  });
  const resultado = await servicio.obtener(1);
  assert.equal(resultado.data.ultimas_compras[0].total, 100);
  assert.ok(resultado.meta.campos_no_disponibles.includes('Proveedores.estado'));
  await assert.rejects(servicio.obtener(99), {
    statusCode: 404,
    code: 'PROVEEDOR_NO_ENCONTRADO',
  });
});

test('crear rechaza NIT duplicado o reporta los campos físicos pendientes', async () => {
  const duplicado = crearServicioProveedores({
    async existeNit() { return true; },
  });
  await assert.rejects(duplicado.crear({ nit: '812345678' }), {
    statusCode: 409,
    code: 'NIT_DUPLICADO',
  });

  const pendiente = crearServicioProveedores({
    async existeNit() { return false; },
  });
  await assert.rejects(pendiente.crear({ nit: '812345678' }), (error) => {
    assert.equal(error.statusCode, 501);
    assert.equal(error.code, 'ESQUEMA_PROVEEDORES_PENDIENTE');
    assert.ok(error.details.pendientes.includes('Proveedores.razon_social'));
    return true;
  });
});

test('edición impide cambiar NIT si hay compras y bloquea cambios no verificables', async () => {
  const repository = {
    async obtenerPorId(id) { return id === 1 ? proveedorFila() : null; },
    async contarCompras() { return 2; },
  };
  const servicio = crearServicioProveedores(repository);

  await assert.rejects(servicio.actualizar(1, { nit: '999999999' }), {
    statusCode: 409,
    code: 'NIT_PROVEEDOR_CON_COMPRAS',
  });
  await assert.rejects(servicio.actualizar(1, { telefono: '3001234567' }), {
    statusCode: 501,
    code: 'ESQUEMA_PROVEEDORES_PENDIENTE',
  });
  await assert.rejects(servicio.actualizar(99, { telefono: '3001234567' }), {
    statusCode: 404,
    code: 'PROVEEDOR_NO_ENCONTRADO',
  });
});

test('estado queda bloqueado por ausencia de columna física', async () => {
  const servicio = crearServicioProveedores({
    async obtenerPorId(id) { return id === 1 ? proveedorFila() : null; },
  });
  await assert.rejects(servicio.cambiarEstado(1, 'inactivo'), {
    statusCode: 501,
    code: 'ESQUEMA_PROVEEDORES_PENDIENTE',
  });
  await assert.rejects(servicio.cambiarEstado(99, 'inactivo'), {
    statusCode: 404,
    code: 'PROVEEDOR_NO_ENCONTRADO',
  });
});

test('eliminación bloquea compras y permite eliminar sin compras', async () => {
  let eliminado = false;
  const servicio = crearServicioProveedores({
    async obtenerPorId(id) { return proveedorFila(id); },
    async contarCompras(id) { return id === 1 ? 2 : 0; },
    async eliminar() { eliminado = true; return true; },
  });

  await assert.rejects(servicio.eliminar(1), {
    statusCode: 409,
    code: 'PROVEEDOR_CON_COMPRAS',
  });
  assert.equal(eliminado, false);
  assert.deepEqual(await servicio.eliminar(2), {
    id_proveedor: 2,
    eliminado: true,
  });
  assert.equal(eliminado, true);
});

test('eliminación traduce restricción FK concurrente a 409', async () => {
  const servicio = crearServicioProveedores({
    async obtenerPorId() { return proveedorFila(); },
    async contarCompras() { return 0; },
    async eliminar() {
      const error = new Error('referenced row');
      error.code = 'ER_ROW_IS_REFERENCED_2';
      throw error;
    },
  });

  await assert.rejects(servicio.eliminar(1), {
    statusCode: 409,
    code: 'PROVEEDOR_CON_COMPRAS',
  });
});
