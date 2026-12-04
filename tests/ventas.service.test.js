const test = require('node:test');
const assert = require('node:assert/strict');
const { crearServicioVentas } = require('../src/services/ventas.service');

function filaVenta(id = 1) {
  return {
    id_venta: id,
    codigo: `VT-${id}`,
    id_cliente: 2,
    cliente: 'Cliente Mostrador',
    documento_cliente: '123',
    fecha: '2026-09-08',
    total: '100',
    pago: '100',
    saldo_pendiente: '0',
    tipo_transaccion: 'Contado',
    metodo_pago: 'Efectivo',
    estado: 'ACTIVA',
    detalles: [],
  };
}

test('listar normaliza filtros y comunica qué atributos no existen', async () => {
  let filtros;
  const servicio = crearServicioVentas({
    async listar(valor) {
      filtros = valor;
      return { data: [filaVenta()], meta: { page: 1, limit: 10, total: 1 } };
    },
    async obtenerPorId() { return null; },
  });
  const resultado = await servicio.listar({ q: ' VT-1 ', cliente: ' Ana ' });

  assert.equal(filtros.q, 'VT-1');
  assert.equal(filtros.cliente, 'Ana');
  assert.equal(resultado.data[0].iva, null);
  assert.equal(resultado.meta.total_origen, 'Ventas.valor_total');
  await assert.rejects(servicio.obtener(99), {
    statusCode: 404,
    code: 'VENTA_NO_ENCONTRADA',
  });
});

test('genera reportes con campos permitidos y bloquea los no físicos', async () => {
  let camposPdf;
  const servicio = crearServicioVentas({
    async listarParaReporte() { return [filaVenta()]; },
  }, {
    async generarPdfVentas({ ventas, total }) {
      camposPdf = { ventas, total };
      return Buffer.from('%PDF-test');
    },
    async generarExcelVentas({ campos }) {
      return Buffer.from(campos.join(','));
    },
  });

  const pdf = await servicio.generarReporte({
    formato: 'pdf',
    desde: '2026-09-01',
    hasta: '2026-09-30',
  });
  assert.equal(pdf.contenido.toString(), '%PDF-test');
  assert.equal(camposPdf.total, 100);

  const excel = await servicio.generarReporte({
    formato: 'xlsx',
    campos: 'codigo,total',
  });
  assert.equal(excel.contenido.toString(), 'codigo,total');

  await assert.rejects(servicio.generarReporte({
    formato: 'xlsx',
    campos: 'codigo,iva',
  }), {
    statusCode: 501,
    code: 'ESQUEMA_VENTAS_PENDIENTE',
  });
  await assert.rejects(servicio.generarReporte({ formato: 'xlsx' }), {
    statusCode: 422,
    code: 'CAMPOS_REPORTE_REQUERIDOS',
  });
});

test('crea una venta en proceso con el margen del tipo de cliente sin descontar stock', async () => {
  let ventaInsertada;
  let detalleInsertado;
  let validacionStock;
  let transaccionEjecutada = false;
  const repository = {
    async ejecutarTransaccion(operacion) {
      transaccionEjecutada = true;
      return operacion({
        async execute(sql) {
          if (sql.includes('FROM Clientes')) {
            return [[{ id: 2, estado_cliente: 1, porcentaje_margen: '25.00' }]];
          }
          if (sql.includes('FROM Metodos_de_pago')) return [[{ id: 1 }]];
          if (sql.includes('FROM Producto')) {
            return [[{ id: 4, precio_compra: '20.00' }]];
          }
          throw new Error(`Consulta inesperada: ${sql}`);
        },
      });
    },
    async insertar(datos) {
      ventaInsertada = datos;
      return 10;
    },
    async insertarDetalle(datos) { detalleInsertado = datos; },
    async obtenerPorId() { return filaVenta(10); },
  };
  const inventario = {
    async verificarDisponible(datos) { validacionStock = datos; },
    async registrarSalida() { assert.fail('El stock no se descuenta antes de confirmar'); },
  };
  const servicio = crearServicioVentas(repository, {}, inventario);

  const resultado = await servicio.crear({
    id_cliente: 2,
    metodo_pago: 'efectivo',
    productos: [{ id_producto: 4, cantidad: 2 }],
  }, { id: 7 });

  assert.equal(transaccionEjecutada, true);
  assert.equal(ventaInsertada.valor_total, 50);
  assert.equal(ventaInsertada.estado, 'EN_PROCESO');
  assert.equal(ventaInsertada.pago, 0);
  assert.equal(ventaInsertada.saldo_pendiente, 50);
  assert.equal(ventaInsertada.id_vendedor, 7);
  assert.equal(resultado.data.id_venta, 10);
  assert.equal(validacionStock.idProducto, 4);
  assert.equal(validacionStock.cantidad, 2);
  assert.equal(detalleInsertado.costo_unitario, 20);
});

