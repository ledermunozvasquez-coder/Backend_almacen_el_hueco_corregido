const PDFDocument = require('pdfkit');

function generarPdfPareto({ desde, hasta, productos, totalVendido }) {
  return new Promise((resolve, reject) => {
    const documento = new PDFDocument({ size: 'A4', margin: 48 });
    const fragmentos = [];
    documento.on('data', (fragmento) => fragmentos.push(fragmento));
    documento.on('error', reject);
    documento.on('end', () => resolve(Buffer.concat(fragmentos)));

    documento.fontSize(18).text('Almacén El Hueco', { align: 'center' });
    documento.moveDown();
    documento.fontSize(14).text('Pareto de productos vendidos');
    documento.fontSize(9)
      .text(`Periodo: ${desde} a ${hasta}`)
      .text('La rotación requiere existencia promedio histórica, no disponible en schema.sql.');
    documento.moveDown();

    for (const producto of productos) {
      documento.fontSize(9).text(
        `${producto.producto} | Unidades: ${producto.unidades_vendidas} | `
        + `Valor: ${producto.valor_vendido.toFixed(2)} | `
        + `Acumulado: ${producto.porcentaje_acumulado.toFixed(2)}%`
      );
    }
    documento.moveDown();
    documento.fontSize(12).text(`Ventas de productos: ${totalVendido.toFixed(2)}`);
    documento.end();
  });
}

module.exports = { generarPdfPareto };
