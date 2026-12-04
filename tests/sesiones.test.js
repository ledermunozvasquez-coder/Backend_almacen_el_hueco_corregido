const test = require('node:test');
const assert = require('node:assert/strict');
const {
  crearAlmacenSesiones,
  MAX_INTENTOS,
  VENTANA_INTENTOS_MS,
  BLOQUEO_MS,
} = require('../src/utils/sesiones');

test('bloquea después de cinco fallos y reinicia al terminar el bloqueo', () => {
  let ahora = 1_000_000;
  const sesiones = crearAlmacenSesiones(() => ahora);

  for (let intento = 0; intento < MAX_INTENTOS - 1; intento += 1) {
    sesiones.registrarFallo('ANA@example.com');
    assert.equal(sesiones.estaBloqueado('ana@example.com'), false);
  }
  const estado = sesiones.registrarFallo('Ana@example.com');
  assert.equal(estado.bloqueadoHasta, ahora + BLOQUEO_MS);
  assert.equal(sesiones.estaBloqueado('ana@example.com'), true);

  ahora += BLOQUEO_MS;
  assert.equal(sesiones.estaBloqueado('ana@example.com'), false);
  assert.equal(sesiones.registrarFallo('ana@example.com').cantidad, 1);
});

test('reinicia los intentos fallidos al superar la ventana de quince minutos', () => {
  let ahora = 2_000_000;
  const sesiones = crearAlmacenSesiones(() => ahora);
  sesiones.registrarFallo('ana@example.com');
  ahora += VENTANA_INTENTOS_MS;

  assert.equal(sesiones.estaBloqueado('ana@example.com'), false);
  assert.equal(sesiones.registrarFallo('ana@example.com').cantidad, 1);
});

test('revoca tokens hasta su expiración', () => {
  let ahora = 3_000_000;
  const sesiones = crearAlmacenSesiones(() => ahora);
  const exp = Math.floor((ahora + 60_000) / 1000);

  assert.equal(sesiones.revocarToken('token-id', exp), true);
  assert.equal(sesiones.tokenEstaRevocado('token-id'), true);
  ahora = exp * 1000;
  assert.equal(sesiones.tokenEstaRevocado('token-id'), false);
});
