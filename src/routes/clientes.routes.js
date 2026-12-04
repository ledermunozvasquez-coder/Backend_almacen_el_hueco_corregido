const express = require('express');
const clientesRepository = require('../repositories/clientes.repository');
const rolesRepository = require('../repositories/roles.repository');
const { crearServicioClientes } = require('../services/clientes.service');
const crearControladorClientes = require('../controllers/clientes.controller');
const crearAutenticar = require('../middlewares/autenticar.middleware');
const crearRequerirRol = require('../middlewares/requerir-rol.middleware');
const validarCampos = require('../middlewares/validar-campos.middleware');
const validadores = require('../middlewares/clientes.validator');

function crearRutasClientes(dependencias = {}) {
  const repositorio = dependencias.repository || clientesRepository;
  const repositorioRoles = dependencias.rolesRepository || rolesRepository;
  const servicio = dependencias.service || crearServicioClientes(repositorio);
  const controlador = crearControladorClientes(servicio);
  const router = express.Router();
  const autenticar = crearAutenticar(dependencias.jwtSecret);
  const rolesConsulta = crearRequerirRol(
    repositorioRoles,
    ['Administrador', 'Vendedor']
  );
  const soloAdministrador = crearRequerirRol(
    repositorioRoles,
    ['Administrador']
  );

  router.get(
    '/clientes',
    autenticar,
    rolesConsulta,
    validadores.validarListar,
    validarCampos,
    controlador.listar
  );
  router.post(
    '/clientes',
    autenticar,
    rolesConsulta,
    validadores.validarCrear,
    validarCampos,
    controlador.crear
  );
  router.get(
    '/clientes/:id',
    autenticar,
    rolesConsulta,
    validadores.validarIdCliente,
    validarCampos,
    controlador.obtener
  );
  router.put(
    '/clientes/:id',
    autenticar,
    rolesConsulta,
    validadores.validarActualizar,
    validarCampos,
    controlador.actualizar
  );
  router.delete(
    '/clientes/:id',
    autenticar,
    soloAdministrador,
    validadores.validarIdCliente,
    validarCampos,
    controlador.eliminar
  );
  router.patch(
    '/clientes/:id/estado',
    autenticar,
    soloAdministrador,
    validadores.validarCambioEstado,
    validarCampos,
    controlador.cambiarEstado
  );

  return router;
}

module.exports = crearRutasClientes();
module.exports.crearRutasClientes = crearRutasClientes;
