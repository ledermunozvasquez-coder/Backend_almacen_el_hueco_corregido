const express = require('express');
const entorno = require('../config/entorno');
const repository = require('../repositories/acceso.repository');
const { crearServicioAcceso } = require('../services/acceso.service');
const crearControladorAcceso = require('../controllers/acceso.controller');
const crearAutenticar = require('../middlewares/autenticar.middleware');
const validarCampos = require('../middlewares/validar-campos.middleware');
const validadores = require('../middlewares/acceso.validator');

function crearRutasAcceso(dependencias = {}) {
  const repositorio = dependencias.repository || repository;
  const router = express.Router();
  const servicio = crearServicioAcceso(repositorio, {
    jwtSecret: dependencias.jwtSecret,
    passwordHasher: dependencias.passwordHasher,
    sesiones: dependencias.sesiones,
    crearId: dependencias.crearId,
  });
  const controlador = crearControladorAcceso(servicio);
  const secreto = dependencias.jwtSecret || entorno.jwtSecret;
  const cerrarSesionAutenticado = crearAutenticar.permitirTokenVencido(
    secreto,
    { sesiones: dependencias.sesiones }
  );

  router.post(
    '/auth/login',
    validadores.validarInicioSesion,
    validarCampos,
    controlador.iniciarSesion
  );
  router.post('/auth/logout', cerrarSesionAutenticado, controlador.cerrarSesion);
  router.post(
    '/auth/recuperar',
    validadores.validarRecuperacion,
    validarCampos,
    controlador.recuperarContrasena
  );
  router.post(
    '/auth/restablecer',
    validadores.validarRestablecimiento,
    validarCampos,
    controlador.restablecerContrasena
  );
  router.post(
    '/auth/registro',
    validadores.validarRegistro,
    validarCampos,
    controlador.registrarCliente
  );

  return router;
}

module.exports = crearRutasAcceso();
module.exports.crearRutasAcceso = crearRutasAcceso;
