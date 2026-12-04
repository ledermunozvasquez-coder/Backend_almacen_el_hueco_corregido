const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const entorno = require('../config/entorno');
const ErrorAplicacion = require('../utils/error-aplicacion');
const sesiones = require('../utils/sesiones');
const { crearUsuario } = require('../models/usuario.model');

const COSTO_BCRYPT = 10;

function esHashBcrypt(hash) {
  return typeof hash === 'string' && /^\$2[aby]\$\d{2}\$/.test(hash);
}

function esHashSha256(hash) {
  return typeof hash === 'string' && /^[a-f\d]{64}$/i.test(hash);
}

function hashBcryptNecesitaActualizacion(hash) {
  const coincidencia = hash.match(/^\$2[aby]\$(\d{2})\$/);
  return coincidencia !== null && Number(coincidencia[1]) < COSTO_BCRYPT;
}

function compararSha256(texto, hash) {
  const recibido = Buffer.from(
    crypto.createHash('sha256').update(texto, 'utf8').digest('hex'),
    'hex'
  );
  const almacenado = Buffer.from(hash, 'hex');
  return recibido.length === almacenado.length
    && crypto.timingSafeEqual(recibido, almacenado);
}

function errorCredenciales() {
  return new ErrorAplicacion('El usuario o la contraseña son incorrectos', {
    statusCode: 401,
    code: 'CREDENCIALES_INVALIDAS',
  });
}

function errorNoDisponible(operacion, pendientes) {
  return new ErrorAplicacion(
    'La operación requiere soporte de base de datos o servicio externo pendiente',
    {
      statusCode: 501,
      code: 'ESQUEMA_ACCESO_PENDIENTE',
      details: { operacion, pendientes },
    }
  );
}

async function verificarContrasena(contrasena, hash, passwordHasher) {
  if (esHashBcrypt(hash)) {
    return {
      valida: await passwordHasher.compare(contrasena, hash),
      requiereRehash: hashBcryptNecesitaActualizacion(hash),
    };
  }
  if (esHashSha256(hash)) {
    return { valida: compararSha256(contrasena, hash), requiereRehash: true };
  }
  return { valida: false, requiereRehash: false };
}

function crearServicioAcceso(repository, opciones = {}) {
  const passwordHasher = opciones.passwordHasher || bcrypt;
  const almacen = opciones.sesiones || sesiones;
  const secreto = opciones.jwtSecret || entorno.jwtSecret;
  const crearId = opciones.crearId || (() => crypto.randomUUID());

  return {
    async iniciarSesion({ correo, contrasena }) {
      const correoNormalizado = correo.trim().toLowerCase();
      if (almacen.estaBloqueado(correoNormalizado)) {
        throw new ErrorAplicacion('Demasiados intentos fallidos. Intente nuevamente en 15 minutos', {
          statusCode: 429,
          code: 'CUENTA_BLOQUEADA',
        });
      }

      const fila = await repository.obtenerUsuarioPorCorreo(correoNormalizado);
      if (!fila || Number(fila.estado) !== 1) {
        almacen.registrarFallo(correoNormalizado);
        throw errorCredenciales();
      }

      const resultado = await verificarContrasena(
        contrasena,
        fila.hash_contrasena,
        passwordHasher
      );
      if (!resultado.valida) {
        almacen.registrarFallo(correoNormalizado);
        throw errorCredenciales();
      }

      almacen.limpiarIntentos(correoNormalizado);
      if (resultado.requiereRehash) {
        const hashBcrypt = await passwordHasher.hash(contrasena, COSTO_BCRYPT);
        await repository.actualizarHashContrasena(fila.id_usuario, hashBcrypt);
      }

      const jti = crearId();
      const token = jwt.sign(
        { sub: String(fila.id_usuario), jti },
        secreto,
        { algorithm: 'HS256', expiresIn: '8h' }
      );
      return {
        mensaje: 'Sesión iniciada',
        token,
        usuario: crearUsuario(fila),
      };
    },

    cerrarSesion({ jti, exp }) {
      if (jti && Number.isFinite(Number(exp))) {
        almacen.revocarToken(jti, exp);
      }
      return { mensaje: 'Se ha cerrado la sesión correctamente' };
    },

    async recuperarContrasena() {
      throw errorNoDisponible('recuperar_contrasena', [
        'TokenRecuperacion no está en schema.sql',
        'El envío de correo depende de la decisión pendiente TBD-02',
      ]);
    },

    async restablecerContrasena() {
      throw errorNoDisponible('restablecer_contrasena', [
        'TokenRecuperacion no está en schema.sql',
        'No hay almacenamiento persistente para tokens de un solo uso',
      ]);
    },

    async registrarCliente() {
      throw errorNoDisponible('registro_cliente', [
        'ROL no tiene un rol Cliente definido en seed.sql',
        'Clientes no tiene una relación con Usuario',
        'No hay campo de ciudad para registrar la ubicación solicitada',
        'La spec deja pendiente la activación/aprobación de cuentas nuevas',
      ]);
    },
  };
}

module.exports = {
  crearServicioAcceso,
  verificarContrasena,
  esHashBcrypt,
  esHashSha256,
  hashBcryptNecesitaActualizacion,
  COSTO_BCRYPT,
};
