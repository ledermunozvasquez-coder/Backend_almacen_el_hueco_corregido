const express = require('express');
const comprasRepository = require('../repositories/compras.repository');
const rolesRepository = require('../repositories/roles.repository');
const { crearServicioCompras } = require('../services/compras.service');
const crearControladorCompras = require('../controllers/compras.controller');
const crearAutenticar = require('../middlewares/autenticar.middleware');
const crearRequerirRol = require('../middlewares/requerir-rol.middleware');
const crearRequerirAdministrador = require('../middlewares/requerir-administrador.middleware');
const validarCampos = require('../middlewares/validar-campos.middleware');
const validadores = require('../middlewares/compras.validator');

function crearRutasCompras(dependencias = {}) {
  const repositorio = dependencias.repository || comprasRepository;
  const repositorioRoles = dependencias.rolesRepository || rolesRepository;
  const servicio = dependencias.service || crearServicioCompras(
    repositorio,
    dependencias.generadoresPdf
  );
  const controlador = crearControladorCompras(servicio);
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
    '/reportes/compras',
    autenticar,
    lecturaPermitida,
    validadores.validarReporteMensual,
    validarCampos,
    controlador.generarReporteMensual
  );
  router.get(
    '/compras',
    autenticar,
    lecturaPermitida,
    validadores.validarFiltros,
    validarCampos,
    controlador.listar
  );
  router.post(
    '/compras',
    autenticar,
    escrituraAdministrador,
    validadores.validarCrear,
    validarCampos,
    controlador.crear
  );
  router.get(
    '/compras/:id/pdf',
    autenticar,
    escrituraAdministrador,
    validadores.validarIdCompra,
    validarCampos,
    controlador.generarPdf
  );
  router.get(
    '/compras/:id',
    autenticar,
    lecturaPermitida,
    validadores.validarIdCompra,
    validarCampos,
    controlador.obtener
  );
  router.patch(
    '/compras/:id/anulacion',
    autenticar,
    escrituraAdministrador,
    validadores.validarAnular,
    validarCampos,
    controlador.anular
  );

  return router;
}

module.exports = crearRutasCompras();
module.exports.crearRutasCompras = crearRutasCompras;
