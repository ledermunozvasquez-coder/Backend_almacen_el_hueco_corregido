const test = require('node:test');
const { before } = require('node:test');
const assert = require('node:assert/strict');
const { pool, cerrarPool } = require('../src/config/base-datos');
const { assertSafeTestDatabase } = require('./helpers/integration-database');

before(() => {
  if (process.env.RUN_DB_INTEGRATION === '1') assertSafeTestDatabase();
});

test('el esquema contiene las columnas y relaciones de las migraciones 003-012', {
  skip: process.env.RUN_DB_INTEGRATION !== '1',
}, async (t) => {
  assertSafeTestDatabase();
  t.after(() => cerrarPool());

  const [columnas] = await pool.execute(
    `SELECT LOWER(TABLE_NAME) AS TABLE_NAME,
            LOWER(COLUMN_NAME) AS COLUMN_NAME, COLUMN_TYPE
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()`
  );
  const columnasPorTabla = new Map();
  for (const columna of columnas) {
    if (!columnasPorTabla.has(columna.TABLE_NAME)) {
      columnasPorTabla.set(columna.TABLE_NAME, new Map());
    }
    columnasPorTabla.get(columna.TABLE_NAME).set(
      columna.COLUMN_NAME,
      columna.COLUMN_TYPE.toLowerCase()
    );
  }

  const requeridas = {
    HistorialCambios: ['id', 'tabla', 'id_registro', 'accion', 'Usuario_id', 'fecha'],
    Pedidos: ['credito_id', 'fecha_confirmacion', 'requiere_envio', 'valor_flete', 'motivo_anulacion'],
    Ventas: ['pedido_id', 'id_vendedor', 'motivo_anulacion'],
    Abonos: ['pedido_id', 'codigo', 'soporte_url', 'estado', 'registrado_por', 'motivo_anulacion'],
    CotizacionEnvio: ['id_pedido'],
    Clientes: ['Usuario_id', 'id_vendedor_asignado'],
    Credito: ['codigo', 'dia_pago', 'fecha_inicio', 'condiciones', 'id_otorgado_por'],
    Producto: ['stock_reservado'],
    ROL: ['estado'],
    Permisos: ['estado'],
  };
  for (const [tabla, nombres] of Object.entries(requeridas)) {
    const disponibles = columnasPorTabla.get(tabla.toLowerCase());
    assert.ok(disponibles, `Falta la tabla ${tabla}`);
    for (const nombre of nombres) {
      assert.ok(disponibles.has(nombre.toLowerCase()), `Falta la columna ${tabla}.${nombre}`);
    }
  }
  assert.equal(
    columnasPorTabla.get('rol').get('estado'),
    "enum('activo','inactivo')",
    'ROL.estado debe restringirse a los dos estados definidos por Spec 001'
  );
  assert.equal(
    columnasPorTabla.get('permisos').get('estado'),
    "enum('activo','inactivo')",
    'Permisos.estado debe restringirse a los dos estados definidos por Spec 001'
  );

  const [claves] = await pool.execute(
    `SELECT LOWER(TABLE_NAME) AS TABLE_NAME, LOWER(CONSTRAINT_NAME) AS CONSTRAINT_NAME,
            CONSTRAINT_TYPE
     FROM information_schema.TABLE_CONSTRAINTS
     WHERE CONSTRAINT_SCHEMA = DATABASE()`
  );
  const clave = (tabla, nombre, tipo) => claves.some(
    (fila) => fila.TABLE_NAME === tabla
      && fila.CONSTRAINT_NAME === nombre
      && fila.CONSTRAINT_TYPE === tipo
  );
  for (const [tabla, nombre] of [
    ['HistorialCambios', 'fk_historial_usuario'],
    ['Pedidos', 'fk_pedido_credito'],
    ['Ventas', 'fk_venta_pedido'],
    ['Ventas', 'uk_venta_pedido'],
    ['Abonos', 'fk_abono_pedido'],
    ['CotizacionEnvio', 'fk_cotizacion_usuario'],
    ['CotizacionEnvio', 'fk_cotizacion_pedido'],
    ['Clientes', 'fk_cliente_usuario'],
    ['Clientes', 'fk_cliente_vendedor'],
    ['Credito', 'fk_credito_otorgado_por'],
    ['Ventas', 'fk_venta_vendedor'],
  ]) {
    const tipo = nombre.startsWith('uk_') ? 'UNIQUE' : 'FOREIGN KEY';
    assert.ok(clave(tabla.toLowerCase(), nombre.toLowerCase(), tipo), `Falta ${nombre} en ${tabla}`);
  }

  for (const [origen, columnaOrigen, destino, columnaDestino] of [
    ['Pedidos', 'credito_id', 'Credito', 'id'],
    ['Ventas', 'pedido_id', 'Pedidos', 'id'],
    ['Abonos', 'pedido_id', 'Pedidos', 'id'],
    ['CotizacionEnvio', 'id_pedido', 'Pedidos', 'id'],
    ['HistorialCambios', 'Usuario_id', 'Usuario', 'id'],
  ]) {
    assert.equal(
      columnasPorTabla.get(origen.toLowerCase()).get(columnaOrigen.toLowerCase()),
      columnasPorTabla.get(destino.toLowerCase()).get(columnaDestino.toLowerCase()),
      `Tipo incompatible entre ${origen}.${columnaOrigen} y ${destino}.${columnaDestino}`
    );
  }
});
