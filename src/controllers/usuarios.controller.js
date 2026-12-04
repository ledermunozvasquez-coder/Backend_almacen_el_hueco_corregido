const { responderExito } = require('../utils/respuesta-api');
const { generarPdf, generarExcel } = require('../utils/reporte-usuarios');

function crearControladorUsuarios(servicio) {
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
      responderExito(res, await servicio.actualizar(req.params.id, req.body));
    }),

    cambiarEstado: ejecutar(async (req, res) => {
      responderExito(
        res,
        await servicio.cambiarEstado(req.params.id, req.body.estado)
      );
    }),

    eliminar: ejecutar(async (req, res) => {
      await servicio.eliminar(req.params.id);
      res.status(204).end();
    }),

    obtenerMiPerfil: ejecutar(async (req, res) => {
      const resultado = await servicio.obtenerMiPerfil(req.usuario.id);
      responderExito(res, resultado.data, resultado.meta);
    }),

    actualizarMiPerfil: ejecutar(async (req, res) => {
      responderExito(
        res,
        await servicio.actualizarMiPerfil(req.usuario.id, req.body)
      );
    }),

    generarReporte: ejecutar(async (req, res) => {
      const reporte = await servicio.generarReporte(req.query);
      const excel = req.query.formato === 'excel';
      const archivo = excel
        ? await generarExcel(reporte)
        : await generarPdf(reporte);
      res
        .status(200)
        .type(excel
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'application/pdf')
        .attachment(`usuarios.${excel ? 'xlsx' : 'pdf'}`)
        .send(archivo);
    }),
  };
}

module.exports = crearControladorUsuarios;
