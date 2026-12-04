const test = require('node:test');
const assert = require('node:assert/strict');
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-for-unit-tests-32chars';

const jwt = require('jsonwebtoken');
const crearAutenticar = require('../src/middlewares/autenticar.middleware');
const { crearAlmacenSesiones } = require('../src/utils/sesiones');

function invocar(middleware, token) {
  return new Promise((resolve, reject) => {
    middleware({ get: () => `Bearer ${token}` }, {}, (error) => (
      error ? reject(error) : resolve()
    ));
  });
}

test('el middleware rechaza tokens revocados y permite finalizar una sesión expirada', async () => {
  const sesiones = crearAlmacenSesiones();
  const token = jwt.sign(
    { sub: '7', jti: 'session-revoked' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
  const claims = jwt.decode(token);
  sesiones.revocarToken(claims.jti, claims.exp);

  await assert.rejects(
    invocar(crearAutenticar(process.env.JWT_SECRET, { sesiones }), token),
    (error) => error.statusCode === 401 && error.code === 'TOKEN_REVOCADO'
  );

  const vencido = jwt.sign(
    { sub: '7', jti: 'session-expired' },
    process.env.JWT_SECRET,
    { expiresIn: -1 }
  );
  await invocar(
    crearAutenticar.permitirTokenVencido(process.env.JWT_SECRET, { sesiones }),
    vencido
  );
});
