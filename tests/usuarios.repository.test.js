const test = require('node:test');
const assert = require('node:assert/strict');
const repository = require('../src/repositories/usuarios.repository');

test('listar pagina, filtra por rol/estado y busca sin distinguir mayúsculas', async () => {
  const llamadas = [];
  const connection = {
    async execute(sql, parametros) {
      llamadas.push({ sql, parametros });
      return sql.includes('COUNT(*)')
        ? [[{ total: '3' }]]
        : [[{ id_usuario: 1, primer_nombre: 'Ana' }]];
    },
  };

  const resultado = await repository.listar({
    page: 2,
    limit: 5,
    rol: 2,
    estado: 1,
    q: 'ANA_%',
  }, connection);

  assert.deepEqual(resultado.meta, { page: 2, limit: 5, total: 3 });
  assert.deepEqual(llamadas[0].parametros, [
    2, 1, '%ANA_%%', '%ANA_%%', '%ANA_%%', '%ANA_%%', '%ANA_%%', '%ANA_%%', 5, 5,
  ]);
  assert.match(llamadas[0].sql, /LOWER\(u\.correo\) LIKE LOWER\(\?\)/);
  assert.deepEqual(llamadas[1].parametros, [
    2, 1, '%ANA_%%', '%ANA_%%', '%ANA_%%', '%ANA_%%', '%ANA_%%', '%ANA_%%',
  ]);
});

test('crear usa las columnas físicas y pasa los valores mediante parámetros', async () => {
  const llamadas = [];
  const connection = {
    async execute(sql, parametros) {
      llamadas.push({ sql, parametros });
      if (sql.startsWith('INSERT')) {
        return [{ insertId: 9 }];
      }
      return [[{
        id_usuario: 9,
        primer_nombre: 'Ana',
        primer_apellido: 'Pérez',
        tipo_documento: 'CC',
        documento: '12345678',
        correo: 'ana@example.com',
        celular: '3001234567',
        direccion: 'Calle 1',
        id_rol: 2,
        rol: 'Vendedor',
        estado: 1,
      }]];
    },
  };

  const creado = await repository.crear({
    tipo_documento: 'CC',
    documento: '12345678',
    primer_nombre: 'Ana',
    primer_apellido: 'Pérez',
    direccion: 'Calle 1',
    celular: '3001234567',
    correo: 'ana@example.com',
    contrasena: '$2b$10$hash',
    autorizacion_datos: false,
    id_rol: 2,
  }, connection);

  assert.equal(creado.id_usuario, 9);
  assert.match(llamadas[0].sql, /INSERT INTO Usuario/);
  assert.ok(llamadas[0].sql.includes('CURRENT_DATE'));
  assert.deepEqual(llamadas[0].parametros, [
    'CC', '12345678', 'Ana', null, 'Pérez', null, 'Calle 1', '3001234567',
    'ana@example.com', '$2b$10$hash', 0, 2,
  ]);
});

test('actualizar solo permite columnas del mapa físico', async () => {
  await assert.rejects(
    repository.actualizar(4, { ubicacion: 'Medellín' }, {
      execute: async () => assert.fail('No debe ejecutar SQL'),
    }),
    /Campos de actualización/
  );
});

test('existeRol solo permite asignar roles activos', async () => {
  let llamada;
  const connection = {
    async execute(sql, parametros) {
      llamada = { sql, parametros };
      return [[{ id: 2 }]];
    },
  };

  assert.equal(await repository.existeRol(2, connection), true);
  assert.deepEqual(llamada.parametros, [2]);
  assert.match(llamada.sql, /estado = 'activo'/);
  assert.match(llamada.sql, /FOR UPDATE/);
});

test('ejecutarTransaccion confirma, revierte y libera conexiones', async () => {
  const eventos = [];
  const connection = {
    async beginTransaction() { eventos.push('begin'); },
    async commit() { eventos.push('commit'); },
    async rollback() { eventos.push('rollback'); },
    release() { eventos.push('release'); },
  };
  const database = { async getConnection() { return connection; } };

  assert.equal(
    await repository.ejecutarTransaccion(async () => 'ok', database),
    'ok'
  );
  assert.deepEqual(eventos, ['begin', 'commit', 'release']);

  eventos.length = 0;
  await assert.rejects(
    repository.ejecutarTransaccion(async () => { throw new Error('fallo'); }, database),
    /fallo/
  );
  assert.deepEqual(eventos, ['begin', 'rollback', 'release']);
});
