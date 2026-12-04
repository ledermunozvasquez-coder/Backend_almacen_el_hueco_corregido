const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function leerEntero(nombre, valorPredeterminado, minimo, maximo) {
  const valor = process.env[nombre];
  if (valor === undefined || valor === '') {
    return valorPredeterminado;
  }

  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero < minimo || numero > maximo) {
    throw new Error(
      `La variable ${nombre} debe ser un entero entre ${minimo} y ${maximo}`
    );
  }
  return numero;
}

function leerTexto(nombre, valorPredeterminado) {
  const valor = process.env[nombre];
  if (valor === undefined) {
    return valorPredeterminado;
  }

  const texto = valor.trim();
  if (!texto) {
    throw new Error(`La variable ${nombre} no puede estar vacía`);
  }
  return texto;
}

function leerSecretoJwt() {
  const valor = process.env.JWT_SECRET;
  if (valor === undefined || valor.trim() === '') {
    return null;
  }

  const secreto = valor.trim();
  if (secreto.length < 32) {
    throw new Error('La variable JWT_SECRET debe tener al menos 32 caracteres');
  }
  return secreto;
}

const nodeEnv = process.env.NODE_ENV || 'development';
if (!['development', 'test', 'production'].includes(nodeEnv)) {
  throw new Error('NODE_ENV debe ser development, test o production');
}

const entorno = Object.freeze({
  nodeEnv,
  port: leerEntero('PORT', 3000, 1, 65535),
  dbHost: leerTexto('DB_HOST', '127.0.0.1'),
  dbPort: leerEntero('DB_PORT', 3306, 1, 65535),
  dbUser: leerTexto('DB_USER', 'root'),
  dbPassword: process.env.DB_PASSWORD || '',
  dbName: leerTexto('DB_NAME', 'almacen'),
  dbConnectionLimit: leerEntero('DB_CONNECTION_LIMIT', 10, 1, 100),
  jwtSecret: leerSecretoJwt(),
  jwtExpiresIn: leerTexto('JWT_EXPIRES_IN', '8h'),
  corsOrigins: (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  // API externa: cotizacion de envios (Spec 013)
  externalApiBaseUrl: leerTexto('EXTERNAL_API_BASE_URL', 'https://nominatim.openstreetmap.org'),
  externalApiTimeoutMs: leerEntero('EXTERNAL_API_TIMEOUT_MS', 10000, 1000, 120000),
  externalApiCacheTtlMs: leerEntero('EXTERNAL_API_CACHE_TTL_MS', 3600000, 60000, 86400000),
  openrouteserviceApiUrl: leerTexto('OPENROUTESERVICE_API_URL', 'https://api.openrouteservice.org'),
  openrouteserviceApiKey: process.env.OPENROUTESERVICE_API_KEY || '',
  fleteBaseFija: leerEntero('FLETE_BASE_FIJA', 5000, 0, 100000),
  fleteCostoPorKm: leerEntero('FLETE_COSTO_POR_KM', 1200, 0, 100000),
});

module.exports = entorno;
