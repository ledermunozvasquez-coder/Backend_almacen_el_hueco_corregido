const { body, param, query } = require('express-validator');

function validarObjeto(campos) {
  return body().custom((valor) => (
    valor
    && typeof valor === 'object'
    && !Array.isArray(valor)
    && Object.keys(valor).every((campo) => campos.includes(campo))
  )).withMessage('La solicitud contiene campos no permitidos');
}

const validarIdCompra = [
  param('id').isInt({ min: 1 })
    .withMessage('El id de la compra debe ser un entero positivo'),
];

const validarFiltros = [
  query('page').optional().isInt({ min: 1 })
    .withMessage('La página debe ser un entero positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 })
    .withMessage('El límite debe estar entre 1 y 100'),
  query('estado').optional().isIn(['registrada', 'anulada'])
    .withMessage('El estado debe ser registrada o anulada'),
  query('q').optional().trim().isLength({ max: 100 })
    .withMessage('La búsqueda no puede superar 100 caracteres'),
  query('proveedor').optional().trim().isLength({ max: 100 })
    .withMessage('El filtro de proveedor no puede superar 100 caracteres'),
  query('desde').optional().isISO8601({ strict: true })
    .withMessage('La fecha desde debe tener formato ISO 8601'),
  query('hasta').optional().isISO8601({ strict: true })
    .withMessage('La fecha hasta debe tener formato ISO 8601'),
  query('hasta').optional().custom((hasta, { req }) => (
    !req.query.desde || new Date(hasta) >= new Date(req.query.desde)
  )).withMessage('La fecha hasta debe ser igual o posterior a desde'),
];

const validarCrear = [
  validarObjeto(['id_proveedor', 'metodo_pago', 'fecha_compra', 'productos']),
  body('id_proveedor').isInt({ min: 1 })
    .withMessage('El proveedor debe ser un entero positivo'),
  body('metodo_pago').isIn(['efectivo', 'transferencia', 'credito_proveedor'])
    .withMessage('El método de pago no es válido'),
  body('fecha_compra').isISO8601({ strict: true })
    .withMessage('La fecha de compra debe tener formato YYYY-MM-DD'),
  body('fecha_compra').custom((fecha) => (
    fecha <= new Date().toISOString().slice(0, 10)
  )).withMessage('La fecha de compra no puede ser futura'),
  body('productos').isArray({ min: 1 })
    .withMessage('La compra debe incluir al menos un producto'),
  body('productos').custom((productos) => (
    Array.isArray(productos)
    && productos.every((producto) => (
      producto
      && typeof producto === 'object'
      && !Array.isArray(producto)
      && Object.keys(producto).every((campo) => (
        ['id_producto', 'cantidad', 'costo_unitario'].includes(campo)
      ))
    ))
  )).withMessage('Cada detalle debe contener solo producto, cantidad y costo unitario'),
  body('productos.*.id_producto').isInt({ min: 1 })
    .withMessage('El id de producto debe ser un entero positivo'),
  body('productos.*.cantidad').isInt({ min: 1 })
    .withMessage('La cantidad debe ser un entero positivo'),
  body('productos.*.costo_unitario').isFloat({ min: 0 }).bail()
    .custom((costo) => Number(costo) > 0)
    .withMessage('El costo unitario debe ser mayor que cero'),
];

const validarAnular = [
  ...validarIdCompra,
  validarObjeto(['motivo']),
  body('motivo').trim().isLength({ min: 2, max: 200 })
    .withMessage('El motivo debe tener entre 2 y 200 caracteres'),
];

const validarReporteMensual = [
  query('mes').matches(/^\d{4}-(0[1-9]|1[0-2])$/)
    .withMessage('El mes debe tener formato YYYY-MM'),
  query('formato').equals('pdf')
    .withMessage('El formato disponible es pdf'),
];

module.exports = {
  validarIdCompra,
  validarFiltros,
  validarCrear,
  validarAnular,
  validarReporteMensual,
};
