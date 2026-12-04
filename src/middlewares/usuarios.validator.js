const { body, param, query } = require('express-validator');

const TIPOS_DOCUMENTO = ['CC', 'CE', 'NIT', 'PAS'];
const CAMPOS_ADMIN = [
  'nombre',
  'segundo_nombre',
  'apellido',
  'segundo_apellido',
  'tipo_documento',
  'documento',
  'correo',
  'celular',
  'direccion',
  'contrasena',
  'id_rol',
  'estado',
  'autorizacion_datos',
];
const CAMPOS_CREACION = CAMPOS_ADMIN.filter((campo) => campo !== 'estado');
const CAMPOS_PERFIL = [
  'nombre',
  'segundo_nombre',
  'apellido',
  'segundo_apellido',
  'correo',
  'celular',
  'direccion',
  'contrasena',
  'tipo_documento',
  'documento',
  'ubicacion',
  'id_rol',
  'rol',
];

function validarCamposPermitidos(campos) {
  return body().custom((valor) => (
    valor
    && typeof valor === 'object'
    && !Array.isArray(valor)
    && Object.keys(valor).every((campo) => campos.includes(campo))
  )).withMessage('La solicitud contiene campos no permitidos');
}

function validarNombre(campo, obligatorio = false) {
  const validador = obligatorio ? body(campo) : body(campo).optional();
  return validador.trim().isLength({ min: 2, max: 45 })
    .withMessage(`${campo} debe tener entre 2 y 45 caracteres`);
}

function validarCorreo(obligatorio = false) {
  const validador = obligatorio ? body('correo') : body('correo').optional();
  return validador.trim().isEmail().isLength({ max: 100 })
    .withMessage('El correo debe ser válido y tener máximo 100 caracteres');
}

function validarContrasena(obligatoria = false) {
  const validador = obligatoria
    ? body('contrasena')
    : body('contrasena').optional();
  return validador.isLength({ min: 8, max: 72 })
    .matches(/(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9])/)
    .custom((valor) => (
      typeof valor === 'string' && Buffer.byteLength(valor, 'utf8') <= 72
    ))
    .withMessage(
      'La contraseña debe tener 8 caracteres, mayúscula, minúscula y signo de puntuación; máximo 72 bytes'
    );
}

const validarIdUsuario = [
  param('id').isInt({ min: 1 }).withMessage('El id debe ser un entero positivo'),
];

const validarFiltros = [
  query('page').optional().isInt({ min: 1 })
    .withMessage('La página debe ser un entero positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 })
    .withMessage('El límite debe estar entre 1 y 100'),
  query('rol').optional().isInt({ min: 1 })
    .withMessage('El rol debe ser un entero positivo'),
  query('estado').optional().isIn(['activo', 'inactivo', '1', '0'])
    .withMessage('El estado debe ser activo o inactivo'),
  query('q').optional().trim().isLength({ max: 100 })
    .withMessage('La búsqueda no puede superar 100 caracteres'),
];

const validarCrear = [
  validarCamposPermitidos(CAMPOS_CREACION),
  validarNombre('nombre', true),
  validarNombre('apellido', true),
  body('segundo_nombre').optional({ nullable: true }).trim().isLength({ max: 45 })
    .withMessage('El segundo nombre no puede superar 45 caracteres'),
  body('segundo_apellido').optional({ nullable: true }).trim().isLength({ max: 45 })
    .withMessage('El segundo apellido no puede superar 45 caracteres'),
  body('tipo_documento').isIn(TIPOS_DOCUMENTO)
    .withMessage('El tipo de documento no es válido'),
  body('documento').trim().isLength({ min: 5, max: 15 })
    .withMessage('El documento debe tener entre 5 y 15 caracteres'),
  validarCorreo(true),
  body('celular').matches(/^\d{10}$/)
    .withMessage('El celular debe contener 10 dígitos'),
  body('direccion').trim().isLength({ min: 2, max: 100 })
    .withMessage('La dirección debe tener entre 2 y 100 caracteres'),
  validarContrasena(true),
  body('id_rol').isInt({ min: 1 }).withMessage('El id_rol debe ser positivo'),
  body('autorizacion_datos').optional().isBoolean()
    .withMessage('autorizacion_datos debe ser booleano'),
];

const validarActualizar = [
  ...validarIdUsuario,
  validarCamposPermitidos(CAMPOS_ADMIN),
  body().custom((valor) => Object.keys(valor || {}).length > 0)
    .withMessage('Indique al menos un campo para actualizar'),
  validarNombre('nombre'),
  validarNombre('apellido'),
  body('segundo_nombre').optional({ nullable: true }).trim().isLength({ max: 45 })
    .withMessage('El segundo nombre no puede superar 45 caracteres'),
  body('segundo_apellido').optional({ nullable: true }).trim().isLength({ max: 45 })
    .withMessage('El segundo apellido no puede superar 45 caracteres'),
  body('tipo_documento').optional().isIn(TIPOS_DOCUMENTO)
    .withMessage('El tipo de documento no es válido'),
  body('documento').optional().trim().isLength({ min: 5, max: 15 })
    .withMessage('El documento debe tener entre 5 y 15 caracteres'),
  validarCorreo(),
  body('celular').optional().matches(/^\d{10}$/)
    .withMessage('El celular debe contener 10 dígitos'),
  body('direccion').optional().trim().isLength({ min: 2, max: 100 })
    .withMessage('La dirección debe tener entre 2 y 100 caracteres'),
  validarContrasena(),
  body('id_rol').optional().isInt({ min: 1 })
    .withMessage('El id_rol debe ser positivo'),
  body('estado').optional().isIn(['activo', 'inactivo'])
    .withMessage('El estado debe ser activo o inactivo'),
  body('autorizacion_datos').optional().isBoolean()
    .withMessage('autorizacion_datos debe ser booleano'),
];

const validarCambioEstado = [
  ...validarIdUsuario,
  body('estado').isIn(['activo', 'inactivo'])
    .withMessage('El estado debe ser activo o inactivo'),
];

const validarPerfil = [
  validarCamposPermitidos(CAMPOS_PERFIL),
  body().custom((valor) => Object.keys(valor || {}).length > 0)
    .withMessage('Indique al menos un campo para actualizar'),
  validarNombre('nombre'),
  validarNombre('apellido'),
  body('segundo_nombre').optional({ nullable: true }).trim().isLength({ max: 45 })
    .withMessage('El segundo nombre no puede superar 45 caracteres'),
  body('segundo_apellido').optional({ nullable: true }).trim().isLength({ max: 45 })
    .withMessage('El segundo apellido no puede superar 45 caracteres'),
  validarCorreo(),
  body('celular').optional().matches(/^\d{10}$/)
    .withMessage('El celular debe contener 10 dígitos'),
  body('direccion').optional().trim().isLength({ min: 2, max: 100 })
    .withMessage('La dirección debe tener entre 2 y 100 caracteres'),
  validarContrasena(),
];

const validarReporte = [
  query('rol').optional().isInt({ min: 1 })
    .withMessage('El rol debe ser un entero positivo'),
  query('estado').optional().isIn(['activo', 'inactivo', '1', '0'])
    .withMessage('El estado debe ser activo o inactivo'),
  query('formato').isIn(['pdf', 'excel'])
    .withMessage('El formato debe ser pdf o excel'),
];

module.exports = {
  validarIdUsuario,
  validarFiltros,
  validarCrear,
  validarActualizar,
  validarCambioEstado,
  validarPerfil,
  validarReporte,
};
