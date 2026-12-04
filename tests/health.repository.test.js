const test = require('node:test');
const assert = require('node:assert/strict');
const { verificarConexion } = require('../src/repositories/health.repository');

test('verificarConexion devuelve true si MySQL responde SELECT 1', async () => {
  const connection = {
    async query(sql) {
      assert.equal(sql, 'SELECT 1 AS conexion');
      return [[{ conexion: 1 }], []];
    },
  };

  assert.equal(await verificarConexion(connection), true);
});

test('verificarConexion devuelve false si la comprobación no retorna 1', async () => {
  const connection = {
    async query() {
      return [[{ conexion: 0 }], []];
    },
  };

  assert.equal(await verificarConexion(connection), false);
});

test('verificarConexion propaga errores de conexión', async () => {
  const failure = new Error('conexión rechazada');
  const connection = {
    async query() {
      throw failure;
    },
  };

  await assert.rejects(verificarConexion(connection), failure);
});
