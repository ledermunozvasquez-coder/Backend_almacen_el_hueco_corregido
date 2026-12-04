const { body } = require('express-validator');

const TIPOS_DOCUMENTO = ['CC', 'CE', 'NIT', 'PAS'];

function validarContrasena(campo) {
  return body(campo)
    .isLength({ min: 8, max: 72 })
    .matches(/(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9])/)
    .custom((valor) => (
      typeof valor === 'string' && Buffer.byteLength(valor, 'utf8') <= 72
    ))
    .withMessage(
      'La contraseña debe tener 8 caracteres, mayúscula, minúscula y signo de puntuación; máximo 72 bytes'
    );
}

const validarInicioSesion = [
  body('correo').trim().isEmail().isLength({ max: 100 })
    .withMessage('El correo debe ser válido'),
  body('contrasena').isString().notEmpty()
    .withMessage('La contraseña es obligatoria'),
];

const validarRecuperacion = [
  body('correo').trim().isEmail().isLength({ max: 100 })
    .withMessage('El correo debe ser válido'),
];

const validarRestablecimiento = [
  body('token').isString().trim().notEmpty()
    .withMessage('El token de recuperación es obligatorio'),
  validarContrasena('contrasena'),
  body('confirmar_contrasena').custom((valor, { req }) => (
    valor === req.body.contrasena
  )).withMessage('La confirmación debe coincidir con la contraseña'),
];

const validarRegistro = [
  body('nombre').trim().isLength({ min: 2, max: 45 })
    .withMessage('El nombre debe tener entre 2 y 45 caracteres'),
  body('apellido').trim().isLength({ min: 2, max: 45 })
    .withMessage('El apellido debe tener entre 2 y 45 caracteres'),
  body('tipo_documento').isIn(TIPOS_DOCUMENTO)
    .withMessage('El tipo de documento no es válido'),
  body('documento').trim().isLength({ min: 5, max: 15 })
    .withMessage('El documento debe tener entre 5 y 15 caracteres'),
  body('correo').trim().isEmail().isLength({ max: 100 })
    .withMessage('El correo debe ser válido'),
  body('celular').matches(/^\d{10}$/)
    .withMessage('El celular debe contener 10 dígitos'),
  body('direccion').trim().isLength({ min: 2, max: 100 })
    .withMessage('La dirección debe tener entre 2 y 100 caracteres'),
  body('ciudad').trim().isLength({ min: 2, max: 100 })
    .withMessage('La ciudad debe tener entre 2 y 100 caracteres'),
  validarContrasena('contrasena'),
  body('confirmar_contrasena').custom((valor, { req }) => (
    valor === req.body.contrasena
  )).withMessage('La confirmación debe coincidir con la contraseña'),
  body('autorizacion_datos').isBoolean()
    .custom((valor) => valor === true || valor === 'true')
    .withMessage('Se requiere autorización para el tratamiento de datos'),
];

module.exports = {
  validarInicioSesion,
  validarRecuperacion,
  validarRestablecimiento,
  validarRegistro,
};
