const ErrorAplicacion = require('../utils/error-aplicacion');

function crearRequerirPermiso(repository, nombrePermiso) {
  return async function requerirPermiso(req, res, next) {
    try {
      const autorizado = await repository.tienePermiso(
        req.usuario.id,
        nombrePermiso
      );
      if (!autorizado) {
        return next(new ErrorAplicacion('Acceso denegado', {
          statusCode: 403,
          code: 'ACCESO_DENEGADO',
        }));
      }
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = crearRequerirPermiso;
