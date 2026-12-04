const { body, param, query } = require('express-validator');

const CAMPOS_PROVEEDOR = [
  'nit',
  'razon_social',
  'regimen',
  'ciudad',
  'ubicacion',
  'direccion',
  'nombre_contacto',
  'apellido_contacto',
  'tipo_documento_contacto',
  'documento_contacto',
  'correo',
  'telefono',
  'categoria_productos',
];

function validarObjeto(campos, permitirVacio = false) {
  return body().custom((valor) => (
    valor
    && typeof valor === 'object'
    && !Array.isArray(valor)
    && (permitirVacio || Object.keys(valor).length > 0)
    && Object.keys(valor).every((campo) => campos.includes(campo))
  )).withMessage('La solicitud contiene campos no permitidos o está vacía');
}

const validarIdProveedor = [
  param('id').isInt({ min: 1 })
    .withMessage('El id del proveedor debe ser un entero positivo'),
];

const validarCrear = [
  validarObjeto([...CAMPOS_PROVEEDOR, 'estado']),
  body('nit').trim().isLength({ min: 3, max: 15 })
    .withMessage('El NIT debe tener entre 3 y 15 caracteres'),
  body('razon_social').trim().isLength({ min: 2, max: 100 })
    .withMessage('La razón social debe tener entre 2 y 100 caracteres'),
  body('regimen').isIn(['responsable_iva', 'no_responsable_iva'])
    .withMessage('El régimen tributario no es válido'),
  body('ciudad').trim().isLength({ min: 2, max: 60 })
    .withMessage('La ciudad debe tener entre 2 y 60 caracteres'),
  body('ubicacion').trim().isLength({ min: 2, max: 100 })
    .withMessage('La ubicación debe tener entre 2 y 100 caracteres'),
  body('direccion').trim().isLength({ min: 2, max: 120 })
    .withMessage('La dirección debe tener entre 2 y 120 caracteres'),
  body('nombre_contacto').trim().isLength({ min: 2, max: 50 })
    .withMessage('El nombre del contacto debe tener entre 2 y 50 caracteres'),
  body('apellido_contacto').trim().isLength({ min: 2, max: 50 })
    .withMessage('El apellido del contacto debe tener entre 2 y 50 caracteres'),
  body('tipo_documento_contacto').isIn(['CC', 'CE'])
    .withMessage('El tipo de documento del contacto debe ser CC o CE'),
  body('documento_contacto').trim().isLength({ min: 5, max: 15 })
    .withMessage('El documento de contacto debe tener entre 5 y 15 caracteres'),
  body('correo').isEmail().isLength({ max: 100 })
    .withMessage('El correo debe ser válido y no superar 100 caracteres'),
  body('telefono').trim().isLength({ min: 5, max: 10 })
    .withMessage('El teléfono debe tener entre 5 y 10 caracteres'),
  body('categoria_productos').optional({ nullable: true }).trim().isLength({ max: 60 })
    .withMessage('La categoría de productos no puede superar 60 caracteres'),
  body('estado').optional().equals('activo')
    .withMessage('Un proveedor nuevo debe iniciar activo'),
];

const validarListar = [
  query('page').optional().isInt({ min: 1 })
    .withMessage('La página debe ser un entero positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 })
    .withMessage('El límite debe estar entre 1 y 100'),
  query('estado').optional().isIn(['activo', 'inactivo', '1', '0'])
    .withMessage('El estado debe ser activo o inactivo'),
  query('q').optional().trim().isLength({ max: 100 })
    .withMessage('La búsqueda no puede superar 100 caracteres'),
];

const validarActualizar = [
  ...validarIdProveedor,
  validarObjeto(CAMPOS_PROVEEDOR),
  body('nit').optional().trim().isLength({ min: 3, max: 15 })
    .withMessage('El NIT debe tener entre 3 y 15 caracteres'),
  body('razon_social').optional().trim().isLength({ min: 2, max: 100 })
    .withMessage('La razón social debe tener entre 2 y 100 caracteres'),
  body('regimen').optional().isIn(['responsable_iva', 'no_responsable_iva'])
    .withMessage('El régimen tributario no es válido'),
  body('ciudad').optional().trim().isLength({ min: 2, max: 60 }),
  body('ubicacion').optional().trim().isLength({ min: 2, max: 100 }),
  body('direccion').optional().trim().isLength({ min: 2, max: 120 }),
  body('nombre_contacto').optional().trim().isLength({ min: 2, max: 50 }),
  body('apellido_contacto').optional().trim().isLength({ min: 2, max: 50 }),
  body('tipo_documento_contacto').optional().isIn(['CC', 'CE']),
  body('documento_contacto').optional().trim().isLength({ min: 5, max: 15 }),
  body('correo').optional().isEmail().isLength({ max: 100 })
    .withMessage('El correo debe ser válido y no superar 100 caracteres'),
  body('telefono').optional().trim().isLength({ min: 5, max: 10 }),
  body('categoria_productos').optional({ nullable: true }).trim().isLength({ max: 60 }),
];

const validarCambiarEstado = [
  ...validarIdProveedor,
  validarObjeto(['estado']),
  body('estado').isIn(['activo', 'inactivo'])
    .withMessage('El estado debe ser activo o inactivo'),
];

module.exports = {
  validarIdProveedor,
  validarCrear,
  validarListar,
  validarActualizar,
  validarCambiarEstado,
};
