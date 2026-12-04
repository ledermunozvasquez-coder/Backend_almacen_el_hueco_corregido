const { responderExito } = require('../utils/respuesta-api');

function crearControladorClientes(servicio) {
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
      responderExito(res, await servicio.crear(req.body), null, 201);
    }),

    actualizar: ejecutar(async (req, res) => {
      responderExito(
        res,
        await servicio.actualizar(req.params.id, req.body)
      );
    }),

    eliminar: ejecutar(async (req, res) => {
      responderExito(res, await servicio.eliminar(req.params.id));
    }),

    cambiarEstado: ejecutar(async (req, res) => {
      responderExito(
        res,
        await servicio.cambiarEstado(
          req.params.id,
          req.body.estado,
          req.body.confirmar_pedidos_pendientes === true
        )
      );
    }),
  };
}

module.exports = crearControladorClientes;
