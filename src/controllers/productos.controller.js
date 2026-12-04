const { responderExito } = require('../utils/respuesta-api');

function crearControladorProductos(servicio) {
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

    subirImagenes: ejecutar(async (req, res) => {
      responderExito(
        res,
        await servicio.agregarImagenes(req.params.id, req.files, req.usuario),
        null,
        201
      );
    }),

    actualizar: ejecutar(async (req, res) => {
      responderExito(
        res,
        await servicio.actualizar(req.params.id, req.body, req.usuario)
      );
    }),

    cambiarEstado: ejecutar(async (req, res) => {
      responderExito(
        res,
        await servicio.cambiarEstado(req.params.id, req.body, req.usuario)
      );
    }),

    sugerirSinVentas: ejecutar(async (req, res) => {
      const resultado = await servicio.sugerirSinVentas(req.query.meses);
      responderExito(res, resultado.data, resultado.meta);
    }),

    comportamiento: ejecutar(async (req, res) => {
      const resultado = await servicio.comportamiento(
        req.params.id,
        req.query
      );
      responderExito(res, resultado.data, resultado.meta);
    }),

    eliminar: ejecutar(async (req, res) => {
      const resultado = await servicio.eliminar(req.params.id, req.usuario);
      responderExito(res, resultado);
    }),

    listarExistenciasBajas: ejecutar(async (req, res) => {
      const resultado = await servicio.listarExistenciasBajas();
      responderExito(res, resultado.data, resultado.meta);
    }),

    ajustarExistencias: ejecutar(async (req, res) => {
      responderExito(
        res,
        await servicio.registrarAjuste(
          req.params.id,
          req.body,
          req.usuario
        ),
        null,
        201
      );
    }),

    listarMovimientos: ejecutar(async (req, res) => {
      const resultado = await servicio.listarMovimientos(
        req.params.id,
        req.query
      );
      responderExito(res, resultado.data, resultado.meta);
    }),

    catalogo: ejecutar(async (req, res) => {
      const resultado = await servicio.catalogo(req.query);
      responderExito(res, resultado.data, resultado.meta);
    }),
  };
}

module.exports = crearControladorProductos;
