const ErrorAplicacion = require('../utils/error-aplicacion');

function crearRequerirAdministrador(repository, nombrePermiso = 'Gestionar Roles') {
  return async function requerirAdministrador(req, res, next) {
    try {
      const autorizado = await repository.esAdministradorConPermiso(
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

module.exports = crearRequerirAdministrador;
