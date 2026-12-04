function crearPermiso(fila) {
  return {
    id_permiso: Number(fila.id_permiso),
    nombre: fila.nombre,
    descripcion: fila.descripcion ?? null,
    estado: fila.estado ?? null,
    fecha_creacion: fila.fecha_creacion,
    fecha_actualizacion: fila.fecha_actualizacion,
  };
}

module.exports = {
  crearPermiso,
};
