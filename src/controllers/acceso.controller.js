const { responderExito } = require('../utils/respuesta-api');

function crearControladorAcceso(servicio) {
  function ejecutar(accion) {
    return async (req, res, next) => {
      try {
        await accion(req, res);
      } catch (error) {
        next(error);
      }
    };
  }

  return {
    iniciarSesion: ejecutar(async (req, res) => {
      responderExito(res, await servicio.iniciarSesion(req.body));
    }),

    cerrarSesion: ejecutar(async (req, res) => {
      responderExito(res, servicio.cerrarSesion(req.token));
    }),

    recuperarContrasena: ejecutar(async (req, res) => {
      responderExito(res, await servicio.recuperarContrasena(req.body));
    }),

    restablecerContrasena: ejecutar(async (req, res) => {
      responderExito(res, await servicio.restablecerContrasena(req.body));
    }),

    registrarCliente: ejecutar(async (req, res) => {
      responderExito(res, await servicio.registrarCliente(req.body), null, 201);
    }),
  };
}

module.exports = crearControladorAcceso;
