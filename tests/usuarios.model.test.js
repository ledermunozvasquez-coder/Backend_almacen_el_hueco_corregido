const test = require('node:test');
const assert = require('node:assert/strict');
const { crearUsuario } = require('../src/models/usuario.model');

test('crearUsuario expone los datos de cuenta sin incluir la contraseña', () => {
  const usuario = crearUsuario({
    id_usuario: 7,
    tipo_documento: 'CC',
    documento: '12345678',
    primer_nombre: 'Ana',
    segundo_nombre: 'María',
    primer_apellido: 'Pérez',
    segundo_apellido: null,
    correo: ' ana@example.com ',
    celular: '3001234567',
    direccion: 'Calle 1',
    id_rol: 2,
    rol: 'Vendedor',
    estado: 1,
    contrasenia: 'hash-no-exponer',
  });

  assert.equal(usuario.nombre, 'Ana María');
  assert.equal(usuario.apellido, 'Pérez');
  assert.equal(usuario.estado, 'activo');
  assert.equal(usuario.correo, 'ana@example.com');
  assert.equal(Object.hasOwn(usuario, 'contrasenia'), false);
  assert.equal(Object.hasOwn(usuario, 'ubicacion'), false);
});
