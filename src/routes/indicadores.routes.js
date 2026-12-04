const express = require('express');
const repository = require('../repositories/indicadores.repository');
const rolesRepository = require('../repositories/roles.repository');
const { crearServicioIndicadores } = require('../services/indicadores.service');
const crearControlador = require('../controllers/indicadores.controller');
const crearAutenticar = require('../middlewares/autenticar.middleware');
const crearRequerirAdministrador = require('../middlewares/requerir-administrador.middleware');
const validarCampos = require('../middlewares/validar-campos.middleware');
const validadores = require('../middlewares/indicadores.validator');

function crearRutasIndicadores(dependencias = {}) {
  const repositorio = dependencias.repository || repository;
  const repositorioRoles = dependencias.rolesRepository || rolesRepository;
  const servicio = dependencias.service || crearServicioIndicadores(
    repositorio,
    dependencias.generadores
  );
  const controlador = crearControlador(servicio);
  const router = express.Router();
  const autenticar = crearAutenticar(dependencias.jwtSecret);
  const soloAdministrador = crearRequerirAdministrador(
    repositorioRoles,
    'Gestionar Ventas'
  );

  router.get(
    '/indicadores/ventas-comparativo',
    autenticar,
    soloAdministrador,
    validadores.validarComparativo,
    validarCampos,
    controlador.ventasComparativo
  );
  router.get(
    '/indicadores/pareto-productos',
    autenticar,
    soloAdministrador,
    validadores.validarPareto,
    validarCampos,
    controlador.paretoProductos
  );
  router.get(
    '/indicadores/ventas-categoria',
    autenticar,
    soloAdministrador,
    validadores.validarRango,
    validarCampos,
    controlador.ventasCategoria
  );
  router.get(
    '/indicadores/compras-ganancias',
    autenticar,
    soloAdministrador,
    validadores.validarComprasGanancias,
    validarCampos,
    controlador.comprasGanancias
  );

  return router;
}

module.exports = crearRutasIndicadores();
module.exports.crearRutasIndicadores = crearRutasIndicadores;
