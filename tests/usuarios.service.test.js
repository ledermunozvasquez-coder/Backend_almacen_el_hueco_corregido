const test = require('node:test');
const assert = require('node:assert/strict');
const { crearServicioUsuarios } = require('../src/services/usuarios.service');

function filaUsuario(overrides = {}) {
  return {
    id_usuario: 4,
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
    ...overrides,
  };
}

test('crear valida el rol, cifra la contraseña y nunca la devuelve', async () => {
  let datosInsertados;
  const servicio = crearServicioUsuarios({
    async ejecutarTransaccion(operacion) {
      return operacion({});
    },
    async existeRol(id) {
      return id === 2;
    },
    async crear(datos) {
      datosInsertados = datos;
      return filaUsuario();
    },
  }, {
    async hash(password, rounds) {
      assert.equal(password, 'Password!');
      assert.equal(rounds, 10);
      return '$2b$10$hash';
    },
  });

  const resultado = await servicio.crear({
    nombre: 'Ana',
    apellido: 'Pérez',
    tipo_documento: 'CC',
    documento: '12345678',
    correo: 'ana@example.com',
    celular: '3001234567',
    direccion: 'Calle 1',
    contrasena: 'Password!',
    id_rol: '2',
  });

  assert.equal(datosInsertados.contrasena, '$2b$10$hash');
  assert.equal(datosInsertados.primer_nombre, 'Ana');
  assert.equal(resultado.nombre, 'Ana');
  assert.equal(Object.hasOwn(resultado, 'contrasena'), false);
});

test('crear informa rol inválido y correo/documento duplicados', async () => {
  const datos = {
    nombre: 'Ana',
    apellido: 'Pérez',
    id_rol: 9,
    contrasena: 'Password!',
  };
  const servicioRol = crearServicioUsuarios({
    async existeRol() {
      return false;
    },
  }, { async hash() { return 'hash'; } });
  await assert.rejects(
    servicioRol.crear(datos),
    (error) => error.statusCode === 422 && error.code === 'ROL_INVALIDO'
  );

  const servicioDuplicado = crearServicioUsuarios({
    async ejecutarTransaccion(operacion) {
      return operacion({});
    },
    async existeRol() {
      return true;
    },
    async crear() {
      const error = new Error('duplicate');
      error.code = 'ER_DUP_ENTRY';
      throw error;
    },
  }, { async hash() { return 'hash'; } });
  await assert.rejects(
    servicioDuplicado.crear({ ...datos, id_rol: 2 }),
    (error) => error.statusCode === 409 && error.code === 'USUARIO_DUPLICADO'
  );
});

test('perfil propio rechaza documento y rol, y permite cambiar datos personales', async () => {
  let actualizacion;
  const servicio = crearServicioUsuarios({
    async obtenerPorId() {
      return filaUsuario();
    },
    async actualizar(id, datos) {
      actualizacion = { id, datos };
      return filaUsuario({ primer_nombre: datos.primer_nombre || 'Ana' });
    },
  }, { async hash() { return 'bcrypt-hash'; } });

  await assert.rejects(
    servicio.actualizarMiPerfil(4, { documento: '12345678' }),
    (error) => error.statusCode === 403
      && error.code === 'CAMPOS_PERFIL_NO_PERMITIDOS'
  );

  await servicio.actualizarMiPerfil(4, { nombre: 'Ana María' });
  assert.equal(actualizacion.id, 4);
  assert.deepEqual(actualizacion.datos, { primer_nombre: 'Ana María' });
});

test('el perfil propio rechaza cuentas inactivas', async () => {
  const servicio = crearServicioUsuarios({
    async obtenerPorId() {
      return filaUsuario({ estado: 0 });
    },
  });
  await assert.rejects(
    servicio.obtenerMiPerfil(4),
    (error) => error.statusCode === 401 && error.code === 'CUENTA_INACTIVA'
  );
});

test('eliminación se bloquea porque schema.sql no registra todas sus dependencias', async () => {
  const servicio = crearServicioUsuarios({});
  await assert.rejects(
    servicio.eliminar(4),
    (error) => error.statusCode === 501
      && error.code === 'ESQUEMA_USUARIOS_PENDIENTE'
      && error.details.dependencias_no_relacionadas.length === 2
  );
});

test('reporte normaliza filtros y conserva totales', async () => {
  let filtros;
  const servicio = crearServicioUsuarios({
    async listarParaReporte(valor) {
      filtros = valor;
      return { data: [filaUsuario()], totales: { total: 1, activos: 1, inactivos: 0 } };
    },
  });

  const resultado = await servicio.generarReporte({ rol: '2', estado: 'activo' });
  assert.deepEqual(filtros, { rol: 2, estado: 1 });
  assert.deepEqual(resultado.totales, { total: 1, activos: 1, inactivos: 0 });
});
