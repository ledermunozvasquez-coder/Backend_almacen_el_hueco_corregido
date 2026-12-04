const { responderExito } = require('../utils/respuesta-api');

function crearControladorProveedores(servicio) {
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
    listar: ejecutar(async (req, res) => {
      const resultado = await servicio.listar(req.query);
      responderExito(res, resultado.data, resultado.meta);
    }),

    obtener: ejecutar(async (req, res) => {
      const resultado = await servicio.obtener(req.params.id);
      responderExito(res, resultado.data, resultado.meta);
    }),

    crear: ejecutar(async (req, res) => {
      const resultado = await servicio.crear(req.body);
      responderExito(res, resultado, null, 201);
    }),

    actualizar: ejecutar(async (req, res) => {
      const resultado = await servicio.actualizar(req.params.id, req.body);
      responderExito(res, resultado);
    }),

    cambiarEstado: ejecutar(async (req, res) => {
      const resultado = await servicio.cambiarEstado(
        req.params.id,
        req.body.estado
      );
      responderExito(res, resultado);
    }),

    eliminar: ejecutar(async (req, res) => {
      const resultado = await servicio.eliminar(req.params.id);
      responderExito(res, resultado);
    }),
  };
}

module.exports = crearControladorProveedores;
