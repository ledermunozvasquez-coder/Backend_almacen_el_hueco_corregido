const test = require('node:test');
const assert = require('node:assert/strict');
const {
  generarPdfCompra,
  generarPdfPeriodo,
} = require('../src/utils/reporte-compras');

test('genera PDF de compra y del periodo como documentos PDF', async () => {
  const compraPdf = await generarPdfCompra({
    codigo: 'COMP-001',
    fecha_registro: '2026-09-10 10:00:00',
    proveedor: 'Textiles del Sur',
    nit_proveedor: '812345678',
    total: 120000,
    detalles: [{
      producto: 'Jean azul',
      cantidad: 2,
      costo_unitario: 60000,
      subtotal: 120000,
    }],
  });
  const periodoPdf = await generarPdfPeriodo({
    mes: '2026-09',
    compras: [{
      codigo: 'COMP-001',
      fecha_registro: '2026-09-10 10:00:00',
      proveedor: 'Textiles del Sur',
      total: 120000,
    }],
    total: 120000,
  });

  assert.match(compraPdf.toString('ascii', 0, 5), /^%PDF-/);
  assert.match(periodoPdf.toString('ascii', 0, 5), /^%PDF-/);
});
