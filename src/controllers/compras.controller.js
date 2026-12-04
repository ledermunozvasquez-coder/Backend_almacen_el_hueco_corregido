const { responderExito } = require('../utils/respuesta-api');

function crearControladorCompras(servicio) {
  function ejecutar(accion) {
    return async (req, res, next) => {
      try {
        await accion(req, res);
      } catch (error) {
        next(error);
      }
    };
  }

  function enviarPdf(res, archivo) {
    res.type('application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${archivo.nombre}"`
    );
    return res.status(200).send(archivo.contenido);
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

    anular: ejecutar(async (req, res) => {
      responderExito(
        res,
        await servicio.anular(req.params.id, req.body, req.usuario)
      );
    }),

    generarPdf: ejecutar(async (req, res) => {
      enviarPdf(res, await servicio.generarPdf(req.params.id));
    }),

    generarReporteMensual: ejecutar(async (req, res) => {
      enviarPdf(res, await servicio.generarReporteMensual(req.query.mes));
    }),
  };
}

module.exports = crearControladorCompras;
