function crearProducto(fila, opciones = {}) {
  const producto = {
    id_producto: Number(fila.id_producto),
    nombre: fila.nombre,
    id_categoria: Number(fila.id_categoria),
    categoria: fila.categoria,
    precio_venta: Number(fila.precio_venta),
    estado: Number(fila.estado) === 1 ? 'activo' : 'inactivo',
    existencia_fisica: fila.existencia_fisica === null
      ? null
      : Number(fila.existencia_fisica),
    stock_minimo: fila.stock_minimo === null ? null : Number(fila.stock_minimo),
  };
  if (fila.productos) {
    producto.productos = fila.productos;
  }
  if (opciones.catalogo) {
    producto.agotado_fisicamente = Number(fila.existencia_fisica || 0) === 0;
  }
  if (fila.ultima_fecha_compra !== undefined) {
    producto.ultima_fecha_compra = fila.ultima_fecha_compra;
    producto.ultimo_proveedor = fila.ultimo_proveedor;
  }
  if (fila.ultima_venta !== undefined) {
    producto.ultima_venta = fila.ultima_venta;
  }
  return producto;
}

module.exports = {
  crearProducto,
};
