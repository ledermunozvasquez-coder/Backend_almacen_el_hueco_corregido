function crearProveedor(fila) {
  const nombreRegistrado = [
    fila.primer_nombre,
    fila.segundo_nombre,
    fila.primer_apellido,
    fila.segundo_apellido,
  ].filter(Boolean).join(' ');

  const proveedor = {
    id_proveedor: Number(fila.id_proveedor),
    nit: fila.nit,
    tipo_documento: fila.tipo_documento,
    documento: fila.documento,
    nombre_registrado: nombreRegistrado,
    razon_social: null,
    telefono: fila.telefono,
    correo: fila.correo,
    regimen: null,
    ciudad: null,
    ubicacion: null,
    direccion: null,
    nombre_contacto: null,
    apellido_contacto: null,
    tipo_documento_contacto: null,
    documento_contacto: null,
    categoria_productos: null,
    estado: null,
    fecha_creacion: fila.fecha_creacion,
    fecha_actualizacion: fila.fecha_actualizacion,
  };

  if (Array.isArray(fila.ultimas_compras)) {
    proveedor.ultimas_compras = fila.ultimas_compras.map((compra) => ({
      ...compra,
      id_compra: Number(compra.id_compra),
      total: Number(compra.total),
    }));
  }

  return proveedor;
}

module.exports = {
  crearProveedor,
};
