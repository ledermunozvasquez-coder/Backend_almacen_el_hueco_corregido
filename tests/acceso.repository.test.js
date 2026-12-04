const test = require('node:test');
const assert = require('node:assert/strict');
const repository = require('../src/repositories/acceso.repository');

test('busca usuario por correo sin distinguir mayúsculas y consulta parametrizada', async () => {
  let llamada;
  const connection = {
    async execute(sql, parametros) {
      llamada = { sql, parametros };
      return [[{ id_usuario: 3, hash_contrasena: 'sensible' }]];
    },
  };

  const usuario = await repository.obtenerUsuarioPorCorreo('ANA@example.com', connection);
  assert.equal(usuario.id_usuario, 3);
  assert.deepEqual(llamada.parametros, ['ANA@example.com']);
  assert.match(llamada.sql, /LOWER\(TRIM\(u\.correo\)\) = LOWER\(\?\)/);
});

test('actualizar hash almacena la contraseña con valores parametrizados', async () => {
  let llamada;
  const connection = {
    async execute(sql, parametros) {
      llamada = { sql, parametros };
      return [{ affectedRows: 1 }];
    },
  };

  assert.equal(await repository.actualizarHashContrasena(3, 'bcrypt-hash', connection), true);
  assert.deepEqual(llamada.parametros, ['bcrypt-hash', 3]);
  assert.match(llamada.sql, /UPDATE Usuario/);
});
