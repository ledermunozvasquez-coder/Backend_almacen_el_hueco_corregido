const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');

async function generarPdf(reporte) {
  return new Promise((resolve, reject) => {
    const documento = new PDFDocument({ margin: 40 });
    const partes = [];
    documento.on('data', (parte) => partes.push(parte));
    documento.once('error', reject);
    documento.once('end', () => resolve(Buffer.concat(partes)));

    documento.fontSize(18).text('Reporte de usuarios');
    documento.moveDown();
    documento.fontSize(10).text(`Total: ${reporte.totales.total}`);
    documento.text(`Activos: ${reporte.totales.activos}`);
    documento.text(`Inactivos: ${reporte.totales.inactivos}`);
    documento.moveDown();
    reporte.data.forEach((usuario) => {
      documento.text(
        `${usuario.nombre} ${usuario.apellido} | ${usuario.correo} | ${usuario.rol} | ${usuario.estado}`
      );
    });
    documento.end();
  });
}

async function generarExcel(reporte) {
  const libro = new ExcelJS.Workbook();
  const hoja = libro.addWorksheet('Usuarios');
  hoja.columns = [
    { header: 'Nombre', key: 'nombre', width: 26 },
    { header: 'Apellido', key: 'apellido', width: 26 },
    { header: 'Documento', key: 'documento', width: 20 },
    { header: 'Correo', key: 'correo', width: 32 },
    { header: 'Celular', key: 'celular', width: 18 },
    { header: 'Rol', key: 'rol', width: 20 },
    { header: 'Estado', key: 'estado', width: 14 },
  ];
  reporte.data.forEach((usuario) => hoja.addRow(usuario));
  hoja.addRow([]);
  hoja.addRow(['Total', reporte.totales.total]);
  hoja.addRow(['Activos', reporte.totales.activos]);
  hoja.addRow(['Inactivos', reporte.totales.inactivos]);
  return libro.xlsx.writeBuffer();
}

module.exports = {
  generarPdf,
  generarExcel,
};
