const test = require('node:test');
const assert = require('node:assert/strict');
const {
  crearProgramadorPedidosVencidos,
  INTERVALO_PREDETERMINADO_MS,
} = require('../src/utils/programador-pedidos-vencidos');

test('el programador ejecuta al iniciar y configura el ciclo de cinco minutos', async () => {
  let ejecuciones = 0;
  let callback;
  let intervaloMs;
  let intervaloCancelado;
  const programador = crearProgramadorPedidosVencidos({
    async anularPedidosVencidos() {
      ejecuciones += 1;
      return [];
    },
  }, {
    setInterval(fn, ms) {
      callback = fn;
      intervaloMs = ms;
      return 42;
    },
    clearInterval(id) {
      intervaloCancelado = id;
    },
    logger: { info() {}, error() {} },
  });

  programador.iniciar();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(ejecuciones, 1);
  assert.equal(intervaloMs, INTERVALO_PREDETERMINADO_MS);

  callback();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(ejecuciones, 2);

  await programador.detener();
  assert.equal(intervaloCancelado, 42);
});

test('el programador no ejecuta ciclos concurrentes', async () => {
  let resolver;
  let ejecuciones = 0;
  const programador = crearProgramadorPedidosVencidos({
    anularPedidosVencidos() {
      ejecuciones += 1;
      return new Promise((resolve) => {
        resolver = resolve;
      });
    },
  }, {
    logger: { info() {}, error() {} },
  });

  const primera = programador.ejecutar();
  const segunda = programador.ejecutar();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(ejecuciones, 1);
  resolver([]);
  await Promise.all([primera, segunda]);
  assert.equal(ejecuciones, 1);
});

test('registra errores, los propaga a ejecuciones manuales y permite reintentar', async () => {
  let ejecuciones = 0;
  let erroresRegistrados = 0;
  const programador = crearProgramadorPedidosVencidos({
    anularPedidosVencidos() {
      ejecuciones += 1;
      if (ejecuciones === 1) throw new Error('fallo temporal');
      return [];
    },
  }, {
    logger: {
      info() {},
      error() {
        erroresRegistrados += 1;
      },
    },
  });

  await assert.rejects(programador.ejecutar(), /fallo temporal/);
  assert.deepEqual(await programador.ejecutar(), []);
  assert.equal(erroresRegistrados, 1);
});
