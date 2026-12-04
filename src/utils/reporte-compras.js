const PDFDocument = require('pdfkit');

function generarPdfCompra(compra) {
  return new Promise((resolve, reject) => {
    const documento = new PDFDocument({ size: 'A4', margin: 48 });
    const fragmentos = [];
    documento.on('data', (fragmento) => fragmentos.push(fragmento));
    documento.on('error', reject);
    documento.on('end', () => resolve(Buffer.concat(fragmentos)));

    documento.fontSize(18).text('Almacén El Hueco', { align: 'center' });
    documento.moveDown();
    documento.fontSize(14).text(`Compra ${compra.codigo}`);
    documento.fontSize(10)
      .text(`Fecha de registro: ${compra.fecha_registro || 'No disponible'}`)
      .text(`Proveedor: ${compra.proveedor || 'No disponible'}`)
      .text(`NIT: ${compra.nit_proveedor || 'No disponible'}`)
      .text('Método de pago: No disponible en el esquema físico')
      .text('Estado: No disponible en el esquema físico');
    documento.moveDown();
    documento.fontSize(11).text('Productos comprados');
    documento.moveDown(0.5);

    for (const detalle of compra.detalles || []) {
      documento.fontSize(9).text(
        `${detalle.producto} | Cantidad: ${detalle.cantidad} | `
        + `Costo unitario: ${detalle.costo_unitario.toFixed(2)} | `
        + `Subtotal: ${detalle.subtotal.toFixed(2)}`
      );
    }

    documento.moveDown();
    documento.fontSize(12).text(`Total: ${compra.total.toFixed(2)}`);
    documento.end();
  });
}

function generarPdfPeriodo({ mes, compras, total }) {
  return new Promise((resolve, reject) => {
    const documento = new PDFDocument({ size: 'A4', margin: 48 });
    const fragmentos = [];
    documento.on('data', (fragmento) => fragmentos.push(fragmento));
    documento.on('error', reject);
    documento.on('end', () => resolve(Buffer.concat(fragmentos)));

    documento.fontSize(18).text('Almacén El Hueco', { align: 'center' });
    documento.moveDown();
    documento.fontSize(14).text(`Reporte de compras — ${mes}`);
    documento.fontSize(9)
      .text('Fecha usada: fecha de registro física (Compras.fecha_creacion)')
      .text('El estado y método de pago no están disponibles en schema.sql');
    documento.moveDown();

    for (const compra of compras) {
      documento.fontSize(9).text(
        `${compra.codigo} | ${compra.fecha_registro || 'Sin fecha'} | `
        + `${compra.proveedor || 'Proveedor no disponible'} | `
        + `${compra.total.toFixed(2)}`
      );
    }

    documento.moveDown();
    documento.fontSize(12).text(`Total del periodo: ${total.toFixed(2)}`);
    documento.end();
  });
}

module.exports = {
  generarPdfCompra,
  generarPdfPeriodo,
};
