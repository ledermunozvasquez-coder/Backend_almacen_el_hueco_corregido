const { body, param, query } = require('express-validator');

function validarObjeto(campos, permitirVacio = false) {
  return body().custom((valor) => (
    valor
    && typeof valor === 'object'
    && !Array.isArray(valor)
    && (permitirVacio || Object.keys(valor).length > 0)
    && Object.keys(valor).every((campo) => campos.includes(campo))
  )).withMessage('La solicitud contiene campos no permitidos o está vacía');
}

const validarIdCliente = [
  param('id').isInt({ min: 1 })
    .withMessage('El id del cliente debe ser un entero positivo'),
];

const validarListar = [
  query('page').optional().isInt({ min: 1 })
    .withMessage('La página debe ser un entero positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 })
    .withMessage('El límite debe estar entre 1 y 100'),
  query('tipo').optional().isIn(['mayorista', 'detal'])
    .withMessage('El tipo debe ser mayorista o detal'),
  query('estado').optional().isIn(['activo', 'inactivo'])
    .withMessage('El estado debe ser activo o inactivo'),
  query('q').optional().trim().isLength({ max: 100 })
    .withMessage('La búsqueda no puede superar 100 caracteres'),
];

const validarCrear = [
  validarObjeto([
    'tipo_cliente',
    'nit',
    'razon_social',
    'nombre_contacto',
    'apellido',
    'tipo_documento',
    'numero_documento',
    'correo',
    'telefono',
    'direccion',
    'ciudad',
    'id_vendedor_asignado',
    'acepta_tratamiento_datos',
  ]),
  body('tipo_cliente').isIn(['mayorista', 'detal'])
    .withMessage('El tipo debe ser mayorista o detal'),
  body('nit').optional({ nullable: true }).trim().isLength({ min: 3, max: 15 })
    .withMessage('El NIT debe tener entre 3 y 15 caracteres'),
  body('razon_social').optional({ nullable: true }).trim().isLength({ min: 2, max: 100 })
    .withMessage('La razón social debe tener entre 2 y 100 caracteres'),
  body('nombre_contacto').trim().isLength({ min: 2, max: 50 })
    .withMessage('El nombre del contacto debe tener entre 2 y 50 caracteres'),
  body('apellido').trim().isLength({ min: 2, max: 50 })
    .withMessage('El apellido debe tener entre 2 y 50 caracteres'),
  body('tipo_documento').trim().isLength({ min: 2, max: 45 })
    .withMessage('El tipo de documento es obligatorio'),
  body('numero_documento').trim().isLength({ min: 3, max: 45 })
    .withMessage('El documento debe tener entre 3 y 45 caracteres'),
  body('correo').optional({ nullable: true }).isEmail().isLength({ max: 100 })
    .withMessage('El correo debe ser válido y no superar 100 caracteres'),
  body('telefono').trim().matches(/^\d{10}$/)
    .withMessage('El teléfono debe contener 10 dígitos'),
  body('direccion').trim().isLength({ min: 2, max: 120 })
    .withMessage('La dirección debe tener entre 2 y 120 caracteres'),
  body('ciudad').trim().isLength({ min: 2, max: 60 })
    .withMessage('La ciudad debe tener entre 2 y 60 caracteres'),
  body('id_vendedor_asignado').optional({ nullable: true }).isInt({ min: 1 })
    .withMessage('El vendedor asignado debe ser un id positivo'),
  body('acepta_tratamiento_datos').custom((valor) => valor === true)
    .withMessage('Se requiere aceptar el tratamiento de datos personales'),
];

const validarActualizar = [
  ...validarIdCliente,
  validarObjeto([
    'tipo_documento',
    'documento',
    'nombre_registrado',
    'segundo_nombre',
    'primer_apellido',
    'segundo_apellido',
    'telefono',
    'correo',
    'tipo_cliente',
    'nit',
    'razon_social',
    'nombre_contacto',
    'apellido',
    'direccion',
    'ciudad',
    'id_vendedor_asignado',
    'acepta_tratamiento_datos',
  ]),
  body('tipo_documento').optional().trim().isLength({ min: 2, max: 45 })
    .withMessage('El tipo de documento no es válido'),
  body('documento').optional().trim().isLength({ min: 3, max: 45 })
    .withMessage('El documento debe tener entre 3 y 45 caracteres'),
  body('nombre_registrado').optional().trim().isLength({ min: 2, max: 45 })
    .withMessage('El nombre registrado debe tener entre 2 y 45 caracteres'),
  body('segundo_nombre').optional({ nullable: true }).trim().isLength({ max: 45 }),
  body('primer_apellido').optional({ nullable: true }).trim().isLength({ max: 45 }),
  body('segundo_apellido').optional({ nullable: true }).trim().isLength({ max: 45 }),
  body('telefono').optional().trim().isLength({ min: 1, max: 45 }),
  body('correo').optional({ nullable: true }).isEmail().isLength({ max: 100 })
    .withMessage('El correo debe ser válido y no superar 100 caracteres'),
  body('tipo_cliente').optional().isIn(['mayorista', 'detal'])
    .withMessage('El tipo debe ser mayorista o detal'),
  body('nit').optional({ nullable: true }).trim().isLength({ max: 45 }),
  body('razon_social').optional({ nullable: true }).trim().isLength({ max: 100 }),
  body('nombre_contacto').optional().trim().isLength({ min: 2, max: 50 }),
  body('apellido').optional().trim().isLength({ min: 2, max: 50 }),
  body('direccion').optional().trim().isLength({ max: 120 }),
  body('ciudad').optional().trim().isLength({ max: 60 }),
  body('id_vendedor_asignado').optional({ nullable: true }).isInt({ min: 1 }),
  body('acepta_tratamiento_datos').optional().isBoolean(),
];

const validarCambioEstado = [
  ...validarIdCliente,
  validarObjeto(['estado', 'confirmar_pedidos_pendientes']),
  body('estado').isIn(['activo', 'inactivo'])
    .withMessage('El estado debe ser activo o inactivo'),
  body('confirmar_pedidos_pendientes').optional().isBoolean()
    .withMessage('La confirmación debe ser booleana'),
];

module.exports = {
  validarIdCliente,
  validarListar,
  validarCrear,
  validarActualizar,
  validarCambioEstado,
};
