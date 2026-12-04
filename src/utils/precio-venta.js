const ErrorAplicacion = require('./error-aplicacion');

function calcularPrecioVenta(precioCompra, porcentajeMargen) {
  const costoCentavos = Math.round(Number(precioCompra) * 100);
  const margen = Number(porcentajeMargen);
  if (!Number.isSafeInteger(costoCentavos) || costoCentavos < 0
      || ![20, 25].includes(margen)) {
    throw new ErrorAplicacion(
      'El costo o margen del tipo de cliente no tiene una configuración válida',
      {
        statusCode: 409,
        code: 'MARGEN_VENTA_INVALIDO',
        details: { porcentaje_margen: porcentajeMargen },
      }
    );
  }
  return Math.round(costoCentavos * (100 + margen) / 100) / 100;
}

module.exports = { calcularPrecioVenta };