test('no permite crear ventas para clientes inactivos', async () => {
  const servicio = crearServicioVentas({
    async ejecutarTransaccion(operacion) {
      return operacion({
        async execute(sql) {
          if (sql.includes('FROM Clientes')) return [[{
            id: 2,
            estado_cliente: 0,
            porcentaje_margen: 25,
          }]];
          throw new Error(`Consulta inesperada: ${sql}`);
        },
      });
    },
  });
  await assert.rejects(servicio.crear({ id_cliente: 2, productos: [] }, { id: 7 }), {
    statusCode: 409,
    code: 'CLIENTE_INACTIVO',
  });
});

test('confirma una venta en proceso y descuenta inventario dentro de la transacción', async () => {
  const consultas = [];
  const salidas = [];
  const repository = {
    async ejecutarTransaccion(operacion) {
      return operacion({
        async execute(sql, parametros = []) {
          consultas.push({ sql, parametros });
          if (sql.includes('FROM Ventas')) return [[{
            id: 10,
            codigo: 'VEN-10',
            valor_total: '50.00',
            estado: 'EN_PROCESO',
          }]];
          if (sql.includes('FROM Detalle_Venta')) return [[{
            id_producto: 4,
            cantidad: 2,
          }]];
          if (sql.includes('UPDATE Ventas')) return [{ affectedRows: 1 }];
          throw new Error(`Consulta inesperada: ${sql}`);
        },
      });
    },
    async obtenerPorId() { return filaVenta(10); },
  };
  const inventario = {
    async registrarSalida(datos) { salidas.push(datos); },
  };
  const servicio = crearServicioVentas(repository, {}, inventario);
  const resultado = await servicio.confirmar(10, { id: 7 });

  assert.equal(resultado.data.id_venta, 10);
  assert.equal(salidas.length, 1);
  assert.deepEqual(
    { idProducto: salidas[0].idProducto, cantidad: salidas[0].cantidad, idUsuario: salidas[0].idUsuario },
    { idProducto: 4, cantidad: 2, idUsuario: 7 }
  );
  assert.ok(consultas.some(({ sql, parametros }) => (
    sql.includes("SET estado = 'ACTIVA'") && parametros[0] === 50
  )));
});

