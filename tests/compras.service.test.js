const test = require('node:test');
const assert = require('node:assert/strict');
const { crearServicioCompras } = require('../src/services/compras.service');

function filaCompra(id = 1) {
  return {
    id_compra: id,
    codigo: `COMP-${String(id).padStart(3, '0')}`,
    id_proveedor: 2,
    proveedor: 'Textiles del Sur',
    nit_proveedor: '812345678',
    total: '120000',
    observaciones: null,
    fecha_registro: '2026-09-10 10:00:00',
    fecha_actualizacion: null,
    detalles: [],
  };
}

test('listar normaliza filtros y marca campos fuera del esquema', async () => {
  let filtros;
  const servicio = crearServicioCompras({
    async listar(valor) {
      filtros = valor;
      return { data: [filaCompra()], meta: { page: 1, limit: 10, total: 1 } };
    },
  });
  const resultado = await servicio.listar({ q: ' COMP-001 ', proveedor: ' Textiles ' });

  assert.deepEqual(filtros, {
    page: 1,
    limit: 10,
    q: 'COMP-001',
    proveedor: 'Textiles',
    desde: undefined,
    hasta: undefined,
  });
  assert.equal(resultado.data[0].estado, null);
  assert.equal(resultado.meta.fecha_usada, 'Compras.fecha_creacion (registro)');
  await assert.rejects(servicio.listar({ estado: 'anulada' }), {
    statusCode: 501,
    code: 'ESQUEMA_COMPRAS_PENDIENTE',
  });
});

test('obtener devuelve detalle físico y 404 para compra inexistente', async () => {
  const servicio = crearServicioCompras({
    async obtenerPorId(id) { return id === 1 ? filaCompra() : null; },
  });
  const resultado = await servicio.obtener(1);
  assert.equal(resultado.data.id_compra, 1);
  assert.deepEqual(resultado.data.detalles, []);
  await assert.rejects(servicio.obtener(99), {
    statusCode: 404,
    code: 'COMPRA_NO_ENCONTRADA',
  });
});

test('crear y anular quedan bloqueados por columnas físicas pendientes', async () => {
  const servicio = crearServicioCompras({
    async obtenerPorId(id) { return id === 1 ? filaCompra() : null; },
  });
  await assert.rejects(servicio.crear({}), {
    statusCode: 501,
    code: 'ESQUEMA_COMPRAS_PENDIENTE',
  });
  await assert.rejects(servicio.anular(1, { motivo: 'Error' }), {
    statusCode: 501,
    code: 'ESQUEMA_COMPRAS_PENDIENTE',
  });
  await assert.rejects(servicio.anular(99, { motivo: 'Error' }), {
    statusCode: 404,
    code: 'COMPRA_NO_ENCONTRADA',
  });
});

test('PDF individual incluye compra física y devuelve 404 si no existe', async () => {
  let compraPdf;
  const servicio = crearServicioCompras({
    async obtenerPorId(id) { return id === 1 ? filaCompra() : null; },
  }, {
    async generarPdfCompra(compra) {
      compraPdf = compra;
      return Buffer.from('%PDF-test');
    },
  });

  const pdf = await servicio.generarPdf(1);
  assert.equal(pdf.nombre, 'compra-1.pdf');
  assert.equal(pdf.contenido.toString(), '%PDF-test');
  assert.equal(compraPdf.estado, null);
  await assert.rejects(servicio.generarPdf(99), {
    statusCode: 404,
    code: 'COMPRA_NO_ENCONTRADA',
  });
});

test('PDF superior a 10 MiB se rechaza sin devolverlo como respuesta válida', async () => {
  const servicio = crearServicioCompras({
    async obtenerPorId() { return filaCompra(); },
    async listarDelPeriodo() { return [filaCompra()]; },
  }, {
    async generarPdfCompra() { return Buffer.alloc(10 * 1024 * 1024 + 1); },
    async generarPdfPeriodo() { return Buffer.alloc(10 * 1024 * 1024 + 1); },
  });

  await assert.rejects(servicio.generarPdf(1), {
    statusCode: 413,
    code: 'PDF_SUPERA_LIMITE',
  });
  await assert.rejects(servicio.generarReporteMensual('2026-09'), {
    statusCode: 413,
    code: 'PDF_SUPERA_LIMITE',
  });
});

test('reporte mensual calcula límites, total y no consulta periodo inválido', async () => {
  let periodo;
  let datosPdf;
  const servicio = crearServicioCompras({
    async listarDelPeriodo(valor) {
      periodo = valor;
      return [filaCompra(1), { ...filaCompra(2), total: '300' }];
    },
  }, {
    async generarPdfPeriodo(datos) {
      datosPdf = datos;
      return Buffer.from('%PDF-periodo');
    },
  });

  const reporte = await servicio.generarReporteMensual('2026-09');
  assert.deepEqual(periodo, {
    desde: '2026-09-01 00:00:00',
    hasta: '2026-10-01 00:00:00',
  });
  assert.equal(datosPdf.total, 120300);
  assert.equal(reporte.nombre, 'compras-2026-09.pdf');
  assert.equal(reporte.contenido.toString(), '%PDF-periodo');
  await assert.rejects(servicio.generarReporteMensual('2026-13'), {
    statusCode: 422,
    code: 'MES_INVALIDO',
  });
});
