const jwt = require('jsonwebtoken');
const entorno = require('../config/entorno');
const ErrorAplicacion = require('../utils/error-aplicacion');
const sesiones = require('../utils/sesiones');

function crearAutenticar(secreto = entorno.jwtSecret, opciones = {}) {
  if (!secreto) {
    throw new Error('JWT_SECRET es obligatorio para habilitar las rutas protegidas');
  }
  const almacen = opciones.sesiones || sesiones;

  return function autenticar(req, res, next) {
    const autorizacion = req.get('authorization') || '';
    const coincidencia = autorizacion.match(/^Bearer\s+(\S+)$/i);
    if (!coincidencia) {
      return next(new ErrorAplicacion('Se requiere un token JWT válido', {
        statusCode: 401,
        code: 'TOKEN_REQUERIDO',
      }));
    }

    let contenido;
    try {
      contenido = jwt.verify(coincidencia[1], secreto, {
        algorithms: ['HS256'],
        ignoreExpiration: opciones.permitirTokenVencido === true,
      });
    } catch (error) {
      if (
        error instanceof jwt.JsonWebTokenError
        || error instanceof jwt.TokenExpiredError
        || error instanceof jwt.NotBeforeError
      ) {
        return next(new ErrorAplicacion('El token JWT no es válido o ha expirado', {
          statusCode: 401,
          code: 'TOKEN_INVALIDO',
        }));
      }
      return next(error);
    }

    const idUsuario = contenido && typeof contenido === 'object'
      ? Number(contenido.sub)
      : NaN;
    if (!Number.isSafeInteger(idUsuario) || idUsuario < 1) {
      return next(new ErrorAplicacion('El token JWT no identifica a un usuario válido', {
        statusCode: 401,
        code: 'TOKEN_INVALIDO',
      }));
    }

    const jti = contenido.jti;
    if (jti !== undefined && typeof jti !== 'string') {
      return next(new ErrorAplicacion('El token JWT no es válido', {
        statusCode: 401,
        code: 'TOKEN_INVALIDO',
      }));
    }
    if (!opciones.ignorarRevocacion && almacen.tokenEstaRevocado(jti)) {
      return next(new ErrorAplicacion('La sesión ya fue cerrada', {
        statusCode: 401,
        code: 'TOKEN_REVOCADO',
      }));
    }

    req.usuario = { id: idUsuario };
    req.token = {
      jti: jti || null,
      exp: typeof contenido.exp === 'number' && Number.isFinite(contenido.exp)
        ? contenido.exp
        : null,
    };
    return next();
  };
}

module.exports = crearAutenticar;
module.exports.permitirTokenVencido = (secreto, opciones = {}) => (
  crearAutenticar(secreto, {
    ...opciones,
    permitirTokenVencido: true,
    ignorarRevocacion: true,
  })
);
