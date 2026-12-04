const { verificarEstado } = require('../services/health.service');
const { responderExito } = require('../utils/respuesta-api');

async function consultarSalud(req, res, next) {
  try {
    const estado = await verificarEstado();
    return responderExito(res, estado);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  consultarSalud,
};
