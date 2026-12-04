const test = require('node:test');
const assert = require('node:assert/strict');
const { generarPdf, generarExcel } = require('../src/utils/reporte-usuarios');

const reporte = {
  data: [{
    nombre: 'Ana',
    apellido: 'Pérez',
    documento: '12345678',
    correo: 'ana@example.com',
    celular: '3001234567',
    rol: 'Vendedor',
    estado: 'activo',
  }],
  totales: { total: 1, activos: 1, inactivos: 0 },
};

test('genera PDF y Excel con los registros y totales recibidos', async () => {
  const pdf = await generarPdf(reporte);
  const excel = await generarExcel(reporte);

  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  assert.equal(excel.subarray(0, 2).toString(), 'PK');
  assert.ok(pdf.length > 100);
  assert.ok(excel.length > 100);
});
