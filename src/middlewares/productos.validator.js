const { body, param, query } = require('express-validator');

const validarIdProducto = [
  param('id').isInt({ min: 1 })
    .withMessage('El id del producto debe ser un entero positivo'),
];

const validarFiltros = [
  query('page').optional().isInt({ min: 1 })
    .withMessage('La página debe ser un entero positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 })
    .withMessage('El límite debe estar entre 1 y 100'),
  query('categoria').optional().isInt({ min: 1 })
    .withMessage('La categoría debe ser un entero positivo'),
  query('estado').optional().isIn(['activo', 'inactivo', '1', '0'])
    .withMessage('El estado debe ser activo o inactivo'),
  query('q').optional().trim().isLength({ max: 100 })
    .withMessage('La búsqueda no puede superar 100 caracteres'),
];

const validarCatalogo = [
  query('categoria').optional().isInt({ min: 1 })
    .withMessage('La categoría debe ser un entero positivo'),
  query('talla').optional().trim().isLength({ max: 10 })
    .withMessage('La talla no puede superar 10 caracteres'),
  query('color').optional().trim().isLength({ max: 30 })
    .withMessage('El color no puede superar 30 caracteres'),
  query('q').optional().trim().isLength({ max: 100 })
    .withMessage('La búsqueda no puede superar 100 caracteres'),
];

function validarCamposPermitidos(campos, permitirVacio = false) {
  return body().custom((valor) => (
    valor
    && typeof valor === 'object'
    && !Array.isArray(valor)
    && (permitirVacio || Object.keys(valor).length > 0)
    && Object.keys(valor).every((campo) => campos.includes(campo))
  )).withMessage('La solicitud contiene campos no permitidos o está vacía');
}

const validarCrear = [
  validarCamposPermitidos([
    'codigo',
    'referencia',
    'nombre',
    'descripcion',
    'id_categoria',
    'talla',
    'color',
    'costo',
    'existencia_inicial',
    'stock_minimo',
    'estado',
  ]),
  body('codigo').trim().isLength({ min: 1, max: 20 })
    .withMessage('El código es obligatorio y no puede superar 20 caracteres'),
  body('nombre').trim().isLength({ min: 2, max: 100 })
    .withMessage('El nombre debe tener entre 2 y 100 caracteres'),
  body('descripcion').optional({ nullable: true }).trim().isLength({ max: 300 })
    .withMessage('La descripción no puede superar 300 caracteres'),
  body('id_categoria').isInt({ min: 1 })
    .withMessage('La categoría debe ser un entero positivo'),
  body('talla').trim().isLength({ min: 1, max: 10 })
    .withMessage('La talla es obligatoria y no puede superar 10 caracteres'),
  body('color').trim().isLength({ min: 1, max: 30 })
    .withMessage('El color es obligatorio y no puede superar 30 caracteres'),
  body('costo').isFloat({ min: 0 })
    .withMessage('El costo debe ser un número no negativo'),
  body('existencia_inicial').isInt({ min: 0 })
    .withMessage('La existencia inicial debe ser un entero no negativo'),
  body('stock_minimo').isInt({ min: 0 })
    .withMessage('El stock mínimo debe ser un entero no negativo'),
];

const validarActualizar = [
  ...validarIdProducto,
  validarCamposPermitidos([
    'codigo',
    'referencia',
    'nombre',
    'descripcion',
    'id_categoria',
    'talla',
    'color',
    'costo',
    'precio_mayorista',
    'precio_detal',
  ]),
  body('codigo').optional().trim().isLength({ min: 1, max: 20 })
    .withMessage('El código no puede superar 20 caracteres'),
  body('referencia').optional().trim().isLength({ max: 40 })
    .withMessage('La referencia no puede superar 40 caracteres'),
  body('nombre').optional().trim().isLength({ min: 2, max: 100 })
    .withMessage('El nombre debe tener entre 2 y 100 caracteres'),
  body('descripcion').optional({ nullable: true }).trim().isLength({ max: 300 })
    .withMessage('La descripción no puede superar 300 caracteres'),
  body('id_categoria').optional().isInt({ min: 1 })
    .withMessage('La categoría debe ser un entero positivo'),
  body('talla').optional().trim().isLength({ min: 1, max: 10 })
    .withMessage('La talla no puede superar 10 caracteres'),
  body('color').optional().trim().isLength({ min: 1, max: 30 })
    .withMessage('El color no puede superar 30 caracteres'),
  body('costo').optional().isFloat({ min: 0 })
    .withMessage('El costo debe ser un número no negativo'),
  body('precio_mayorista').optional().isFloat({ min: 0 })
    .withMessage('El precio mayorista debe ser un número no negativo'),
  body('precio_detal').optional().isFloat({ min: 0 })
    .withMessage('El precio detal debe ser un número no negativo'),
];

const validarCambioEstado = [
  ...validarIdProducto,
  body('estado').isIn(['activo', 'inactivo'])
    .withMessage('El estado debe ser activo o inactivo'),
  body('motivo').trim().isLength({ min: 2, max: 150 })
    .withMessage('El motivo debe tener entre 2 y 150 caracteres'),
];

const validarAjuste = [
  ...validarIdProducto,
  body('cantidad_fisica').isInt({ min: 0 })
    .withMessage('La cantidad física debe ser un entero no negativo'),
  body('motivo').trim().isLength({ min: 2, max: 100 })
    .withMessage('El motivo debe tener entre 2 y 100 caracteres'),
];

const validarRangoFechas = [
  ...validarIdProducto,
  query('desde').isISO8601({ strict: true })
    .withMessage('La fecha desde debe tener formato ISO 8601'),
  query('hasta').isISO8601({ strict: true })
    .withMessage('La fecha hasta debe tener formato ISO 8601'),
  query('hasta').custom((hasta, { req }) => (
    new Date(hasta) >= new Date(req.query.desde)
  )).withMessage('La fecha hasta debe ser igual o posterior a desde'),
  query('page').optional().isInt({ min: 1 })
    .withMessage('La página debe ser un entero positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 })
    .withMessage('El límite debe estar entre 1 y 100'),
];

const validarMeses = [
  query('meses').optional().isInt({ min: 1, max: 60 })
    .withMessage('Los meses deben estar entre 1 y 60'),
];

const validarMovimientos = [
  ...validarIdProducto,
  query('page').optional().isInt({ min: 1 })
    .withMessage('La página debe ser un entero positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 })
    .withMessage('El límite debe estar entre 1 y 100'),
  query('desde').optional().isISO8601({ strict: true })
    .withMessage('La fecha desde debe tener formato ISO 8601'),
  query('hasta').optional().isISO8601({ strict: true })
    .withMessage('La fecha hasta debe tener formato ISO 8601'),
  query('hasta').optional().custom((hasta, { req }) => (
    !req.query.desde || new Date(hasta) >= new Date(req.query.desde)
  )).withMessage('La fecha hasta debe ser igual o posterior a desde'),
];

module.exports = {
  validarIdProducto,
  validarFiltros,
  validarCatalogo,
  validarCrear,
  validarActualizar,
  validarCambioEstado,
  validarAjuste,
  validarRangoFechas,
  validarMeses,
  validarMovimientos,
};
