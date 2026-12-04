const test = require('node:test');
const assert = require('node:assert/strict');
const repository = require('../src/repositories/clientes.repository');

test('listar busca y filtra por tipo/estado con parámetros y paginación', async () => {
  const llamadas = [];
  const connection = {
    async execute(sql, parametros) {
      llamadas.push({ sql, parametros });
      return sql.includes('COUNT(*)')
        ? [[{ total: '2' }]]
        : [[{ id_cliente: 3 }]];
    },
  };
  const resultado = await repository.listar({
    page: 2,
    limit: 5,
    q: 'Lucía',
    tipo: 'detal',
    estado: 'activo',
  }, connection);

  assert.equal(resultado.data[0].id_cliente, 3);
  assert.deepEqual(resultado.meta, { page: 2, limit: 5, total: 2 });
  assert.deepEqual(llamadas[0].parametros, [
    ...Array(8).fill('%Lucía%'),
    'Al Detal',
    1,
    5,
    5,
  ]);
  assert.deepEqual(llamadas[1].parametros, [
    ...Array(8).fill('%Lucía%'),
    'Al Detal',
    1,
  ]);
  assert.match(llamadas[0].sql, /LOWER\(t\.nombre\) = LOWER\(\?\)/);
});

test('obtenerPorId trae perfil, créditos y últimos pedidos con ids enlazados', async () => {
  const llamadas = [];
  const connection = {
    async execute(sql, parametros) {
      llamadas.push({ sql, parametros });
      if (sql.includes('FROM Clientes')) {
        return [[{ id_cliente: 9, documento: '123' }]];
      }
      if (sql.includes('FROM Credito')) {
        return [[{ id_credito: 5, saldo_pendiente: '100' }]];
      }
      return [[{ id_pedido: 8, codigo: 'PED-008' }]];
    },
  };
  const cliente = await repository.obtenerPorId(9, connection);

  assert.equal(cliente.creditos[0].id_credito, 5);
  assert.equal(cliente.ultimos_pedidos[0].codigo, 'PED-008');
  assert.deepEqual(llamadas.map((llamada) => llamada.parametros), [[9], [9], [9]]);
  assert.match(llamadas[2].sql, /p\.Clientes_id = \?/);
});

test('actualizar usa asignaciones predefinidas y valores parametrizados', async () => {
  let llamada;
  const connection = {
    async execute(sql, parametros) {
      llamada = { sql, parametros };
      return [{ affectedRows: 1 }];
    },
  };

  assert.equal(await repository.actualizar(7, {
    telefono: '3001234567',
    estado_cliente: 0,
  }, connection), true);
  assert.deepEqual(llamada.parametros, ['3001234567', 0, 7]);
  assert.match(llamada.sql, /telefono = \?, estado_cliente = \?/);
  assert.equal(await repository.actualizar(7, { campo_malicioso: 'x' }, connection), false);
});
