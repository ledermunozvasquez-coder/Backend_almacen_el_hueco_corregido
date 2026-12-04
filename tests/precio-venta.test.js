const test = require('node:test');
const assert = require('node:assert/strict');
const { calcularPrecioVenta } = require('../src/utils/precio-venta');

test('aplica 20% mayorista y 25% detal sobre el costo y redondea a centavos', () => {
  assert.equal(calcularPrecioVenta('100.00', 20), 120);
  assert.equal(calcularPrecioVenta('100.00', 25), 125);
  assert.equal(calcularPrecioVenta('0.05', 20), 0.06);
});

test('rechaza márgenes ajenos a las reglas acordadas y costos inválidos', () => {
  assert.throws(() => calcularPrecioVenta('100.00', 19), {
    statusCode: 409,
    code: 'MARGEN_VENTA_INVALIDO',
  });
  assert.throws(() => calcularPrecioVenta('-1.00', 20), {
    statusCode: 409,
    code: 'MARGEN_VENTA_INVALIDO',
  });
});
