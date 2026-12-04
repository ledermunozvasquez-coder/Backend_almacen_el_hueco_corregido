const test = require('node:test');
const assert = require('node:assert/strict');
const repository = require('../src/repositories/proveedores.repository');

test('listar pagina y busca solo en columnas físicas mediante parámetros', async () => {
  const llamadas = [];
  const connection = {
    async execute(sql, parametros) {
      llamadas.push({ sql, parametros });
      return sql.includes('COUNT(*)')
        ? [[{ total: '2' }]]
        : [[{
          id_proveedor: 1,
          primer_nombre: 'Textiles del Sur',
          nit: '812345678',
        }]];
    },
  };
  const resultado = await repository.listar({
    page: 2,
    limit: 10,
    q: 'Textiles',
  }, connection);

  assert.equal(resultado.data[0].nit, '812345678');
  assert.deepEqual(resultado.meta, { page: 2, limit: 10, total: 2 });
  assert.deepEqual(llamadas[0].parametros, [
    ...Array(8).fill('%Textiles%'),
    10,
    10,
  ]);
  assert.deepEqual(llamadas[1].parametros, Array(8).fill('%Textiles%'));
  assert.match(llamadas[0].sql, /LOWER\(p\.nit_proveedor\) LIKE LOWER\(\?\)/);
  assert.match(llamadas[0].sql, /LOWER\(p\.correo_electronico\) LIKE LOWER\(\?\)/);
  assert.doesNotMatch(llamadas[0].sql, /razon_social|estado|ciudad|ubicacion/);
});

test('obtenerPorId consulta proveedor y últimas compras con parámetros', async () => {
  const llamadas = [];
  const connection = {
    async execute(sql, parametros) {
      llamadas.push({ sql, parametros });
      return sql.includes('FROM Compras')
        ? [[{ id_compra: 4, codigo: 'COMP-004', total: '90000.00' }]]
        : [[{ id_proveedor: 2, nit: '876543210' }]];
    },
  };
  const proveedor = await repository.obtenerPorId(2, connection);

  assert.equal(proveedor.ultimas_compras[0].codigo, 'COMP-004');
  assert.deepEqual(llamadas.map((llamada) => llamada.parametros), [[2], [2]]);
  assert.match(llamadas[1].sql, /ORDER BY c\.fecha_creacion DESC, c\.id DESC/);
  assert.match(llamadas[1].sql, /LIMIT 5/);
});

test('existencia de NIT y conteo de compras usan parámetros', async () => {
  const llamadas = [];
  const connection = {
    async execute(sql, parametros) {
      llamadas.push({ sql, parametros });
      return sql.includes('COUNT(*)')
        ? [[{ total: '3' }]]
        : [[{ id: 8 }]];
    },
  };

  assert.equal(await repository.existeNit('812345678', 2, connection), true);
  assert.equal(await repository.contarCompras(2, connection), 3);
  assert.deepEqual(llamadas[0].parametros, ['812345678', 2]);
  assert.deepEqual(llamadas[1].parametros, [2]);
});

test('eliminar usa id parametrizado y reporta filas afectadas', async () => {
  let llamada;
  const connection = {
    async execute(sql, parametros) {
      llamada = { sql, parametros };
      return [{ affectedRows: 1 }];
    },
  };

  assert.equal(await repository.eliminar(5, connection), true);
  assert.deepEqual(llamada.parametros, [5]);
  assert.match(llamada.sql, /DELETE FROM Proveedores WHERE id = \?/);
});
