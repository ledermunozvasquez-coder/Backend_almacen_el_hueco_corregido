const { responderExito } = require('../utils/respuesta-api');

function crearControladorIndicadores(servicio) {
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
    ventasComparativo: ejecutar(async (req, res) => {
      const resultado = await servicio.ventasComparativo(req.query);
      responderExito(res, resultado.data, resultado.meta);
    }),

    paretoProductos: ejecutar(async (req, res) => {
      const resultado = await servicio.paretoProductos(req.query);
      if (resultado.archivo) {
        res.type('application/pdf')
          .setHeader(
            'Content-Disposition',
            `attachment; filename="${resultado.archivo.nombre}"`
          )
          .status(200)
          .send(resultado.archivo.contenido);
        return;
      }
      responderExito(res, resultado.data, resultado.meta);
    }),

    ventasCategoria: ejecutar(async (req, res) => {
      const resultado = await servicio.ventasCategoria(req.query);
      responderExito(res, resultado.data, resultado.meta);
    }),

    comprasGanancias: ejecutar(async (req, res) => {
      const resultado = await servicio.comprasGanancias(req.query);
      responderExito(res, resultado.data, resultado.meta);
    }),
  };
}

module.exports = crearControladorIndicadores;
