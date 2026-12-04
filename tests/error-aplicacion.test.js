const test = require('node:test');
const assert = require('node:assert/strict');
const ErrorAplicacion = require('../src/utils/error-aplicacion');
const manejarErrores = require('../src/middlewares/manejar-errores.middleware');

test('ErrorAplicacion conserva estado, código, detalles y causa', () => {
  const cause = new Error('fallo subyacente');
  const error = new ErrorAplicacion('No disponible', {
    statusCode: 503,
    code: 'BASE_DATOS_NO_DISPONIBLE',
    details: { servicio: 'mysql' },
    cause,
  });

  assert.equal(error.message, 'No disponible');
  assert.equal(error.statusCode, 503);
  assert.equal(error.code, 'BASE_DATOS_NO_DISPONIBLE');
  assert.deepEqual(error.details, { servicio: 'mysql' });
  assert.equal(error.cause, cause);
});

test('manejarErrores expone los detalles de operaciones no implementadas (501)', () => {
  const error = new ErrorAplicacion('Migración pendiente', {
    statusCode: 501,
    code: 'ESQUEMA_PENDIENTE',
    details: { tabla: 'HistorialCambios' },
  });
  const respuesta = {
    headersSent: false,
    status(status) {
      this.statusCode = status;
      return this;
    },
    json(cuerpo) {
      this.cuerpo = cuerpo;
      return this;
    },
  };

  manejarErrores(error, {}, respuesta, assert.fail);

  assert.equal(respuesta.statusCode, 501);
  assert.equal(respuesta.cuerpo.error.message, 'Migración pendiente');
  assert.deepEqual(respuesta.cuerpo.error.details, { tabla: 'HistorialCambios' });
});
