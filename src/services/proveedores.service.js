const ErrorAplicacion = require('../utils/error-aplicacion');
const { crearProveedor } = require('../models/proveedor.model');

const CAMPOS_PROVEEDOR_PENDIENTES = [
  'Proveedores.razon_social',
  'Proveedores.regimen',
  'Proveedores.ciudad',
  'Proveedores.ubicacion',
  'Proveedores.direccion',
  'Proveedores.nombre_contacto',
  'Proveedores.apellido_contacto',
  'Proveedores.tipo_documento_contacto',
  'Proveedores.documento_contacto',
  'Proveedores.estado',
  'Proveedores.categoria_productos',
];

function errorPendiente(operacion, pendientes = CAMPOS_PROVEEDOR_PENDIENTES) {
  return new ErrorAplicacion(
    'La operación requiere columnas de proveedor que no existen en schema.sql',
    {
      statusCode: 501,
      code: 'ESQUEMA_PROVEEDORES_PENDIENTE',
      details: { operacion, pendientes },
    }
  );
}

function errorNoEncontrado() {
  return new ErrorAplicacion('Proveedor no encontrado', {
    statusCode: 404,
    code: 'PROVEEDOR_NO_ENCONTRADO',
  });
}

function errorConCompras(cantidad) {
  return new ErrorAplicacion(
    'No se puede eliminar un proveedor que tiene compras asociadas',
    {
      statusCode: 409,
      code: 'PROVEEDOR_CON_COMPRAS',
      details: { cantidad_compras: cantidad },
    }
  );
}

function crearServicioProveedores(repository) {
  function adjuntarMeta(data, meta = {}) {
    return {
      data,
      meta: {
        ...meta,
        campos_no_disponibles: CAMPOS_PROVEEDOR_PENDIENTES,
        estado_verificado: false,
      },
    };
  }

  return {
    async listar(filtros = {}) {
      if (filtros.estado !== undefined && filtros.estado !== '') {
        throw errorPendiente('filtrar_por_estado', ['Proveedores.estado']);
      }
      const resultado = await repository.listar({
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        q: (filtros.q || '').trim(),
      });
      return adjuntarMeta(
        resultado.data.map(crearProveedor),
        { ...resultado.meta, filtro_estado_aplicado: false }
      );
    },

    async obtener(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) {
        throw errorNoEncontrado();
      }
      return adjuntarMeta(crearProveedor(fila));
    },

    async crear(datos) {
      if (await repository.existeNit(datos.nit)) {
        throw new ErrorAplicacion('Ya existe un proveedor con ese NIT', {
          statusCode: 409,
          code: 'NIT_DUPLICADO',
        });
      }
      throw errorPendiente('crear_proveedor');
    },

    async actualizar(id, datos) {
      const proveedor = await repository.obtenerPorId(Number(id));
      if (!proveedor) {
        throw errorNoEncontrado();
      }

      if (datos.nit && datos.nit !== proveedor.nit) {
        const cantidadCompras = await repository.contarCompras(Number(id));
        if (cantidadCompras > 0) {
          throw new ErrorAplicacion(
            'No se puede modificar el NIT de un proveedor con compras registradas',
            {
              statusCode: 409,
              code: 'NIT_PROVEEDOR_CON_COMPRAS',
              details: { cantidad_compras: cantidadCompras },
            }
          );
        }
      }
      throw errorPendiente('actualizar_proveedor', [
        'Proveedores.estado no existe para verificar que esté activo',
        ...CAMPOS_PROVEEDOR_PENDIENTES.filter(
          (campo) => campo !== 'Proveedores.estado'
        ),
      ]);
    },

    async cambiarEstado(id) {
      if (!await repository.obtenerPorId(Number(id))) {
        throw errorNoEncontrado();
      }
      throw errorPendiente('cambiar_estado', [
        'Proveedores.estado',
        'Compras.estado no existe para identificar compras pendientes',
      ]);
    },

    async eliminar(id) {
      const proveedor = await repository.obtenerPorId(Number(id));
      if (!proveedor) {
        throw errorNoEncontrado();
      }
      const cantidadCompras = await repository.contarCompras(Number(id));
      if (cantidadCompras > 0) {
        throw errorConCompras(cantidadCompras);
      }

      try {
        if (!await repository.eliminar(Number(id))) {
          throw errorNoEncontrado();
        }
      } catch (error) {
        if (
          error.code === 'ER_ROW_IS_REFERENCED_2'
          || error.code === 'ER_ROW_IS_REFERENCED'
        ) {
          throw new ErrorAplicacion(
            'No se puede eliminar el proveedor porque existen compras asociadas',
            { statusCode: 409, code: 'PROVEEDOR_CON_COMPRAS', cause: error }
          );
        }
        throw error;
      }
      return { id_proveedor: Number(id), eliminado: true };
    },
  };
}

module.exports = {
  crearServicioProveedores,
  CAMPOS_PROVEEDOR_PENDIENTES,
  errorPendiente,
};
