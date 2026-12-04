const { validationResult } = require('express-validator');
const { responderError } = require('../utils/respuesta-api');

function validarCampos(req, res, next) {
  const resultado = validationResult(req);
  if (resultado.isEmpty()) {
    return next();
  }

  const details = resultado.array().map((error) => ({
    campo: error.path || error.param,
    ubicacion: error.location,
    mensaje: error.msg,
  }));

  return responderError(res, 422, {
    code: 'VALIDACION_FALLIDA',
    message: 'Uno o más campos no son válidos',
    details,
  });
}

module.exports = validarCampos;
