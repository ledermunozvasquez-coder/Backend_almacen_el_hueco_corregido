const ErrorAplicacion = require('../utils/error-aplicacion');
const { crearCategoria } = require('../models/categoria.model');

function errorCategoriaNoEncontrada() {
  return new ErrorAplicacion('Categoría no encontrada', {
    statusCode: 404,
    code: 'CATEGORIA_NO_ENCONTRADA',
  });
}

function errorEsquemaCategorias(operacion, pendientes) {
  return new ErrorAplicacion(
    'La operación requiere soporte de categorías aún no disponible en el esquema',
    {
      statusCode: 501,
      code: 'ESQUEMA_CATEGORIAS_PENDIENTE',
      details: { operacion, pendientes },
    }
  );
}

function convertirEstado(estado) {
  return estado === 'activa' || estado === 'activo' || estado === '1' || estado === 1
    ? 1
    : 0;
}

function crearServicioCategorias(repository) {
  function adjuntarMeta(resultado) {
    return {
      ...resultado,
      data: resultado.data.map(crearCategoria),
      meta: {
        ...resultado.meta,
        campos_no_disponibles: ['id_categoria_padre'],
      },
    };
  }

  return {
    async listar(filtros = {}) {
      const resultado = await repository.listar({
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        estado: filtros.estado === undefined
          ? undefined
          : convertirEstado(filtros.estado),
        q: (filtros.q || '').trim(),
      });
      return adjuntarMeta(resultado);
    },

    async obtener(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) {
        throw errorCategoriaNoEncontrada();
      }
      return {
        data: crearCategoria(fila),
        meta: { campos_no_disponibles: ['id_categoria_padre'] },
      };
    },

    async crear(datos) {
      if (datos.id_categoria_padre !== undefined && datos.id_categoria_padre !== null) {
        throw errorEsquemaCategorias('crear_categoria_hija', [
          'Categoria.id_categoria_padre no existe en schema.sql',
        ]);
      }
      if (await repository.existeNombre(datos.nombre)) {
        throw new ErrorAplicacion('Ya existe una categoría con ese nombre', {
          statusCode: 409,
          code: 'CATEGORIA_DUPLICADA',
        });
      }
      try {
        return crearCategoria(await repository.crear(datos));
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
          throw new ErrorAplicacion('Ya existe una categoría con ese nombre', {
            statusCode: 409,
            code: 'CATEGORIA_DUPLICADA',
            cause: error,
          });
        }
        throw error;
      }
    },

    async cambiarEstado(id, estado) {
      const fila = await repository.actualizarEstado(
        Number(id),
        convertirEstado(estado)
      );
      if (!fila) {
        throw errorCategoriaNoEncontrada();
      }
      return crearCategoria(fila);
    },

    async eliminar(id) {
      const categoria = await repository.obtenerPorId(Number(id));
      if (!categoria) {
        throw errorCategoriaNoEncontrada();
      }
      const cantidadProductos = await repository.contarProductos(Number(id));
      if (cantidadProductos > 0) {
        throw new ErrorAplicacion('No se puede eliminar una categoría con productos asociados', {
          statusCode: 409,
          code: 'CATEGORIA_CON_PRODUCTOS',
          details: { cantidad_productos: cantidadProductos },
        });
      }
      try {
        if (!await repository.eliminar(Number(id))) {
          throw errorCategoriaNoEncontrada();
        }
      } catch (error) {
        if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
          throw new ErrorAplicacion(
            'No se puede eliminar una categoría con registros asociados',
            { statusCode: 409, code: 'CATEGORIA_CON_DEPENDENCIAS', cause: error }
          );
        }
        throw error;
      }
    },

    async actualizar() {
      throw errorEsquemaCategorias('actualizar_categoria', [
        'HistorialCategoria no existe; no se puede registrar la versión anterior',
      ]);
    },

    async obtenerHistorial() {
      throw errorEsquemaCategorias('consultar_historial', [
        'HistorialCategoria no existe en schema.sql',
      ]);
    },

    async restaurarHistorial() {
      throw errorEsquemaCategorias('restaurar_historial', [
        'HistorialCategoria no existe en schema.sql',
      ]);
    },
  };
}

module.exports = {
  crearServicioCategorias,
  convertirEstado,
  errorEsquemaCategorias,
};