test('agrega y quita líneas solo en ventas en proceso y recalcula el total', async () => {
  const venta = { id: 12, Clientes_id: 2, estado: 'EN_PROCESO', valor_total: 0 };
  const detalles = [];
  const repository = {
    async ejecutarTransaccion(operacion) {
      return operacion({
        async execute(sql, parametros = []) {
          if (sql.includes('FROM Ventas')) return [[{ ...venta }]];
          if (sql.includes('FROM Clientes')) return [[{
            id: 2,
            estado_cliente: 1,
            porcentaje_margen: 25,
          }]];
          if (sql.includes('FROM Producto')) return [[{
            id: 4,
            precio_compra: '20.00',
            estado: 1,
          }]];
          if (sql.includes('precio_unitario') && sql.includes('FROM Detalle_Venta')) {
            return [detalles
              .filter((linea) => linea.Producto_id === Number(parametros[1]))
              .map((linea) => ({
                id: linea.id,
                cantidad: linea.cantidad,
                precio_unitario: linea.precio_unitario,
              }))];
          }
          if (sql.includes('UPDATE Detalle_Venta')) {
            const linea = detalles.find((item) => item.id === Number(parametros[3]));
            linea.cantidad = Number(parametros[0]);
            linea.precio_total = Number(parametros[1]) * Number(parametros[2]);
            return [{ affectedRows: 1 }];
          }
          if (sql.includes('UPDATE Ventas')) {
            venta.valor_total = detalles.reduce((total, linea) => total + linea.precio_total, 0);
            return [{ affectedRows: 1 }];
          }
          if (sql.includes('DELETE FROM Detalle_Venta')) {
            const indice = detalles.findIndex((item) => item.id === Number(parametros[0]));
            detalles.splice(indice, 1);
            return [{ affectedRows: 1 }];
          }
          if (sql.includes('SELECT id FROM Detalle_Venta')) {
            const linea = detalles.find((item) => (
              item.Producto_id === Number(parametros[1])
            ));
            return [linea ? [{ id: linea.id }] : []];
          }
          throw new Error(`Consulta inesperada: ${sql}`);
        },
      });
    },
    async insertarDetalle(datos) {
      detalles.push({ id: detalles.length + 1, ...datos });
    },
    async obtenerPorId() {
      return {
        ...filaVenta(12),
        estado: venta.estado,
        total: venta.valor_total,
        detalles: detalles.map((linea) => ({
          id_detalle: linea.id,
          id_producto: linea.Producto_id,
          producto: 'Camiseta',
          cantidad: linea.cantidad,
          precio_unitario: linea.precio_unitario,
          subtotal: linea.precio_total,
        })),
      };
    },
  };
  const inventario = {
    async verificarDisponible({ cantidad }) {
      assert.ok(cantidad > 0);
    },
  };
  const servicio = crearServicioVentas(repository, {}, inventario);

  await servicio.agregarProducto(12, { id_producto: 4, cantidad: 2 }, { id: 7 });
  assert.equal(venta.valor_total, 50);
  await servicio.agregarProducto(12, { id_producto: 4, cantidad: 1 }, { id: 7 });
  assert.equal(detalles[0].cantidad, 3);
  assert.equal(venta.valor_total, 75);
  const actualizada = await servicio.quitarProducto(12, 4, { id: 7 });
  assert.equal(detalles.length, 0);
  assert.equal(venta.valor_total, 0);
  assert.equal(actualizada.data.detalles.length, 0);

  venta.estado = 'ACTIVA';
  await assert.rejects(
    servicio.agregarProducto(12, { id_producto: 4, cantidad: 1 }, { id: 7 }),
    { statusCode: 409, code: 'VENTA_NO_MODIFICABLE' }
  );
});

test('factura el pedido una sola vez y consume la reserva dentro de la transacción', async () => {
  let ventaInsertada;
  let salidaRegistrada;
  let ventaExistente = false;
  const repository = {
    async ejecutarTransaccion(operacion) {
      return operacion({
        async execute(sql) {
          if (sql.includes('FROM Pedidos p')) {
            return [[{
              id: 8,
              codigo: 'PED-008',
              Clientes_id: 2,
              metodo_pago: 'efectivo',
              credito_id: null,
              estado: 'confirmado',
            }]];
          }
          if (sql.includes('information_schema.COLUMNS')) return [[{ existe: 1 }]];
          if (sql.includes('SELECT id FROM Ventas WHERE pedido_id')) {
            return [ventaExistente ? [{ id: 30 }] : []];
          }
          if (sql.includes('FROM Detalle_pedido')) {
            return [[{
              Producto_id: 4,
              cantidad: 2,
              precio_unitario: '25.00',
              precio_total: '50.00',
            }]];
          }
          if (sql.includes('FROM Abonos')) return [[{ pagado: '50.00' }]];
          if (sql.includes('FROM Metodos_de_pago')) return [[{ id: 1 }]];
          throw new Error(`Consulta inesperada: ${sql}`);
        },
      });
    },
    async insertar(datos) {
      ventaInsertada = datos;
      return 30;
    },
    async insertarDetalle() {},
    async obtenerPorId() { return filaVenta(30); },
  };
  const inventario = {
    async registrarSalida(datos) { salidaRegistrada = datos; },
  };
  const servicio = crearServicioVentas(repository, {}, inventario);
  const resultado = await servicio.facturarPedido(8, { id: 7 });

  assert.equal(resultado.data.id_venta, 30);
  assert.equal(ventaInsertada.pedido_id, 8);
  assert.equal(ventaInsertada.id_vendedor, 7);
  assert.equal(ventaInsertada.pago, 50);
  assert.equal(ventaInsertada.saldo_pendiente, 0);
  assert.equal(salidaRegistrada.reservada, true);

  ventaExistente = true;
  await assert.rejects(servicio.facturarPedido(8, { id: 7 }), {
    statusCode: 409,
    code: 'PEDIDO_YA_FACTURADO',
  });
});

