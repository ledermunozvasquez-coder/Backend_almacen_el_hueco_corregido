const bcrypt = require('bcryptjs');
const ErrorAplicacion = require('../utils/error-aplicacion');
const { crearUsuario } = require('../models/usuario.model');

const SALTOS_BCRYPT = 10;

function errorUsuarioNoEncontrado() {
  return new ErrorAplicacion('Usuario no encontrado', {
    statusCode: 404,
    code: 'USUARIO_NO_ENCONTRADO',
  });
}

function errorRolInexistente() {
  return new ErrorAplicacion('El rol indicado no existe', {
    statusCode: 422,
    code: 'ROL_INVALIDO',
    details: [{ campo: 'id_rol', mensaje: 'Seleccione un rol existente' }],
  });
}

function errorDuplicado(error) {
  if (error.code !== 'ER_DUP_ENTRY') {
    throw error;
  }
  throw new ErrorAplicacion('El correo o documento ya está registrado', {
    statusCode: 409,
    code: 'USUARIO_DUPLICADO',
    details: [{ campo: 'correo/documento', mensaje: 'Debe ser único' }],
    cause: error,
  });
}

function convertirEstado(estado) {
  return estado === 'activo' || estado === 1 || estado === '1' ? 1 : 0;
}

async function exigirCuentaActiva(repository, idUsuario) {
  const usuario = await repository.obtenerPorId(Number(idUsuario));
  if (!usuario) {
    throw errorUsuarioNoEncontrado();
  }
  if (Number(usuario.estado) !== 1) {
    throw new ErrorAplicacion('La cuenta está inactiva', {
      statusCode: 401,
      code: 'CUENTA_INACTIVA',
    });
  }
}

function nombreADatos(datos, permitirContrasena = true) {
  const resultado = { ...datos };
  if (Object.hasOwn(resultado, 'nombre')) {
    resultado.primer_nombre = resultado.nombre;
    delete resultado.nombre;
  }
  if (Object.hasOwn(resultado, 'apellido')) {
    resultado.primer_apellido = resultado.apellido;
    delete resultado.apellido;
  }
  if (Object.hasOwn(resultado, 'id_rol')) {
    resultado.id_rol = Number(resultado.id_rol);
  }
  if (Object.hasOwn(resultado, 'estado')) {
    resultado.estado = convertirEstado(resultado.estado);
  }
  if (!permitirContrasena) {
    delete resultado.contrasena;
  }
  return resultado;
}

function crearServicioUsuarios(repository, passwordHasher = bcrypt) {
  return {
    async listar(filtros = {}) {
      const resultado = await repository.listar({
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        rol: filtros.rol === undefined ? undefined : Number(filtros.rol),
        estado: filtros.estado === undefined
          ? undefined
          : convertirEstado(filtros.estado),
        q: (filtros.q || '').trim(),
      });
      return {
        data: resultado.data.map(crearUsuario),
        meta: {
          ...resultado.meta,
          campos_no_disponibles: ['ubicacion'],
        },
      };
    },

    async obtener(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) {
        throw errorUsuarioNoEncontrado();
      }
      return {
        data: crearUsuario(fila),
        meta: { campos_no_disponibles: ['ubicacion'] },
      };
    },

    async crear(datos) {
      const usuario = nombreADatos(datos);
      if (!await repository.existeRol(usuario.id_rol)) {
        throw errorRolInexistente();
      }
      usuario.contrasena = await passwordHasher.hash(usuario.contrasena, SALTOS_BCRYPT);
      try {
        const fila = await repository.ejecutarTransaccion(async (conexion) => {
          if (!await repository.existeRol(usuario.id_rol, conexion)) {
            throw errorRolInexistente();
          }
          return repository.crear(usuario, conexion);
        });
        return crearUsuario(fila);
      } catch (error) {
        errorDuplicado(error);
      }
    },

    async actualizar(id, datos) {
      const usuario = nombreADatos(datos);
      if (usuario.id_rol !== undefined && !await repository.existeRol(usuario.id_rol)) {
        throw errorRolInexistente();
      }
      if (usuario.contrasena !== undefined) {
        usuario.contrasena = await passwordHasher.hash(usuario.contrasena, SALTOS_BCRYPT);
      }
      try {
        const actualizar = async (conexion) => {
          if (usuario.id_rol !== undefined
            && !await repository.existeRol(usuario.id_rol, conexion)) {
            throw errorRolInexistente();
          }
          return repository.actualizar(Number(id), usuario, conexion);
        };
        const fila = usuario.id_rol === undefined
          ? await actualizar()
          : await repository.ejecutarTransaccion(actualizar);
        if (!fila) {
          throw errorUsuarioNoEncontrado();
        }
        return crearUsuario(fila);
      } catch (error) {
        if (error instanceof ErrorAplicacion) {
          throw error;
        }
        errorDuplicado(error);
      }
    },

    async cambiarEstado(id, estado) {
      try {
        const fila = await repository.actualizar(Number(id), {
          estado: convertirEstado(estado),
        });
        if (!fila) {
          throw errorUsuarioNoEncontrado();
        }
        return crearUsuario(fila);
      } catch (error) {
        if (error instanceof ErrorAplicacion) {
          throw error;
        }
        errorDuplicado(error);
      }
    },

    async obtenerMiPerfil(idUsuario) {
      await exigirCuentaActiva(repository, idUsuario);
      return this.obtener(idUsuario);
    },

    async actualizarMiPerfil(idUsuario, datos) {
      await exigirCuentaActiva(repository, idUsuario);
      const camposProhibidos = ['tipo_documento', 'documento', 'ubicacion', 'id_rol', 'rol'];
      const solicitados = camposProhibidos.filter((campo) => Object.hasOwn(datos, campo));
      if (solicitados.length) {
        throw new ErrorAplicacion('No está permitido modificar estos campos del perfil', {
          statusCode: 403,
          code: 'CAMPOS_PERFIL_NO_PERMITIDOS',
          details: solicitados.map((campo) => ({
            campo,
            mensaje: 'No se permite modificar desde el perfil propio',
          })),
        });
      }
      const actualizacion = nombreADatos(datos);
      try {
        const fila = await repository.actualizar(Number(idUsuario), actualizacion);
        if (!fila) {
          throw errorUsuarioNoEncontrado();
        }
        return crearUsuario(fila);
      } catch (error) {
        if (error instanceof ErrorAplicacion) {
          throw error;
        }
        errorDuplicado(error);
      }
    },

    async eliminar() {
      throw new ErrorAplicacion(
        'La eliminación no puede verificar todas las dependencias con el esquema actual',
        {
          statusCode: 501,
          code: 'ESQUEMA_USUARIOS_PENDIENTE',
          details: {
            dependencias_no_relacionadas: [
              'Ventas no contiene una referencia al usuario vendedor',
              'Compras no contiene una referencia al usuario responsable',
            ],
          },
        }
      );
    },

    async generarReporte(filtros) {
      const resultado = await repository.listarParaReporte({
        rol: filtros.rol === undefined ? undefined : Number(filtros.rol),
        estado: filtros.estado === undefined
          ? undefined
          : convertirEstado(filtros.estado),
      });
      return {
        data: resultado.data.map(crearUsuario),
        totales: resultado.totales,
        meta: { campos_no_disponibles: ['ubicacion'] },
      };
    },
  };
}

module.exports = {
  crearServicioUsuarios,
  convertirEstado,
  nombreADatos,
};
