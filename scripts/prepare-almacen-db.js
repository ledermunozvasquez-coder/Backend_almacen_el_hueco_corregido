const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');
const mysql = require('mysql2/promise');

const ROOT = path.resolve(__dirname, '..');
const MIGRATIONS = [
  '001_add_metodo_pago_pedidos.sql',
  '002_add_unique_detalle_pedido_producto.sql',
  '003_create_historialcambios.sql',
  '004_add_credito_id_pedidos.sql',
  '005_add_pedido_id_ventas.sql',
  '006_add_pedido_id_abonos.sql',
  '008_create_cotizaciones_envio.sql',
  '009_add_id_pedido_cotizaciones_envio.sql',
  '010_add_creditos_abonos_cliente_portal.sql',
  '011_add_pedido_venta_workflow.sql',
  '012_roles_permisos_estado.sql',
];

function loadTestConfig() {
  const configPath = path.join(ROOT, '.env.test');
  const config = dotenv.parse(fs.readFileSync(configPath, 'utf8'));
  const expected = {
    DB_HOST: '127.0.0.1',
    DB_PORT: '3306',
    DB_NAME: 'almacen_test',
    DB_USER: 'backend_test_user',
    NODE_ENV: 'test',
  };
  for (const [key, value] of Object.entries(expected)) {
    if (config[key] !== value) {
      throw new Error(`Configuración de prueba rechazada: ${key} no coincide`);
    }
  }
  if (!config.DB_PASSWORD) throw new Error('Falta contraseña en .env.test');
  return config;
}

