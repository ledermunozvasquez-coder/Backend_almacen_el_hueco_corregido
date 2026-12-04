const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-for-unit-tests-32chars';

const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { crearServicioAcceso } = require('../src/services/acceso.service');
const { crearAlmacenSesiones } = require('../src/utils/sesiones');

function filaUsuario(hash, overrides = {}) {
  return {
    id_usuario: 7,
    tipo_documento: 'CC',
    documento: '12345678',
    primer_nombre: 'Ana',
    segundo_nombre: null,
    primer_apellido: 'Pérez',
    segundo_apellido: null,
    correo: 'ana@example.com',
    celular: '3001234567',
    direccion: 'Calle 1',
    id_rol: 2,
    rol: 'Vendedor',
    estado: 1,
    hash_contrasena: hash,
    ...overrides,
  };
}

test('autentica un hash SHA2 legado y lo reemplaza por bcrypt', async () => {
  const password = 'Password!';
  const sha2 = crypto.createHash('sha256').update(password).digest('hex');
  let hashGuardado;
  const servicio = crearServicioAcceso({
    async obtenerUsuarioPorCorreo(correo) {
      assert.equal(correo, 'ana@example.com');
      return filaUsuario(sha2);
    },
    async actualizarHashContrasena(id, hash) {
      assert.equal(id, 7);
      hashGuardado = hash;
      return true;
    },
  }, {
    jwtSecret: process.env.JWT_SECRET,
    sesiones: crearAlmacenSesiones(),
    crearId: () => 'session-7',
  });

  const resultado = await servicio.iniciarSesion({
    correo: ' ANA@EXAMPLE.COM ',
    contrasena: password,
  });
  const claims = jwt.verify(resultado.token, process.env.JWT_SECRET);

  assert.equal(resultado.mensaje, 'Sesión iniciada');
  assert.equal(resultado.usuario.id_usuario, 7);
  assert.equal(Object.hasOwn(resultado.usuario, 'hash_contrasena'), false);
  assert.equal(claims.sub, '7');
  assert.equal(claims.jti, 'session-7');
  assert.ok(await bcrypt.compare(password, hashGuardado));
});

test('inicia sesión con bcrypt y rechaza cuentas inactivas', async () => {
  const hash = await bcrypt.hash('Password!', 10);
  const sesiones = crearAlmacenSesiones();
  const servicio = crearServicioAcceso({
    async obtenerUsuarioPorCorreo(correo) {
      return filaUsuario(hash, { estado: correo === 'inactivo@example.com' ? 0 : 1 });
    },
    async actualizarHashContrasena() {
      assert.fail('No debe rehashar una contraseña bcrypt');
    },
  }, { jwtSecret: process.env.JWT_SECRET, sesiones });

  const resultado = await servicio.iniciarSesion({
    correo: 'ana@example.com',
    contrasena: 'Password!',
  });
  assert.ok(resultado.token);
  await assert.rejects(
    servicio.iniciarSesion({
      correo: 'inactivo@example.com',
      contrasena: 'Password!',
    }),
    (error) => error.statusCode === 401 && error.code === 'CREDENCIALES_INVALIDAS'
  );
});

test('actualiza hashes bcrypt cuyo costo es menor de diez', async () => {
  const hashAnterior = await bcrypt.hash('Password!', 4);
  let guardado;
  const servicio = crearServicioAcceso({
    async obtenerUsuarioPorCorreo() {
      return filaUsuario(hashAnterior);
    },
    async actualizarHashContrasena(id, hash) {
      assert.equal(id, 7);
      guardado = hash;
      return true;
    },
  }, {
    jwtSecret: process.env.JWT_SECRET,
    sesiones: crearAlmacenSesiones(),
  });

  await servicio.iniciarSesion({
    correo: 'ana@example.com',
    contrasena: 'Password!',
  });
  assert.ok(await bcrypt.compare('Password!', guardado));
  assert.equal(Number(guardado.split('$')[2]), 10);
});

test('bloquea quince minutos tras cinco contraseñas incorrectas', async () => {
  const hash = await bcrypt.hash('Correcta!', 10);
  const sesiones = crearAlmacenSesiones();
  const servicio = crearServicioAcceso({
    async obtenerUsuarioPorCorreo() {
      return filaUsuario(hash);
    },
  }, { jwtSecret: process.env.JWT_SECRET, sesiones });

  for (let intento = 0; intento < 5; intento += 1) {
    await assert.rejects(
      servicio.iniciarSesion({ correo: 'ana@example.com', contrasena: 'Incorrecta!' }),
      (error) => error.statusCode === 401
    );
  }
  await assert.rejects(
    servicio.iniciarSesion({ correo: 'ana@example.com', contrasena: 'Correcta!' }),
    (error) => error.statusCode === 429 && error.code === 'CUENTA_BLOQUEADA'
  );
});

test('rechaza recuperación, restablecimiento y registro mientras falte soporte físico', async () => {
  const servicio = crearServicioAcceso({});
  for (const operacion of [
    () => servicio.recuperarContrasena({ correo: 'ana@example.com' }),
    () => servicio.restablecerContrasena({ token: 'token' }),
    () => servicio.registrarCliente({}),
  ]) {
    await assert.rejects(
      operacion(),
      (error) => error.statusCode === 501 && error.code === 'ESQUEMA_ACCESO_PENDIENTE'
    );
  }
});
