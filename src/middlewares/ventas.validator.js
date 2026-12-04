const { body, param, query } = require('express-validator');

function validarObjeto(campos) {
  return body().custom((valor) => (
    valor
    && typeof valor === 'object'
    && !Array.isArray(valor)
    && Object.keys(valor).every((campo) => campos.includes(campo))
  )).withMessage('La solicitud contiene campos no permitidos');
}

const validarIdVenta = [
  param('id').isInt({ min: 1 })
    .withMessage('El id de la venta debe ser un entero positivo'),
];

const validarListado = [
  query('page').optional().isInt({ min: 1 })
    .withMessage('La página debe ser un entero positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 })
    .withMessage('El límite debe estar entre 1 y 100'),
  query('q').optional().trim().isLength({ max: 100 })
    .withMessage('La búsqueda no puede superar 100 caracteres'),
  query('cliente').optional().trim().isLength({ max: 100 })
    .withMessage('El filtro de cliente no puede superar 100 caracteres'),
  query('estado').optional().isIn(['EN_PROCESO', 'ACTIVA', 'ANULADA'])
    .withMessage('El estado debe ser EN_PROCESO, ACTIVA o ANULADA'),
  query('desde').optional().isISO8601({ strict: true })
    .withMessage('La fecha desde debe tener formato ISO 8601'),
  query('hasta').optional().isISO8601({ strict: true })
    .withMessage('La fecha hasta debe tener formato ISO 8601'),
  query('fecha').optional().isISO8601({ strict: true })
    .withMessage('La fecha debe tener formato ISO 8601'),
  query('hasta').optional().custom((hasta, { req }) => (
    !req.query.desde || new Date(hasta) >= new Date(req.query.desde)
  )).withMessage('La fecha hasta debe ser igual o posterior a desde'),
];

const validarReporte = [
  query('formato').isIn(['pdf', 'xlsx'])
    .withMessage('El formato debe ser pdf o xlsx'),
  query('desde').isISO8601({ strict: true })
    .withMessage('La fecha desde es obligatoria y debe tener formato ISO 8601'),
  query('hasta').isISO8601({ strict: true })
    .withMessage('La fecha hasta es obligatoria y debe tener formato ISO 8601'),
  query('hasta').custom((hasta, { req }) => (
    !req.query.desde || new Date(hasta) >= new Date(req.query.desde)
  )).withMessage('La fecha hasta debe ser igual o posterior a desde'),
  query('cliente').optional().trim().isLength({ max: 100 })
    .withMessage('El filtro de cliente no puede superar 100 caracteres'),
  query('estado').optional().isIn(['ACTIVA', 'ANULADA'])
    .withMessage('El reporte solo admite ventas ACTIVA o ANULADA'),
  query('campos').optional().trim().isLength({ max: 300 })
    .withMessage('La selección de campos no puede superar 300 caracteres'),
];

const validarCrear = [
  validarObjeto(['id_cliente', 'metodo_pago', 'productos']),
  body('id_cliente').isInt({ min: 1 })
    .withMessage('El cliente debe ser un entero positivo'),
  body('metodo_pago').isIn(['efectivo', 'transferencia'])
    .withMessage('El método de pago debe ser efectivo o transferencia'),
  body('productos').isArray({ min: 1 })
    .withMessage('La venta debe incluir al menos un producto'),
  body('productos').custom((productos) => (
    Array.isArray(productos)
    && productos.every((producto) => (
      producto
      && typeof producto === 'object'
      && !Array.isArray(producto)
      && Object.keys(producto).every((campo) => ['id_producto', 'cantidad'].includes(campo))
    ))
  )).withMessage('Cada detalle debe contener solo producto y cantidad'),
  body('productos.*.id_producto').isInt({ min: 1 })
    .withMessage('El id del producto debe ser un entero positivo'),
  body('productos.*.cantidad').isInt({ min: 1 })
    .withMessage('La cantidad debe ser un entero positivo'),
];

const validarAgregarProducto = [
  ...validarIdVenta,
  validarObjeto(['id_producto', 'cantidad']),
  body('id_producto').isInt({ min: 1 })
    .withMessage('El id del producto debe ser un entero positivo'),
  body('cantidad').isInt({ min: 1 })
    .withMessage('La cantidad debe ser un entero positivo'),
];

const validarQuitarProducto = [
  ...validarIdVenta,
  param('idProducto').isInt({ min: 1 })
    .withMessage('El id del producto debe ser un entero positivo'),
];

const validarAnular = [
  ...validarIdVenta,
  validarObjeto(['motivo', 'confirmar']),
  body('motivo').trim().isLength({ min: 2, max: 200 })
    .withMessage('El motivo debe tener entre 2 y 200 caracteres'),
  body('confirmar').equals('true')
    .withMessage('Debe confirmar la anulación'),
];

const validarIdPedido = [
  param('id').isInt({ min: 1 })
    .withMessage('El id del pedido debe ser un entero positivo'),
];

module.exports = {
  validarIdVenta,
  validarListado,
  validarReporte,
  validarCrear,
  validarAgregarProducto,
  validarQuitarProducto,
  validarAnular,
  validarIdPedido,
};
