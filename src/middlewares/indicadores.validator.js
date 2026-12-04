const { query } = require('express-validator');

const PERIODO_REGEX = /^(\d{4}-(0[1-9]|1[0-2])|\d{4}-W(0[1-9]|[1-4]\d|5[0-3])|\d{4}-Q[1-4]|\d{4})$/;

const validarComparativo = [
  query('periodos')
    .custom((valor) => {
      if (typeof valor !== 'string') return false;
      const periodos = valor.split(',').map((item) => item.trim());
      return periodos.length >= 2
        && periodos.every((periodo) => PERIODO_REGEX.test(periodo));
    })
    .withMessage('Indique al menos dos periodos válidos separados por coma'),
  query('vendedor').optional().isInt({ min: 1 })
    .withMessage('El vendedor debe ser un identificador positivo'),
];

const validarRango = [
  query('desde').isISO8601({ strict: true })
    .withMessage('La fecha desde es obligatoria y debe tener formato ISO 8601'),
  query('hasta').isISO8601({ strict: true })
    .withMessage('La fecha hasta es obligatoria y debe tener formato ISO 8601'),
  query('hasta').custom((hasta, { req }) => (
    !req.query.desde || new Date(hasta) >= new Date(req.query.desde)
  )).withMessage('La fecha hasta debe ser igual o posterior a desde'),
];

const validarPareto = [
  ...validarRango,
  query('vendedor').optional().isInt({ min: 1 })
    .withMessage('El vendedor debe ser un identificador positivo'),
  query('formato').optional().isIn(['pdf'])
    .withMessage('El formato disponible es pdf'),
];

const validarComprasGanancias = [
  query('mes').matches(/^\d{4}-(0[1-9]|1[0-2])$/)
    .withMessage('El mes debe tener formato YYYY-MM'),
];

module.exports = {
  validarComparativo,
  validarPareto,
  validarRango,
  validarComprasGanancias,
};
