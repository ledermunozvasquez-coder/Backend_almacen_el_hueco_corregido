const express = require('express');
const proveedoresRepository = require('../repositories/proveedores.repository');
const rolesRepository = require('../repositories/roles.repository');
const { crearServicioProveedores } = require('../services/proveedores.service');
const crearControladorProveedores = require('../controllers/proveedores.controller');
const crearAutenticar = require('../middlewares/autenticar.middleware');
const crearRequerirRol = require('../middlewares/requerir-rol.middleware');
const crearRequerirAdministrador = require('../middlewares/requerir-administrador.middleware');
const validarCampos = require('../middlewares/validar-campos.middleware');
const validadores = require('../middlewares/proveedores.validator');

function crearRutasProveedores(dependencias = {}) {
  const repositorio = dependencias.repository || proveedoresRepository;
  const repositorioRoles = dependencias.rolesRepository || rolesRepository;
  const servicio = dependencias.service || crearServicioProveedores(repositorio);
  const controlador = crearControladorProveedores(servicio);
  const router = express.Router();
  const autenticar = crearAutenticar(dependencias.jwtSecret);
  const lecturaPermitida = crearRequerirRol(
    repositorioRoles,
    ['Administrador', 'Vendedor']
  );
  const escrituraAdministrador = crearRequerirAdministrador(
    repositorioRoles,
    'Gestionar Compras'
  );

  router.get(
    '/proveedores',
    autenticar,
    lecturaPermitida,
    validadores.validarListar,
    validarCampos,
    controlador.listar
  );
  router.post(
    '/proveedores',
    autenticar,
    escrituraAdministrador,
    validadores.validarCrear,
    validarCampos,
    controlador.crear
  );
  router.get(
    '/proveedores/:id',
    autenticar,
    lecturaPermitida,
    validadores.validarIdProveedor,
    validarCampos,
    controlador.obtener
  );
  router.put(
    '/proveedores/:id',
    autenticar,
    escrituraAdministrador,
    validadores.validarActualizar,
    validarCampos,
    controlador.actualizar
  );
  router.patch(
    '/proveedores/:id/estado',
    autenticar,
    escrituraAdministrador,
    validadores.validarCambiarEstado,
    validarCampos,
    controlador.cambiarEstado
  );
  router.delete(
    '/proveedores/:id',
    autenticar,
    escrituraAdministrador,
    validadores.validarIdProveedor,
    validarCampos,
    controlador.eliminar
  );

  return router;
}

module.exports = crearRutasProveedores();
module.exports.crearRutasProveedores = crearRutasProveedores;
