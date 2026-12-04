const test = require('node:test');
const assert = require('node:assert/strict');
const ExcelJS = require('exceljs');
const {
  generarPdfVentas,
  generarExcelVentas,
} = require('../src/utils/reporte-ventas');

test('genera PDF interno y XLSX con campos físicos seleccionados', async () => {
  const ventas = [{
    codigo: 'VT-001',
    cliente: 'Cliente Mostrador',
    total: 250,
    estado: 'ACTIVA',
    fecha: '2026-09-08',
    metodo_pago: 'Efectivo',
  }];
  const pdf = await generarPdfVentas({ ventas, total: 250 });
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');

  const excel = await generarExcelVentas({
    ventas,
    campos: ['codigo', 'total', 'estado'],
  });
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.load(excel);
  const hoja = libro.getWorksheet('Ventas');
  assert.equal(hoja.getCell('A2').value, 'VT-001');
  assert.equal(hoja.getCell('B2').value, 250);
  assert.equal(hoja.getCell('C2').value, 'ACTIVA');
});
