const test = require('node:test');
const assert = require('node:assert/strict');
const { body } = require('express-validator');
const validarCampos = require('../src/middlewares/validar-campos.middleware');

function crearRespuestaFalsa() {
  return {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(bodyJson) {
      this.body = bodyJson;
      return this;
    },
  };
}

test('validarCampos responde 422 sin incluir el valor enviado', async () => {
  const req = {
    body: { correo: 'no-es-correo' },
    params: {},
    query: {},
    headers: {},
  };
  const res = crearRespuestaFalsa();
  await body('correo').isEmail().withMessage('Correo inválido').run(req);

  validarCampos(req, res, () => {
    assert.fail('No debe continuar una solicitud con errores de validación');
  });

  assert.equal(res.statusCode, 422);
  assert.deepEqual(res.body.error.details, [{
    campo: 'correo',
    ubicacion: 'body',
    mensaje: 'Correo inválido',
  }]);
  assert.equal(JSON.stringify(res.body).includes('no-es-correo'), false);
});
