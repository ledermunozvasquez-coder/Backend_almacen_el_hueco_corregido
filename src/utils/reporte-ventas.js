const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');

function generarPdfVentas({ ventas, total }) {
  return new Promise((resolve, reject) => {
    const documento = new PDFDocument({ size: 'A4', margin: 48 });
    const fragmentos = [];
    documento.on('data', (fragmento) => fragmentos.push(fragmento));
    documento.on('error', reject);
    documento.on('end', () => resolve(Buffer.concat(fragmentos)));

    documento.fontSize(18).text('Almacén El Hueco', { align: 'center' });
    documento.moveDown();
    documento.fontSize(14).text('Reporte de ventas');
    documento.fontSize(9)
      .text('Datos físicos de Ventas; subtotal e IVA no existen en schema.sql');
    documento.moveDown();

    for (const venta of ventas) {
      documento.fontSize(9).text(
        `${venta.codigo} | ${venta.fecha || 'Sin fecha'} | `
        + `${venta.cliente || 'Cliente no disponible'} | `
        + `${venta.metodo_pago || 'Método no disponible'} | `
        + `${venta.estado} | ${venta.total.toFixed(2)}`
      );
    }
    documento.moveDown();
    documento.fontSize(12).text(`Total reportado: ${total.toFixed(2)}`);
    documento.end();
  });
}

async function generarExcelVentas({ ventas, campos }) {
  const libro = new ExcelJS.Workbook();
  const hoja = libro.addWorksheet('Ventas');
  hoja.columns = campos.map((campo) => ({
    header: campo,
    key: campo,
    width: Math.max(campo.length + 2, 16),
  }));
  for (const venta of ventas) {
    hoja.addRow(Object.fromEntries(
      campos.map((campo) => [campo, venta[campo] == null ? '' : venta[campo]])
    ));
  }
  return libro.xlsx.writeBuffer();
}

module.exports = { generarPdfVentas, generarExcelVentas };
