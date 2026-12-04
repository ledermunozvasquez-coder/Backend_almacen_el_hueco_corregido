const ErrorAplicacion = require('../utils/error-aplicacion');
const { crearCompra } = require('../models/compra.model');
const {
  generarPdfCompra,
  generarPdfPeriodo,
} = require('../utils/reporte-compras');

const CAMPOS_COMPRA_PENDIENTES = [
  'Compras.estado',
  'Compras.metodo_pago',
  'Compras.Usuario_id',
  'Compras.motivo_anulacion',
  'Compras.fecha_compra',
  'Producto.costo_promedio',
  'Producto.precio_mayorista',
  'Producto.precio_detal',
  'Proveedores.estado',
];
const TAMANO_MAXIMO_PDF = 10 * 1024 * 1024;

function validarTamanoPdf(contenido) {
  if (!Buffer.isBuffer(contenido)) {
    throw new ErrorAplicacion('El generador produjo un documento PDF inválido', {
      statusCode: 500,
      code: 'PDF_INVALIDO',
    });
  }
  if (contenido.length > TAMANO_MAXIMO_PDF) {
    throw new ErrorAplicacion('El documento PDF supera el tamaño máximo de 10 MB', {
      statusCode: 413,
      code: 'PDF_SUPERA_LIMITE',
    });
  }
  return contenido;
}

function errorPendiente(operacion, pendientes = CAMPOS_COMPRA_PENDIENTES) {
  return new ErrorAplicacion(
    'La operación requiere columnas o reglas que no existen en schema.sql',
    {
      statusCode: 501,
      code: 'ESQUEMA_COMPRAS_PENDIENTE',
      details: { operacion, pendientes },
    }
  );
}

function errorCompraNoEncontrada() {
  return new ErrorAplicacion('Compra no encontrada', {
    statusCode: 404,
    code: 'COMPRA_NO_ENCONTRADA',
  });
}

function calcularPeriodo(mes) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes || '')) {
    throw new ErrorAplicacion('El mes debe tener formato YYYY-MM', {
      statusCode: 422,
      code: 'MES_INVALIDO',
    });
  }
  const [anio, numeroMes] = mes.split('-').map(Number);
  const siguienteMes = new Date(Date.UTC(anio, numeroMes, 1));
  return {
    desde: `${mes}-01 00:00:00`,
    hasta: `${siguienteMes.toISOString().slice(0, 10)} 00:00:00`,
  };
}

function crearServicioCompras(repository, generadoresPdf = {}) {
  const pdfCompra = generadoresPdf.generarPdfCompra || generarPdfCompra;
  const pdfPeriodo = generadoresPdf.generarPdfPeriodo || generarPdfPeriodo;

  function adjuntarMeta(data, meta = {}) {
    return {
      data,
      meta: {
        ...meta,
        campos_no_disponibles: CAMPOS_COMPRA_PENDIENTES,
        fecha_usada: 'Compras.fecha_creacion (registro)',
      },
    };
  }

  return {
    async listar(filtros = {}) {
      if (filtros.estado !== undefined && filtros.estado !== '') {
        throw errorPendiente('filtrar_por_estado', ['Compras.estado']);
      }
      const resultado = await repository.listar({
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        q: (filtros.q || '').trim(),
        proveedor: (filtros.proveedor || '').trim(),
        desde: filtros.desde,
        hasta: filtros.hasta,
      });
      return adjuntarMeta(
        resultado.data.map(crearCompra),
        resultado.meta
      );
    },

    async obtener(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) {
        throw errorCompraNoEncontrada();
      }
      return adjuntarMeta(crearCompra(fila));
    },

    async crear() {
      throw errorPendiente('crear_compra', [
        ...CAMPOS_COMPRA_PENDIENTES,
        'Compras requiere persistir método de pago, proveedor activo y detalles en una sola transacción',
        'Inventario requiere stock reservado para poder revertir compras sin sobreventa',
      ]);
    },

    async anular(id) {
      if (!await repository.obtenerPorId(Number(id))) {
        throw errorCompraNoEncontrada();
      }
      throw errorPendiente('anular_compra', [
        'Compras.estado',
        'Compras.motivo_anulacion',
        'Compras.Usuario_id',
        'Producto.stock_reservado para impedir existencia disponible negativa',
      ]);
    },

    async generarPdf(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) {
        throw errorCompraNoEncontrada();
      }
      const compra = crearCompra(fila);
      return {
        nombre: `compra-${compra.id_compra}.pdf`,
        contenido: validarTamanoPdf(await pdfCompra(compra)),
      };
    },

    async generarReporteMensual(mes) {
      const periodo = calcularPeriodo(mes);
      const filas = await repository.listarDelPeriodo(periodo);
      const compras = filas.map(crearCompra);
      const total = compras.reduce((suma, compra) => suma + compra.total, 0);
      return {
        nombre: `compras-${mes}.pdf`,
        contenido: validarTamanoPdf(await pdfPeriodo({ mes, compras, total })),
      };
    },
  };
}

module.exports = {
  crearServicioCompras,
  CAMPOS_COMPRA_PENDIENTES,
  calcularPeriodo,
  errorPendiente,
};
