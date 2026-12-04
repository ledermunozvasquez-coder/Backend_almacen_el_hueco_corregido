const ErrorAplicacion = require('../utils/error-aplicacion');
const { crearImpuesto } = require('../models/impuesto.model');

function crearServicioImpuesto(repository) {
  return {
    async listar(filtros = {}) {
      if (filtros.estado !== undefined) {
        throw new ErrorAplicacion('El esquema de Impuestos no almacena estado', {
          statusCode: 501,
          code: 'IMPUESTO_ESTADO_NO_DISPONIBLE',
        });
      }
      const resultado = await repository.listar({
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        q: (filtros.q || '').trim(),
        estado: filtros.estado,
      });
      return {
        data: resultado.data.map(crearImpuesto),
        meta: resultado.meta,
      };
    },

    async obtener(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) {
        throw new ErrorAplicacion('Impuesto no encontrado', {
          statusCode: 404,
          code: 'IMPUESTO_NO_ENCONTRADO',
        });
      }
      return {
        data: crearImpuesto(fila),
        meta: null,
      };
    },

    async crear(datos, usuario) {
      const idNuevo = await repository.insertar({
        nombre: datos.nombre,
        porcentaje: datos.porcentaje,
        descripcion: datos.descripcion,
        idUsuarioCreador: Number(usuario.id),
      });
      return (await this.obtener(idNuevo)).data;
    },

    async actualizar(id, datos, usuario) {
      const existe = await repository.obtenerPorId(Number(id));
      if (!existe) {
        throw new ErrorAplicacion('Impuesto no encontrado', {
          statusCode: 404,
          code: 'IMPUESTO_NO_ENCONTRADO',
        });
      }
      await repository.actualizar(Number(id), {
        nombre: datos.nombre,
        porcentaje: datos.porcentaje,
        descripcion: datos.descripcion,
      });
      return (await this.obtener(Number(id))).data;
    },

    async cambiarEstado(id, estado, usuario) {
      throw new ErrorAplicacion('El esquema de Impuestos no permite cambiar el estado', {
        statusCode: 501,
        code: 'IMPUESTO_ESTADO_NO_DISPONIBLE',
      });
    },

    async eliminar(id, usuario) {
      const existe = await repository.obtenerPorId(Number(id));
      if (!existe) {
        throw new ErrorAplicacion('Impuesto no encontrado', {
          statusCode: 404,
          code: 'IMPUESTO_NO_ENCONTRADO',
        });
      }
      await repository.eliminar(Number(id));
    },
  };
}

module.exports = {
  crearServicioImpuesto,
};
