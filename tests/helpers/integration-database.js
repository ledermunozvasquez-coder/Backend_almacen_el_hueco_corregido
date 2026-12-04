const entorno = require('../../src/config/entorno');

function assertSafeTestDatabase() {
  if (entorno.nodeEnv !== 'test') {
    throw new Error('Las pruebas MySQL requieren NODE_ENV=test');
  }
  if (entorno.dbHost !== '127.0.0.1') {
    throw new Error('Las pruebas MySQL requieren DB_HOST=127.0.0.1');
  }
  if (entorno.dbName !== 'almacen_test') {
    throw new Error('Las pruebas MySQL requieren DB_NAME=almacen_test');
  }
  if (entorno.dbUser !== 'backend_test_user') {
    throw new Error('Las pruebas MySQL requieren DB_USER=backend_test_user');
  }
  if (process.env.ALLOW_DB_INTEGRATION !== 'YES') {
    throw new Error('Defina ALLOW_DB_INTEGRATION=YES para habilitar pruebas MySQL');
  }
}

module.exports = { assertSafeTestDatabase };
