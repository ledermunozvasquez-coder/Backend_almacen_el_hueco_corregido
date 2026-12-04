const test = require('node:test');
const assert = require('node:assert/strict');
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-for-unit-tests-32chars';

const jwt = require('jsonwebtoken');
const crearAutenticar = require('../src/middlewares/autenticar.middleware');
const crearRequerirAdministrador = require('../src/middlewares/requerir-administrador.middleware');

function invocar(middleware, req) {
  return new Promise((resolve, reject) => {
    middleware(req, {}, (error) => {
      if (error) {
        reject(error);
      } else {
        resolve(req);
      }
    });
  });
}

test('autenticar requiere Bearer y adjunta el usuario del subject firmado', async () => {
  const token = jwt.sign({ sub: '17' }, process.env.JWT_SECRET);
  const req = {
    get() {
      return `Bearer ${token}`;
    },
  };

  await invocar(crearAutenticar(), req);
  assert.deepEqual(req.usuario, { id: 17 });
});

test('autenticar rechaza token vencido y subject inválido como 401', async () => {
  const autenticar = crearAutenticar();
  const expirado = jwt.sign({ sub: '17' }, process.env.JWT_SECRET, { expiresIn: -1 });
  const conSubjectInvalido = jwt.sign({ sub: '0' }, process.env.JWT_SECRET);

  await assert.rejects(
    invocar(autenticar, { get: () => `Bearer ${expirado}` }),
    (error) => error.statusCode === 401 && error.code === 'TOKEN_INVALIDO'
  );
  await assert.rejects(
    invocar(autenticar, { get: () => `Bearer ${conSubjectInvalido}` }),
    (error) => error.statusCode === 401 && error.code === 'TOKEN_INVALIDO'
  );
});

test('autenticar rechaza una solicitud sin token', async () => {
  await assert.rejects(
    invocar(crearAutenticar(), { get: () => undefined }),
    (error) => error.statusCode === 401 && error.code === 'TOKEN_REQUERIDO'
  );
});

test('requerirAdministrador deniega si el usuario no tiene rol y permiso', async () => {
  const middleware = crearRequerirAdministrador({
    async esAdministradorConPermiso(id, permiso) {
      assert.equal(id, 17);
      assert.equal(permiso, 'Gestionar Roles');
      return false;
    },
  });

  await assert.rejects(
    invocar(middleware, { usuario: { id: 17 } }),
    (error) => error.statusCode === 403 && error.message === 'Acceso denegado'
  );
});
