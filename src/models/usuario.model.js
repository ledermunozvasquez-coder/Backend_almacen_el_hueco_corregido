const ESTADOS = Object.freeze({
  1: 'activo',
  0: 'inactivo',
});

function nombreCompleto(...partes) {
  return partes.filter(Boolean).join(' ').trim();
}

function crearUsuario(fila) {
  return {
    id_usuario: Number(fila.id_usuario),
    nombre: nombreCompleto(fila.primer_nombre, fila.segundo_nombre),
    apellido: nombreCompleto(fila.primer_apellido, fila.segundo_apellido),
    primer_nombre: fila.primer_nombre,
    segundo_nombre: fila.segundo_nombre || null,
    primer_apellido: fila.primer_apellido,
    segundo_apellido: fila.segundo_apellido || null,
    tipo_documento: fila.tipo_documento,
    documento: fila.documento,
    correo: typeof fila.correo === 'string' ? fila.correo.trim() : fila.correo,
    celular: fila.celular,
    direccion: fila.direccion,
    id_rol: Number(fila.id_rol),
    rol: fila.rol || null,
    estado: ESTADOS[Number(fila.estado)] || fila.estado,
  };
}

module.exports = {
  crearUsuario,
};
