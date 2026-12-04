const ErrorAplicacion = require('../utils/error-aplicacion');
const { crearProducto } = require('../models/producto.model');

const CAMPOS_PRODUCTO_PENDIENTES = [
  'Producto.codigo',
  'Producto.referencia',
  'Producto.descripcion',
  'Producto.talla',
  'Producto.color',
  'Producto.costo_promedio',
  'Producto.precio_mayorista',
  'Producto.precio_detal',
  'Producto.stock_reservado',
  'ImagenProducto',
];

function errorPendiente(operacion, pendientes = CAMPOS_PRODUCTO_PENDIENTES) {
  return new ErrorAplicacion(
    'La operación requiere columnas o entidades que no existen en schema.sql',
    {
      statusCode: 501,
      code: 'ESQUEMA_PRODUCTOS_PENDIENTE',
      details: { operacion, pendientes },
    }
  );
}

function convertirEstado(estado) {
  return estado === 'activo' || estado === '1' || estado === 1 ? 1 : 0;
}

function crearServicioProductos(repository, inventarioService) {
  return {
    async listar(filtros = {}) {
      const resultado = await repository.listar({
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        categoria: filtros.categoria === undefined
          ? undefined
          : Number(filtros.categoria),
        estado: filtros.estado === undefined
          ? undefined
          : convertirEstado(filtros.estado),
        q: (filtros.q || '').trim(),
      });
      return {
        data: resultado.data.map(crearProducto),
        meta: {
          ...resultado.meta,
          campos_no_disponibles: [
            'codigo',
            'referencia',
            'descripcion',
            'talla',
            'color',
            'precio_mayorista',
            'precio_detal',
            'stock_reservado',
          ],
          costo_oculto: true,
        },
      };
    },

    async obtener(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) {
        throw new ErrorAplicacion('Producto no encontrado', {
          statusCode: 404,
          code: 'PRODUCTO_NO_ENCONTRADO',
        });
      }
      return {
        data: crearProducto(fila),
        meta: {
          campos_no_disponibles: [
            'codigo',
            'referencia',
            'descripcion',
            'talla',
            'color',
            'stock_reservado',
            'imagenes',
          ],
          costo_oculto: true,
        },
      };
    },

    async catalogo(filtros = {}) {
      if (filtros.talla || filtros.color) {
        throw errorPendiente('filtrar_catalogo', [
          'Producto.talla no existe en schema.sql',
          'Producto.color no existe en schema.sql',
        ]);
      }
      const filas = await repository.listarCatalogo({
        categoria: filtros.categoria === undefined
          ? undefined
          : Number(filtros.categoria),
        q: (filtros.q || '').trim(),
      });
      return {
        data: filas.map((fila) => crearProducto(fila, { catalogo: true })),
        meta: {
          campos_no_disponibles: [
            'imagenes',
            'talla',
            'color',
            'existencia_disponible',
            'precio_por_tipo_cliente',
          ],
          precio_utilizado: 'Producto.precio_venta',
        },
      };
    },

    async sugerirSinVentas(meses = 6) {
      const filas = await repository.listarSinVentas({ meses: Number(meses) });
      return {
        data: filas.map(crearProducto),
        meta: {
          meses: Number(meses),
          campos_no_disponibles: ['codigo', 'motivo_inactivacion'],
        },
      };
    },

    async listarExistenciasBajas() {
      const filas = await repository.listarExistenciasBajas();
      return {
        data: filas.map(crearProducto),
        meta: {
          criterio: 'cantidad física <= stock mínimo',
          campos_no_disponibles: ['stock_reservado', 'existencia_disponible'],
        },
      };
    },

    async listarMovimientos(idProducto, filtros = {}) {
      const producto = await repository.obtenerPorId(Number(idProducto));
      if (!producto) {
        throw new ErrorAplicacion('Producto no encontrado', {
          statusCode: 404,
          code: 'PRODUCTO_NO_ENCONTRADO',
        });
      }
      const resultado = await inventarioService.listarMovimientos({
        idProducto: Number(idProducto),
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        desde: filtros.desde,
        hasta: filtros.hasta,
      });
      return {
        ...resultado,
        meta: {
          ...resultado.meta,
          campos_no_disponibles: ['documento'],
        },
      };
    },

    async comportamiento(idProducto, { desde, hasta, page = 1, limit = 10 }) {
      const producto = await repository.obtenerPorId(Number(idProducto));
      if (!producto) {
        throw new ErrorAplicacion('Producto no encontrado', {
          statusCode: 404,
          code: 'PRODUCTO_NO_ENCONTRADO',
        });
      }
      const [ventasSemanales, movimientos] = await Promise.all([
        repository.listarVentasSemanales({
          idProducto: Number(idProducto),
          desde,
          hasta,
        }),
        inventarioService.listarMovimientos({
          idProducto: Number(idProducto),
          page: Number(page),
          limit: Number(limit),
          desde,
          hasta,
        }),
      ]);
      return {
        data: {
          ventas_semanales: ventasSemanales.map((fila) => ({
            semana: Number(fila.semana),
            unidades_vendidas: Number(fila.unidades_vendidas),
            total_vendido: Number(fila.total_vendido),
          })),
          movimientos: movimientos.data,
        },
        meta: {
          ...movimientos.meta,
          campos_no_disponibles: ['cambios_estado'],
        },
      };
    },

    async ajustarExistencias(idProducto, datos, usuario) {
      return inventarioService.ajustarExistencias({
        idProducto: Number(idProducto),
        cantidadFisica: Number(datos.cantidad_fisica),
        motivo: datos.motivo,
        idUsuario: usuario.id,
      });
    },

    async crear() {
      throw errorPendiente('crear_producto');
    },

    async agregarImagenes() {
      throw errorPendiente('agregar_imagenes', [
        'ImagenProducto no existe en schema.sql',
        'El registro de URL/orden requiere aprobación del esquema',
      ]);
    },

    async actualizar() {
      throw errorPendiente('actualizar_producto', [
        ...CAMPOS_PRODUCTO_PENDIENTES,
        'No existe historial para los cambios de costo/precio',
      ]);
    },

    async cambiarEstado() {
      throw errorPendiente('cambiar_estado_producto', [
        'Producto.motivo_inactivacion no existe en schema.sql',
        'Producto.stock_reservado no existe para comprobar unidades separadas',
      ]);
    },

    async eliminar() {
      throw errorPendiente('eliminar_producto', [
        'No existe historial de eliminación con usuario/fecha',
        'La operación debe coordinar dependencias de compras, ventas, pedidos e inventario',
      ]);
    },

    async registrarAjuste(idProducto, datos, usuario) {
      return this.ajustarExistencias(idProducto, datos, usuario);
    },
  };
}

module.exports = {
  crearServicioProductos,
  errorPendiente,
  convertirEstado,
};
