const { body, param, query } = require('express-validator');

const validarPaginacion = [
  query('page').optional().isInt({ min: 1 }).withMessage('La página debe ser un entero positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 })
    .withMessage('El límite debe estar entre 1 y 100'),
  query('q').optional().trim().isLength({ max: 100 })
    .withMessage('La búsqueda no puede superar 100 caracteres'),
];

const validarIdRol = [
  param('id').isInt({ min: 1 }).withMessage('El id del rol debe ser un entero positivo'),
];

const validarCrearRol = [
  body('nombre').trim().isLength({ min: 3, max: 40 })
    .withMessage('El nombre del rol debe tener entre 3 y 40 caracteres'),
  body('descripcion').trim().isLength({ min: 5, max: 150 })
    .withMessage('La descripción debe tener entre 5 y 150 caracteres'),
  body('permisos').isArray({ min: 1 })
    .withMessage('Debe asociar al menos un permiso'),
  body('permisos.*').isInt({ min: 1 })
    .withMessage('Cada permiso debe ser un id entero positivo'),
];

const validarActualizarRol = [
  ...validarIdRol,
  body().custom((valor) => (
    valor
    && typeof valor === 'object'
    && !Array.isArray(valor)
    && Object.keys(valor).length > 0
    && Object.keys(valor).every((campo) => ['nombre', 'descripcion'].includes(campo))
  )).withMessage('Indique nombre o descripción, sin campos adicionales'),
  body('nombre').optional().trim().isLength({ min: 3, max: 40 })
    .withMessage('El nombre del rol debe tener entre 3 y 40 caracteres'),
  body('descripcion').optional().trim().isLength({ min: 5, max: 150 })
    .withMessage('La descripción debe tener entre 5 y 150 caracteres'),
];

const validarCambiarEstado = [
  ...validarIdRol,
  body('estado').isIn(['activo', 'inactivo'])
    .withMessage('El estado debe ser activo o inactivo'),
];

const validarAsociarPermisos = [
  ...validarIdRol,
  body('permisos').isArray({ min: 1 })
    .withMessage('Debe indicar al menos un permiso'),
  body('permisos.*').isInt({ min: 1 })
    .withMessage('Cada permiso debe ser un id entero positivo'),
];

const validarListarPermisosDeRol = [
  ...validarIdRol,
  ...validarPaginacion,
];

const validarRetirarPermiso = [
  ...validarIdRol,
  param('idPermiso').isInt({ min: 1 })
    .withMessage('El id del permiso debe ser un entero positivo'),
];

module.exports = {
  validarPaginacion,
  validarIdRol,
  validarCrearRol,
  validarActualizarRol,
  validarCambiarEstado,
  validarAsociarPermisos,
  validarListarPermisosDeRol,
  validarRetirarPermiso,
};
