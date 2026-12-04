function crearRol(fila) {
  return {
    id_rol: Number(fila.id_rol),
    nombre: fila.nombre,
    descripcion: fila.descripcion ?? null,
    estado: fila.estado ?? null,
    fecha_creacion: fila.fecha_creacion,
    fecha_actualizacion: fila.fecha_actualizacion,
    id_usuario_creador: fila.id_usuario_creador == null
      ? null
      : Number(fila.id_usuario_creador),
    usuario_creador: fila.usuario_creador ?? null,
  };
}

module.exports = {
  crearRol,
};
