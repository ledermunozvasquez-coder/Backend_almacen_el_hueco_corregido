const test = require('node:test');
const assert = require('node:assert/strict');
const {
  crearServicioIndicadores,
  rangoPeriodo,
} = require('../src/services/indicadores.service');
const { generarPdfPareto } = require('../src/utils/reporte-indicadores');

test('convierte periodos semanales, mensuales, trimestrales y anuales a rangos', () => {
  assert.equal(rangoPeriodo('2026-10').desde, '2026-10-01 00:00:00');
  assert.equal(rangoPeriodo('2026-Q4').hasta, '2027-01-01 00:00:00');
  assert.equal(rangoPeriodo('2026').hasta, '2027-01-01 00:00:00');
  assert.equal(rangoPeriodo('2026-W01').desde, '2025-12-29 00:00:00');
  assert.throws(() => rangoPeriodo('2025-W53'), {
    code: 'PERIODO_INVALIDO',
  });
});

test('compara varios periodos y representa variación indeterminada como N/A', async () => {
  const llamadas = [];
  const servicio = crearServicioIndicadores({
    async consultarPeriodo(rango) {
      llamadas.push(rango);
      return {
        total_ventas: llamadas.length === 1 ? 0 : 250,
        semanas: [],
      };
    },
  });
  const resultado = await servicio.ventasComparativo({
    periodos: '2026-09,2026-10',
  });
  assert.equal(llamadas.length, 2);
  assert.equal(resultado.data[1].variacion_porcentual, 'N/A');
  await assert.rejects(servicio.ventasComparativo({ periodos: '2026-10' }), {
    statusCode: 422,
    code: 'PERIODOS_INVALIDOS',
  });
  await assert.rejects(servicio.ventasComparativo({
    periodos: '2026-10,2026-11',
    vendedor: '2',
  }), {
    statusCode: 501,
    code: 'ESQUEMA_INDICADORES_PENDIENTE',
  });
});

test('calcula pareto de ventas, comunica rotación no disponible y exporta PDF', async () => {
  let contenidoPdf;
  const servicio = crearServicioIndicadores({
    async listarVentasProducto() {
      return [
        { id_producto: 1, producto: 'A', unidades_vendidas: 5, valor_vendido: 80 },
        { id_producto: 2, producto: 'B', unidades_vendidas: 2, valor_vendido: 20 },
      ];
    },
  }, {
    async generarPdfPareto(datos) {
      contenidoPdf = datos;
      return Buffer.from('%PDF-pareto');
    },
  });
  const resultado = await servicio.paretoProductos({
    desde: '2026-10-01',
    hasta: '2026-10-31',
  });
  assert.equal(resultado.data.length, 1);
  assert.equal(resultado.data[0].porcentaje_acumulado, 80);
  assert.equal(resultado.data[0].rotacion, null);
  assert.equal(resultado.meta.rotacion_disponible, false);

  const pdf = await servicio.paretoProductos({
    desde: '2026-10-01',
    hasta: '2026-10-31',
    formato: 'pdf',
  });
  assert.equal(pdf.archivo.contenido.toString(), '%PDF-pareto');
  assert.equal(contenidoPdf.totalVendido, 100);
});

test('categorías y compras/existencias quedan limitadas a columnas físicas', async () => {
  const servicio = crearServicioIndicadores({
    async listarVentasPorCategoria() {
      return [{
        id_categoria: 2,
        categoria: 'Jeans',
        unidades_vendidas: '3',
        valor_vendido: '600',
      }];
    },
    async consultarTotalesMes() {
      return { total_compras: 500, total_ventas: 700 };
    },
    async listarExistenciasPorCategoria() {
      return [{ id_categoria: 2, categoria: 'Jeans', unidades_en_existencia: '9' }];
    },
  });
  const categoria = await servicio.ventasCategoria({
    desde: '2026-10-01',
    hasta: '2026-10-31',
  });
  assert.equal(categoria.data[0].unidades_vendidas, 3);

  const resumen = await servicio.comprasGanancias({ mes: '2026-10' });
  assert.equal(resumen.data.compras_mes, 500);
  assert.equal(resumen.data.comparativo_mensual[3].ganancia_bruta, null);
  assert.equal(resumen.data.categorias_por_existencias[0].unidades_en_existencia, 9);
  assert.equal(resumen.meta.ganancia_bruta_disponible, false);
});

test('genera PDF de Pareto como documento binario', async () => {
  const pdf = await generarPdfPareto({
    desde: '2026-10-01',
    hasta: '2026-10-31',
    productos: [{
      producto: 'Jean',
      unidades_vendidas: 2,
      valor_vendido: 100,
      porcentaje_acumulado: 100,
    }],
    totalVendido: 100,
  });
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
});