test('no factura un pedido sin crédito con saldo pendiente', async () => {
  const repository = {
    async ejecutarTransaccion(operacion) {
      return operacion({
        async execute(sql) {
          if (sql.includes('FROM Pedidos p')) return [[{
            id: 8,
            codigo: 'PED-008',
            Clientes_id: 2,
            metodo_pago: 'efectivo',
            credito_id: null,
            estado: 'confirmado',
          }]];
          if (sql.includes('information_schema.COLUMNS')) return [[{ existe: 1 }]];
          if (sql.includes('SELECT id FROM Ventas WHERE pedido_id')) return [[]];
          if (sql.includes('FROM Detalle_pedido')) return [[{
            Producto_id: 4,
            cantidad: 2,
            precio_unitario: '25.00',
            precio_total: '50.00',
          }]];
          if (sql.includes('FROM Abonos')) return [[{ pagado: '20.00' }]];
          throw new Error(`Consulta inesperada: ${sql}`);
        },
      });
    },
  };
  const servicio = crearServicioVentas(repository);
  await assert.rejects(servicio.facturarPedido(8, { id: 7 }), {
    statusCode: 409,
    code: 'PEDIDO_CON_SALDO_PENDIENTE_SIN_CREDITO',
  });
});

test('anula ventas transaccionalmente y restaura la reserva de un pedido abierto', async () => {
  const movimientos = [];
  const repository = {
    async ejecutarTransaccion(operacion) {
      return operacion({
        async execute(sql) {
          if (sql.includes('FROM Ventas')) {
            return [[{ id: 10, codigo: 'VEN-10', pedido_id: 8, estado: 'ACTIVA' }]];
          }
          if (sql.includes('FROM Detalle_Venta')) {
            return [[{ id_producto: 4, cantidad: 2 }]];
          }
          if (sql.includes('FROM Pedidos')) return [[{ estado: 'preparando' }]];
          if (sql.includes('UPDATE Ventas')) return [{ affectedRows: 1 }];
          throw new Error(`Consulta inesperada: ${sql}`);
        },
      });
    },
  };
  const inventario = {
    async registrarEntrada(datos) { movimientos.push(['entrada', datos]); },
    async reponerReserva(datos) { movimientos.push(['reserva', datos]); },
  };
  const servicio = crearServicioVentas(repository, {}, inventario);
  const resultado = await servicio.anular(
    10,
    { motivo: 'Venta duplicada', confirmar: true },
    { id: 7 }
  );

  assert.equal(resultado.estado, 'ANULADA');
  assert.equal(movimientos.length, 2);
  assert.equal(movimientos[0][0], 'entrada');
  assert.equal(movimientos[1][0], 'reserva');
  assert.equal(movimientos[1][1].cantidad, 2);
});

test('rechaza archivos de reporte que superan 10 MiB', async () => {
  const servicio = crearServicioVentas({
    async listarParaReporte() { return [filaVenta()]; },
  }, {
    async generarExcelVentas() {
      return Buffer.alloc(10 * 1024 * 1024 + 1);
    },
  });
  await assert.rejects(servicio.generarReporte({
    formato: 'xlsx',
    campos: 'codigo',
  }), {
    statusCode: 413,
    code: 'REPORTE_VENTAS_SUPERA_LIMITE',
  });
});

test('rechaza formatos de reporte inválidos antes de consultar ventas', async () => {
  const servicio = crearServicioVentas({
    async listarParaReporte() {
      throw new Error('No debe consultar con un formato inválido');
    },
  });
  await assert.rejects(servicio.generarReporte({ formato: 'csv' }), {
    statusCode: 422,
    code: 'FORMATO_REPORTE_INVALIDO',
  });
});
