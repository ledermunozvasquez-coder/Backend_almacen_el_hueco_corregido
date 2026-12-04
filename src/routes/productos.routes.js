const express = require('express');
const productosRepository = require('../repositories/productos.repository');
const inventarioRepository = require('../repositories/inventario.repository');
const rolesRepository = require('../repositories/roles.repository');
const { crearServicioProductos } = require('../services/productos.service');
const crearServicioInventario = require('../services/inventario.service');
const crearControladorProductos = require('../controllers/productos.controller');
const crearAutenticar = require('../middlewares/autenticar.middleware');
const crearRequerirPermiso = require('../middlewares/requerir-permiso.middleware');
const crearRequerirAdministrador = require('../middlewares/requerir-administrador.middleware');
const validarCampos = require('../middlewares/validar-campos.middleware');
const validadores = require('../middlewares/productos.validator');

function crearRutasProductos(dependencias = {}) {
  const repositorioProductos = dependencias.productosRepository || productosRepository;
  const repositorioInventario = dependencias.inventarioRepository || inventarioRepository;
  const repositorioRoles = dependencias.rolesRepository || rolesRepository;
  const servicioInventario = crearServicioInventario(repositorioInventario);
  const servicio = crearServicioProductos(
    repositorioProductos,
    dependencias.inventarioService || servicioInventario
  );
  const controlador = crearControladorProductos(servicio);
  const router = express.Router();
  const autenticar = crearAutenticar(dependencias.jwtSecret);
  const gestionarProductos = crearRequerirPermiso(
    repositorioRoles,
    'Gestionar Productos'
  );
  const gestionarInventario = crearRequerirAdministrador(
    repositorioRoles,
    'Gestionar Inventario'
  );
  const proteger = [autenticar, gestionarProductos];
  const protegerInventario = [autenticar, gestionarInventario];

  router.get(
    '/catalogo',
    validadores.validarCatalogo,
    validarCampos,
    controlador.catalogo
  );
  router.get(
    '/productos/sin-ventas',
    ...proteger,
    validadores.validarMeses,
    validarCampos,
    controlador.sugerirSinVentas
  );
  router.get(
    '/productos/existencias-bajas',
    ...protegerInventario,
    controlador.listarExistenciasBajas
  );
  router.get(
    '/productos',
    ...proteger,
    validadores.validarFiltros,
    validarCampos,
    controlador.listar
  );
  router.post(
    '/productos',
    ...proteger,
    validadores.validarCrear,
    validarCampos,
    controlador.crear
  );
  router.post(
    '/productos/:id/imagenes',
    autenticar,
    crearRequerirAdministrador(repositorioRoles, 'Gestionar Productos'),
    validadores.validarIdProducto,
    validarCampos,
    controlador.subirImagenes
  );
  router.put(
    '/productos/:id',
    ...proteger,
    validadores.validarActualizar,
    validarCampos,
    controlador.actualizar
  );
  router.patch(
    '/productos/:id/estado',
    ...proteger,
    validadores.validarCambioEstado,
    validarCampos,
    controlador.cambiarEstado
  );
  router.get(
    '/productos/:id/comportamiento',
    ...proteger,
    validadores.validarRangoFechas,
    validarCampos,
    controlador.comportamiento
  );
  router.delete(
    '/productos/:id',
    ...proteger,
    validadores.validarIdProducto,
    validarCampos,
    controlador.eliminar
  );
  router.post(
    '/productos/:id/ajustes',
    ...protegerInventario,
    validadores.validarAjuste,
    validarCampos,
    controlador.ajustarExistencias
  );
  router.get(
    '/productos/:id/movimientos',
    ...proteger,
    validadores.validarMovimientos,
    validarCampos,
    controlador.listarMovimientos
  );
  router.get(
    '/productos/:id',
    ...proteger,
    validadores.validarIdProducto,
    validarCampos,
    controlador.obtener
  );

  return router;
}

module.exports = crearRutasProductos();
module.exports.crearRutasProductos = crearRutasProductos;
