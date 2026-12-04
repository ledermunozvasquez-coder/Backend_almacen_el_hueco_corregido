const test = require('node:test');
const assert = require('node:assert/strict');
const { verificarEstado } = require('../src/services/health.service');

test('verificarEstado informa disponibilidad cuando MySQL responde', async () => {
  const repository = {
    async verificarConexion() {
      return true;
    },
  };

  assert.deepEqual(await verificarEstado(repository), {
    estado: 'disponible',
    base_datos: 'conectada',
  });
});

test('verificarEstado convierte una falla de MySQL en error 503', async () => {
  const cause = new Error('conexión rechazada');
  const repository = {
    async verificarConexion() {
      throw cause;
    },
  };

  await assert.rejects(
    verificarEstado(repository),
    (error) => error.statusCode === 503
      && error.code === 'BASE_DATOS_NO_DISPONIBLE'
      && error.cause === cause
  );
});
