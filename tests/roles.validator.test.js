const test = require('node:test');
const assert = require('node:assert/strict');
const { validationResult } = require('express-validator');
const validadores = require('../src/middlewares/roles.validator');

async function validar(cadenas, req) {
  for (const cadena of cadenas) {
    await cadena.run(req);
  }
  return validationResult(req).array();
}

test('validarCrearRol acepta los campos requeridos y un permiso', async () => {
  const errores = await validar(validadores.validarCrearRol, {
    body: {
      nombre: 'Bodeguero',
      descripcion: 'Acceso para bodega',
      permisos: [1],
    },
    params: {},
    query: {},
  });

  assert.deepEqual(errores, []);
});

test('validarCrearRol rechaza un nombre corto y una lista de permisos vacía', async () => {
  const errores = await validar(validadores.validarCrearRol, {
    body: {
      nombre: 'AB',
      descripcion: 'Acceso para bodega',
      permisos: [],
    },
    params: {},
    query: {},
  });

  assert.ok(errores.some((error) => error.path === 'nombre'));
  assert.ok(errores.some((error) => error.path === 'permisos'));
});

test('validarAsociarPermisos solo acepta identificadores positivos', async () => {
  const errores = await validar(validadores.validarAsociarPermisos, {
    body: { permisos: [0] },
    params: { id: '1' },
    query: {},
  });

  assert.ok(errores.some((error) => error.path === 'permisos[0]'));
});
