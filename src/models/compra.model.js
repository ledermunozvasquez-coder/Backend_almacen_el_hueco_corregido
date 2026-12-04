function crearDetalleCompra(fila) {
  return {
    id_detalle: Number(fila.id_detalle),
    id_producto: Number(fila.id_producto),
    producto: fila.producto,
    cantidad: Number(fila.cantidad),
    costo_unitario: Number(fila.costo_unitario),
    subtotal: Number(fila.subtotal),
    fecha_compra: fila.fecha_compra,
  };
}

function crearCompra(fila) {
  const compra = {
    id_compra: Number(fila.id_compra),
    codigo: fila.codigo,
    id_proveedor: Number(fila.id_proveedor),
    proveedor: fila.proveedor,
    nit_proveedor: fila.nit_proveedor,
    total: Number(fila.total),
    observaciones: fila.observaciones,
    fecha_registro: fila.fecha_registro,
    fecha_actualizacion: fila.fecha_actualizacion,
    fecha_compra: null,
    metodo_pago: null,
    estado: null,
  };

  if (Array.isArray(fila.detalles)) {
    compra.detalles = fila.detalles.map(crearDetalleCompra);
  }
  return compra;
}

module.exports = {
  crearCompra,
  crearDetalleCompra,
};