function splitSql(source) {
  const statements = [];
  let current = '';
  let quote = null;
  let lineComment = false;
  let blockComment = false;

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    const next = source[i + 1];

    if (lineComment) {
      if (char === '\n') {
        lineComment = false;
        current += '\n';
      }
      continue;
    }
    if (blockComment) {
      if (char === '*' && next === '/') {
        blockComment = false;
        i += 1;
      }
      continue;
    }
    if (quote) {
      current += char;
      if (char === '\\' && quote !== '`' && next) {
        current += next;
        i += 1;
      } else if (char === quote) {
        if (next === quote) {
          current += next;
          i += 1;
        } else {
          quote = null;
        }
      }
      continue;
    }

    if (char === '/' && next === '*') {
      blockComment = true;
      i += 1;
      continue;
    }
    if (char === '#' || (char === '-' && next === '-' && /\s/.test(source[i + 2] || ''))) {
      lineComment = true;
      if (char === '-') i += 1;
      continue;
    }
    if (char === "'" || char === '"' || char === '`') {
      quote = char;
      current += char;
      continue;
    }
    if (char === ';') {
      if (current.trim()) statements.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  if (quote || blockComment) throw new Error('SQL con comillas o comentario sin cerrar');
  if (current.trim()) statements.push(current.trim());
  return statements;
}

function assertAllowedStatement(sql, sourceName) {
  if (/^\s*(?:DROP\s+(?:DATABASE|SCHEMA|TABLE)|TRUNCATE\b|DELETE\s+FROM\b)/i.test(sql)) {
    throw new Error(`Sentencia destructiva bloqueada en ${sourceName}`);
  }
  if (/\b(?:CREATE|ALTER)\s+DATABASE\b|^\s*USE\b/i.test(sql)) {
    throw new Error(`Cambio de base de datos bloqueado en ${sourceName}`);
  }
  const allowed = /^(?:SET\s+FOREIGN_KEY_CHECKS\s*=\s*[01]|CREATE\s+TABLE\b|ALTER\s+TABLE\b|INSERT(?:\s+IGNORE)?\s+INTO\b|UPDATE\s+Inventario\b|SELECT\b)/i;
  if (!allowed.test(sql)) throw new Error(`Tipo de sentencia no permitido en ${sourceName}`);
  if (/^\s*UPDATE\b/i.test(sql) && sourceName !== 'database/test/01_bootstrap.sql') {
    throw new Error(`UPDATE fuera del bootstrap test-only bloqueado`);
  }
}

async function main() {
  const mode = process.argv[2];
  if (!['prepare', 'resume'].includes(mode)) {
    throw new Error('Uso: node scripts/prepare-almacen-db.js prepare|resume');
  }

  const config = loadTestConfig();
  const connection = await mysql.createConnection({
    host: config.DB_HOST,
    port: Number(config.DB_PORT),
    user: config.DB_USER,
    password: config.DB_PASSWORD,
    database: config.DB_NAME,
    multipleStatements: false,
    connectTimeout: 5000,
  });

  async function verifyIdentity() {
    const [rows] = await connection.query(
      'SELECT DATABASE() AS db, CURRENT_USER() AS account'
    );
    const { db, account } = rows[0] || {};
    const accountName = String(account || '').split('@')[0];
    if (db !== 'almacen_test' || accountName !== 'backend_test_user') {
      throw new Error('Guardia SQL: identidad de base o usuario incorrecta');
    }
    return { db, account };
  }

  async function executeChecked(sql, sourceName) {
    await verifyIdentity();
    assertAllowedStatement(sql, sourceName);
    return connection.query({ sql, multipleStatements: false });
  }

  async function queryChecked(sql) {
    await verifyIdentity();
    return connection.query(sql);
  }

  async function executeFile(relativePath, skipExistingTables = new Set()) {
    const absolutePath = path.resolve(ROOT, relativePath);
    if (!absolutePath.startsWith(`${ROOT}${path.sep}`)) {
      throw new Error('Ruta SQL fuera del proyecto');
    }
    const sqlSource = fs.readFileSync(absolutePath, 'utf8');
    if (/^\s*USE\s+(?!almacen_test\b)/im.test(sqlSource)) {
      throw new Error(`USE no permitido en ${relativePath}`);
    }
    const statements = splitSql(sqlSource);
    let executed = 0;
    let skippedExisting = 0;
    for (const statement of statements) {
      const createTable = statement.match(/^CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?\s+`?([A-Za-z0-9_]+)`?/i);
      if (createTable && skipExistingTables.has(createTable[1].toLowerCase())) {
        skippedExisting += 1;
        continue;
      }
      const result = await executeChecked(statement, relativePath);
      if (/^\s*SELECT\b/i.test(statement)) {
        const [rows] = result;
        if (relativePath.endsWith('009_add_id_pedido_cotizaciones_envio.sql')
          && Number(rows[0]?.relaciones_id_pedido_cotizacion) !== 1) {
          throw new Error('Migración 009 no verificó CotizacionEnvio.id_pedido');
        }
      }
      executed += 1;
    }
    return { executed, skippedExisting };
  }

  try {
    const identity = await verifyIdentity();
    if (mode === 'resume') {
      const [tables] = await queryChecked(
        'SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()'
      );
      if (tables.length !== 25) {
        throw new Error('Reanudación abortada: el esquema parcial no coincide con el estado esperado');
      }
      const [columns] = await queryChecked(
        'SELECT LOWER(TABLE_NAME) AS table_name, LOWER(COLUMN_NAME) AS column_name FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()'
      );
      const existingColumns = new Set(columns.map((row) => `${row.table_name}.${row.column_name}`));
      const requiredBeforeResume = [
        'pedidos.metodo_pago', 'pedidos.credito_id', 'ventas.pedido_id',
        'abonos.pedido_id', 'historialcambios.id', 'cotizacionenvio.id_pedido',
        'clientes.usuario_id', 'clientes.id_vendedor_asignado',
        'credito.codigo', 'credito.id_otorgado_por',
      ];
      if (requiredBeforeResume.some((marker) => !existingColumns.has(marker))) {
        throw new Error('Reanudación abortada: faltan marcadores de migraciones 001–010');
      }
      const forbiddenColumns = [
        'abonos.codigo', 'abonos.estado', 'producto.stock_reservado',
        'ventas.id_vendedor', 'detalle_venta.costo_unitario',
        'rol.estado', 'permisos.estado',
      ];
      if (forbiddenColumns.some((marker) => existingColumns.has(marker))) {
        throw new Error('Reanudación abortada: se detectan cambios de 010/011 ya aplicados');
      }
      const [constraints] = await queryChecked(
        'SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = \'Abonos\' AND CONSTRAINT_TYPE = \'FOREIGN KEY\''
      );
      const constraintNames = new Set(constraints.map((row) => String(row.CONSTRAINT_NAME).toLowerCase()));
      if (!constraintNames.has('fk_abono_credito') || constraintNames.has('fk_abono_credito_nullable')) {
        throw new Error('Reanudación abortada: la FK de crédito no está en el estado esperado');
      }
      const [seedState] = await queryChecked(
        "SELECT (SELECT COUNT(*) FROM Pedidos WHERE codigo IN ('PED-002','PED-003','PED-004')) AS pedidos, (SELECT COUNT(*) FROM Ventas WHERE codigo IN ('VT-003','VT-004')) AS ventas"
      );
      if (Number(seedState[0].pedidos) || Number(seedState[0].ventas)) {
        throw new Error('Reanudación abortada: el seed adicional ya contiene filas');
      }

      const migration010 = splitSql(fs.readFileSync(
        path.join(ROOT, 'database/migrations/010_add_creditos_abonos_cliente_portal.sql'), 'utf8'
      )).filter((statement) => /^ALTER\s+TABLE\s+Abonos\b/i.test(statement));
      if (migration010.length !== 1 || !migration010[0].includes('fk_abono_credito_nullable')) {
        throw new Error('Reanudación abortada: no se encontró el cambio revisado de la migración 010');
      }
      const results = [];
      await executeChecked(migration010[0], 'database/migrations/010_add_creditos_abonos_cliente_portal.sql');
      results.push({ file: 'database/migrations/010 (Abonos solamente)', executed: 1 });
      results.push({
        file: 'database/migrations/011_add_pedido_venta_workflow.sql',
        ...(await executeFile('database/migrations/011_add_pedido_venta_workflow.sql')),
      });
      results.push({
        file: 'database/migrations/012_roles_permisos_estado.sql',
        ...(await executeFile('database/migrations/012_roles_permisos_estado.sql')),
      });
      results.push({
        file: 'database/test/02_seed.sql',
        ...(await executeFile('database/test/02_seed.sql')),
      });
      const [finalTables] = await queryChecked(
        'SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME'
      );
      const [finalCounts] = await queryChecked(
        'SELECT (SELECT COUNT(*) FROM Usuario) AS usuarios, (SELECT COUNT(*) FROM Pedidos) AS pedidos, (SELECT COUNT(*) FROM Ventas) AS ventas'
      );
      console.log(JSON.stringify({
        database: identity.db,
        account: identity.account,
        resumed: results,
        tables: finalTables.length,
        seedCounts: finalCounts[0],
      }));
      return;
    }

    const [existingTables] = await queryChecked(
      'SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()'
    );
    let resumeTables = new Set();
    if (existingTables.length !== 0) {
      const names = existingTables.map((row) => String(row.TABLE_NAME).toLowerCase()).sort();
      if (names.join(',') !== 'permisos,rol') {
        throw new Error('Preparación abortada: almacen_test tiene tablas inesperadas; no se restablece ni borra');
      }
      const [counts] = await queryChecked(
        'SELECT (SELECT COUNT(*) FROM ROL) AS roles, (SELECT COUNT(*) FROM Permisos) AS permisos'
      );
      if (Number(counts[0].roles) !== 0 || Number(counts[0].permisos) !== 0) {
        throw new Error('Preparación abortada: tablas parciales contienen datos; no se restablece ni borra');
      }
      resumeTables = new Set(names);
    }

    const results = [];
    results.push({
      file: 'database/test/01_bootstrap.sql',
      ...(await executeFile('database/test/01_bootstrap.sql', resumeTables)),
    });
    for (const migration of MIGRATIONS) {
      results.push({
        file: `database/migrations/${migration}`,
        ...(await executeFile(`database/migrations/${migration}`)),
      });
    }
    results.push({
      file: 'database/test/02_seed.sql',
      ...(await executeFile('database/test/02_seed.sql')),
    });

    const [tables] = await queryChecked(
      'SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME'
    );
    const [counts] = await queryChecked(
      'SELECT (SELECT COUNT(*) FROM Usuario) AS usuarios, (SELECT COUNT(*) FROM Pedidos) AS pedidos, (SELECT COUNT(*) FROM Ventas) AS ventas'
    );
    console.log(JSON.stringify({
      database: identity.db,
      account: identity.account,
      applied: results,
      tables: tables.length,
      seedCounts: counts[0],
    }));
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error(JSON.stringify({
    error: error.message,
    code: error.code || null,
    errno: error.errno || null,
  }));
  process.exitCode = 1;
});
