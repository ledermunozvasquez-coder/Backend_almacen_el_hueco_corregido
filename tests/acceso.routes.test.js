const test = require('node:test');
const assert = require('node:assert/strict');
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret-for-unit-tests-32chars';

const express = require('express');
const jwt = require('jsonwebtoken');
const crearRutasAcceso = require('../src/routes/acceso.routes').crearRutasAcceso;
const crearAutenticar = require('../src/middlewares/autenticar.middleware');
const manejarErrores = require('../src/middlewares/manejar-errores.middleware');
const { crearAlmacenSesiones } = require('../src/utils/sesiones');

test('rutas de acceso autentican, bloquean credenciales inválidas e invalidan la sesión', async (t) => {
  const sesiones = crearAlmacenSesiones();
  const repository = {
    async obtenerUsuarioPorCorreo(correo) {
      return {
        id_usuario: 7,
        tipo_documento: 'CC',
        documento: '12345678',
        primer_nombre: 'Ana',
        segundo_nombre: null,
        primer_apellido: 'Pérez',
        segundo_apellido: null,
        correo,
        celular: '3001234567',
        direccion: 'Calle 1',
        id_rol: 2,
        rol: 'Vendedor',
        estado: 1,
        hash_contrasena: '$2b$10$fake-hash',
      };
    },
  };
  const app = express();
  app.use(express.json());
  app.use('/api/v1', crearRutasAcceso({
    repository,
    jwtSecret: process.env.JWT_SECRET,
    sesiones,
    crearId: () => 'session-route',
    passwordHasher: { async compare() { return true; } },
  }));
  app.get(
    '/api/v1/test-protegido',
    crearAutenticar(process.env.JWT_SECRET, { sesiones }),
    (req, res) => res.status(200).json({ ok: true })
  );
  app.use(manejarErrores);

  const server = app.listen(0);
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;

  const credencialesInvalidas = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo: 'no-es-correo' }),
  });
  assert.equal(credencialesInvalidas.status, 422);

  const iniciado = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo: 'ana@example.com', contrasena: 'Password!' }),
  });
  assert.equal(iniciado.status, 200);
  const sesion = await iniciado.json();
  assert.equal(sesion.data.mensaje, 'Sesión iniciada');
  assert.equal(Object.hasOwn(sesion.data.usuario, 'hash_contrasena'), false);

  const cerrado = await fetch(`${baseUrl}/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${sesion.data.token}` },
  });
  assert.equal(cerrado.status, 200);

  const revocado = await fetch(`${baseUrl}/test-protegido`, {
    headers: { Authorization: `Bearer ${sesion.data.token}` },
  });
  assert.equal(revocado.status, 401);
  assert.equal((await revocado.json()).error.code, 'TOKEN_REVOCADO');

  const expirado = jwt.sign(
    { sub: '7', jti: 'expired-session' },
    process.env.JWT_SECRET,
    { expiresIn: -1 }
  );
  const logoutExpirado = await fetch(`${baseUrl}/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${expirado}` },
  });
  assert.equal(logoutExpirado.status, 200);

  const registro = await fetch(`${baseUrl}/auth/registro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nombre: 'Ana',
      apellido: 'Pérez',
      tipo_documento: 'CC',
      documento: '12345678',
      correo: 'ana@example.com',
      celular: '3001234567',
      direccion: 'Calle 1',
      ciudad: 'Medellín',
      contrasena: 'Password!',
      confirmar_contrasena: 'Password!',
      autorizacion_datos: true,
    }),
  });
  assert.equal(registro.status, 501);
  assert.equal((await registro.json()).error.code, 'ESQUEMA_ACCESO_PENDIENTE');
});
