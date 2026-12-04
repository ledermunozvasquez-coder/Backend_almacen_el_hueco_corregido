const ErrorAplicacion = require('../utils/error-aplicacion');
const healthRepository = require('../repositories/health.repository');

async function verificarEstado(repository = healthRepository) {
  try {
    const conexionActiva = await repository.verificarConexion();
    if (!conexionActiva) {
      throw new Error('MySQL no confirmó la consulta de comprobación');
    }
  } catch (cause) {
    throw new ErrorAplicacion('La conexión a MySQL no está disponible', {
      statusCode: 503,
      code: 'BASE_DATOS_NO_DISPONIBLE',
      cause,
    });
  }

  return {
    estado: 'disponible',
    base_datos: 'conectada',
  };
}

module.exports = {
  verificarEstado,
};
