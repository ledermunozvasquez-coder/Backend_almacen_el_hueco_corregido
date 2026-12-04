const PDFDocument = require('pdfkit');

/**
 * Genera un comprobante interno de venta en PDF.
 *
 * Este comprobante es un documento interno de Almacén El Hueco.
 * NO es una factura electrónica ni un comprobante fiscal DIAN.
 * Los campos tributarios (subtotal, IVA, régimen) requieren TBD-03/TBD-04.
 *
 * @param {Object} venta - Venta obtenida de `servicio.obtener(id)`.
 * @returns {Promise<Buffer>} Buffer del PDF generado.
 */
function generarPdfComprobanteVenta(venta) {
  return new Promise((resolve, reject) => {
    const documento = new PDFDocument({ size: 'A4', margin: 50 });
    const fragmentos = [];
    documento.on('data', (fragmento) => fragmentos.push(fragmento));
    documento.on('error', reject);
    documento.on('end', () => resolve(Buffer.concat(fragmentos)));

    const fecha = venta.fecha ? new Date(venta.fecha).toLocaleDateString('es-CO') : 'Sin fecha';

    // Encabezado
    documento.fontSize(20).text('Almacén El Hueco', { align: 'center' });
    documento.fontSize(11).text('Medellín, Antioquia — Colombia', { align: 'center' });
    documento.moveDown();
    documento.fontSize(15).text('Comprobante Interno de Venta', { align: 'center' });
    documento.fontSize(8)
      .text('Documento de respaldo interno — No es factura electrónica ni comprobante fiscal DIAN.', {
        align: 'center',
        color: '#666666',
      });
    documento.moveDown(1.5);

    // Datos del comprobante
    documento.fontSize(10).text(`Número de comprobante: ${venta.codigo}`, { continued: false });
    documento.text(`Fecha: ${fecha}`);
    documento.text(`Estado: ${String(venta.estado).charAt(0).toUpperCase() + String(venta.estado).slice(1)}`);
    documento.text(`Tipo de transacción: ${venta.tipo_transaccion || '—'}`);
    documento.text(`Método de pago: ${venta.metodo_pago || '—'}`);
    documento.moveDown(0.5);

    // Cliente y vendedor
    documento.fontSize(10).text('Cliente:', { continued: false });
    documento.fontSize(10).text(`${venta.cliente || '—'} (Documento: ${venta.documento_cliente || '—'})`);
    documento.fontSize(10).text('Vendedor:', { continued: false });
    documento.fontSize(10).text(`${venta.vendedor || '—'}`);
    documento.moveDown(0.5);

    // Detalle de productos
    documento.fontSize(11).text('Productos:', { underline: true });
    documento.moveDown(0.3);

    const tablaY = documento.y;
    const columnas = [
      { key: 'producto', ancho: 150, titulo: 'Producto' },
      { key: 'cantidad', ancho: 60, titulo: 'Cant.' },
      { key: 'precio_unitario', ancho: 90, titulo: 'Precio Unit.' },
      { key: 'subtotal', ancho: 90, titulo: 'Subtotal' },
    ];

    // Encabezado de tabla
    documento.fontSize(8).fillColor('#333333');
    let x = 50;
    columnas.forEach((col) => {
      documento.text(col.titulo, x, tablaY, { width: col.ancho, align: col.key === 'cantidad' || col.key === 'precio_unitario' || col.key === 'subtotal' ? 'right' : 'left' });
      x += col.ancho;
    });
    documento.moveTo(50, tablaY + 16).lineTo(50 + 390, tablaY + 16).stroke();
    documento.moveDown(0.4);

    let totalLineas = 0;
    for (const detalle of venta.detalles || []) {
      x = 50;
      documento.fontSize(8);
      documento.text(detalle.producto || '—', x, documento.y, { width: 150 });
      x += 150;
      documento.text(String(detalle.cantidad), x, documento.y, { width: 60, align: 'right' });
      x += 60;
      documento.text(Number(detalle.precio_unitario || 0).toFixed(2), x, documento.y, { width: 90, align: 'right' });
      x += 90;
      documento.text(Number(detalle.subtotal || 0).toFixed(2), x, documento.y, { width: 90, align: 'right' });
      documento.moveDown(0.25);
      totalLineas += 1;
    }

    documento.moveTo(50, documento.y).lineTo(50 + 390, documento.y).stroke();
    documento.moveDown(0.5);

    // Totales
    documento.fontSize(10).text('Subtotal:', { continued: false, align: 'right' });
    documento.fontSize(10).text(Number(venta.total || 0).toFixed(2), { align: 'right' });
    documento.fontSize(8).fillColor('#666666').text('IVA y subtotal tributario: pendientes de definición (TBD-03/TBD-04).', { align: 'right' });
    documento.fillColor('#000000');
    documento.fontSize(10).text('TOTAL:', { continued: false, align: 'right' });
    documento.fontSize(11).text(Number(venta.total || 0).toFixed(2), { align: 'right' });
    documento.moveDown(1);

    // Nota legal
    documento.fontSize(7).fillColor('#666666').text(
      'Este documento es un comprobante interno de Almacén El Hueco. No constituye una factura '
      + 'electrónica ni un comprobante fiscal ante la DIAN. Los campos de subtotal, IVA y régimen '
      + 'tributario requieren una decisión de negocio aprobada (TBD-03/TBD-04).',
      { align: 'center', lineGap: 2 }
    );

    documento.end();
  });
}

module.exports = { generarPdfComprobanteVenta };
