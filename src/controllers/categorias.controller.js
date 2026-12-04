const { responderExito } = require('../utils/respuesta-api');

function crearControladorCategorias(servicio) {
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
      responderExito(
        res,
        await servicio.crear(req.body),
        { campos_no_disponibles: ['id_categoria_padre'] },
        201
      );
    }),

    actualizar: ejecutar(async (req, res) => {
      responderExito(res, await servicio.actualizar(req.params.id, req.body));
    }),

    cambiarEstado: ejecutar(async (req, res) => {
      responderExito(
        res,
        await servicio.cambiarEstado(req.params.id, req.body.estado),
        { campos_no_disponibles: ['id_categoria_padre'] }
      );
    }),

    eliminar: ejecutar(async (req, res) => {
      await servicio.eliminar(req.params.id);
      res.status(204).end();
    }),

    obtenerHistorial: ejecutar(async (req, res) => {
      const resultado = await servicio.obtenerHistorial(req.params.id);
      responderExito(res, resultado.data, resultado.meta);
    }),

    restaurarHistorial: ejecutar(async (req, res) => {
      responderExito(
        res,
        await servicio.restaurarHistorial(
          req.params.id,
          req.params.idHistorial,
          req.usuario
        )
      );
    }),
  };
}

module.exports = crearControladorCategorias;
