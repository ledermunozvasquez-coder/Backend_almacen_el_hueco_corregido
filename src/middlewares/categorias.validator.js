const { body, param, query } = require('express-validator');

const validarIdCategoria = [
  param('id').isInt({ min: 1 })
    .withMessage('El id de la categoría debe ser un entero positivo'),
];

const validarPaginacion = [
  query('page').optional().isInt({ min: 1 })
    .withMessage('La página debe ser un entero positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 })
    .withMessage('El límite debe estar entre 1 y 100'),
  query('estado').optional().isIn(['activa', 'inactiva', 'activo', 'inactivo', '1', '0'])
    .withMessage('El estado debe ser activa o inactiva'),
  query('q').optional().trim().isLength({ max: 100 })
    .withMessage('La búsqueda no puede superar 100 caracteres'),
];

const validarCrear = [
  body().custom((valor) => (
    valor
    && typeof valor === 'object'
    && !Array.isArray(valor)
    && Object.keys(valor).every((campo) => [
      'nombre',
      'descripcion',
      'id_categoria_padre',
    ].includes(campo))
  )).withMessage('La solicitud contiene campos no permitidos'),
  body('nombre').trim().isLength({ min: 2, max: 45 })
    .withMessage('El nombre debe tener entre 2 y 45 caracteres según schema.sql'),
  body('descripcion').trim().isLength({ min: 1, max: 100 })
    .withMessage('La descripción debe tener entre 1 y 100 caracteres según schema.sql'),
  body('id_categoria_padre').optional({ nullable: true }).isInt({ min: 1 })
    .withMessage('El id de la categoría padre debe ser positivo'),
];

const validarActualizacion = [
  ...validarIdCategoria,
  body().custom((valor) => (
    valor
    && typeof valor === 'object'
    && !Array.isArray(valor)
    && Object.keys(valor).length > 0
    && Object.keys(valor).every((campo) => ['nombre', 'descripcion'].includes(campo))
  )).withMessage('Indique nombre o descripción para actualizar'),
  body('nombre').optional().trim().isLength({ min: 2, max: 45 })
    .withMessage('El nombre debe tener entre 2 y 45 caracteres según schema.sql'),
  body('descripcion').optional({ nullable: true }).trim().isLength({ max: 100 })
    .withMessage('La descripción no puede superar 100 caracteres según schema.sql'),
];

const validarCambioEstado = [
  ...validarIdCategoria,
  body('estado').isIn(['activa', 'inactiva'])
    .withMessage('El estado debe ser activa o inactiva'),
];

const validarIdHistorial = [
  ...validarIdCategoria,
  param('idHistorial').isInt({ min: 1 })
    .withMessage('El id del historial debe ser un entero positivo'),
];

module.exports = {
  validarIdCategoria,
  validarPaginacion,
  validarCrear,
  validarActualizacion,
  validarCambioEstado,
  validarIdHistorial,
};
