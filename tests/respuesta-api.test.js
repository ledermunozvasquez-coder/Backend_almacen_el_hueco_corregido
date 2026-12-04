const test = require('node:test');
const assert = require('node:assert/strict');
const { responderExito, responderError } = require('../src/utils/respuesta-api');

function crearRespuestaFalsa() {
  return {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('responderExito conserva el sobre uniforme y los metadatos', () => {
  const res = crearRespuestaFalsa();

  responderExito(res, [{ id: 1 }], { page: 1, limit: 10, total: 1 }, 200);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, {
    ok: true,
    data: [{ id: 1 }],
    meta: { page: 1, limit: 10, total: 1 },
    error: null,
  });
});

test('responderError conserva el sobre uniforme de error', () => {
  const res = crearRespuestaFalsa();

  responderError(res, 422, {
    code: 'VALIDACION_FALLIDA',
    message: 'Campo inválido',
    details: [{ campo: 'correo' }],
  });

  assert.equal(res.statusCode, 422);
  assert.deepEqual(res.body, {
    ok: false,
    data: null,
    meta: null,
    error: {
      code: 'VALIDACION_FALLIDA',
      message: 'Campo inválido',
      details: [{ campo: 'correo' }],
    },
  });
});
