const ErrorAplicacion = require('../utils/error-aplicacion');

function crearRequerirRol(repository, nombresRoles) {
  return async function requerirRol(req, res, next) {
    try {
      const autorizado = await repository.tieneRol(
        req.usuario.id,
        nombresRoles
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

module.exports = crearRequerirRol;
