function nombreRegistrado(cliente) {
  return [
    cliente.primer_nombre,
    cliente.segundo_nombre,
    cliente.primer_apellido,
    cliente.segundo_apellido,
  ].filter(Boolean).join(' ');
}

function crearCliente(fila) {
  return {
    id_cliente: Number(fila.id_cliente),
    tipo_documento: fila.tipo_documento,
    documento: fila.documento,
    nombre_registrado: nombreRegistrado(fila),
    primer_nombre: fila.primer_nombre,
    segundo_nombre: fila.segundo_nombre,
    primer_apellido: fila.primer_apellido,
    segundo_apellido: fila.segundo_apellido,
    tipo_cliente: fila.tipo_cliente,
    porcentaje_tipo_cliente: Number(fila.porcentaje_tipo_cliente),
    telefono: fila.telefono,
    correo: fila.correo,
    fecha_creacion: fila.fecha_creacion,
    fecha_actualizacion: fila.fecha_actualizacion,
    estado: Number(fila.estado_cliente) === 1 ? 'activo' : 'inactivo',
    razon_social: null,
    direccion: null,
    ciudad: null,
    id_vendedor_asignado: null,
    acepta_tratamiento_datos: null,
  };
}

module.exports = { crearCliente };
