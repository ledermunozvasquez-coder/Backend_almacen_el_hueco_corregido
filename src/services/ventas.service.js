const ErrorAplicacion = require('../utils/error-aplicacion');
const { crearVenta } = require('../models/venta.model');
const crearServicioInventario = require('./inventario.service');
const inventarioRepository = require('../repositories/inventario.repository');
const { calcularPrecioVenta } = require('../utils/precio-venta');
const {
  generarPdfVentas,
  generarExcelVentas,
} = require('../utils/reporte-ventas');
const { generarPdfComprobanteVenta } = require('../utils/comprobante-venta');

const CAMPOS_NO_DISPONIBLES = [
  'Ventas.subtotal',
  'Ventas.iva (TBD-03/TBD-04)',
  'Detalle_Venta.costo_unitario',
];
const CAMPOS_REPORTE = [
  'id_venta',
  'codigo',
  'id_cliente',
  'cliente',
  'documento_cliente',
  'fecha',
  'total',
  'pago',
  'saldo_pendiente',
  'tipo_transaccion',
  'metodo_pago',
  'estado',
];
const TAMANO_MAXIMO_ARCHIVO = 10 * 1024 * 1024;

function errorPendiente(operacion, pendientes = CAMPOS_NO_DISPONIBLES) {
  return new ErrorAplicacion(
    'La operación requiere columnas o reglas que no existen en schema.sql',
    {
      statusCode: 501,
      code: 'ESQUEMA_VENTAS_PENDIENTE',
      details: { operacion, pendientes },
    }
  );
}

function validarArchivo(contenido, formato) {
  if (!Buffer.isBuffer(contenido) && !(contenido instanceof Uint8Array)) {
    throw new ErrorAplicacion('El generador produjo un archivo inválido', {
      statusCode: 500,
      code: 'ARCHIVO_VENTAS_INVALIDO',
    });
  }
  if (contenido.length > TAMANO_MAXIMO_ARCHIVO) {
    throw new ErrorAplicacion('El reporte supera el tamaño máximo de 10 MB', {
      statusCode: 413,
      code: 'REPORTE_VENTAS_SUPERA_LIMITE',
    });
  }
  return Buffer.from(contenido);
}

function crearServicioVentas(
  repository,
  generadores = {},
  inventario = crearServicioInventario(inventarioRepository)
) {
  const pdfVentas = generadores.generarPdfVentas || generarPdfVentas;
  const excelVentas = generadores.generarExcelVentas || generarExcelVentas;

  function adjuntarMeta(data, meta = {}) {
    return {
      data,
      meta: {
        ...meta,
        campos_no_disponibles: CAMPOS_NO_DISPONIBLES,
        total_origen: 'Ventas.valor_total',
        fecha_usada: 'Ventas.fecha_creacion',
      },
    };
  }

  function normalizarFiltros(filtros = {}) {
    return {
      q: (filtros.q || '').trim(),
      estado: filtros.estado,
      desde: filtros.desde,
      hasta: filtros.hasta,
      cliente: (filtros.cliente || '').trim(),
      fecha: filtros.fecha,
    };
  }

  function crearError(mensaje, statusCode, code, details = null) {
    return new ErrorAplicacion(mensaje, { statusCode, code, details });
  }

  async function obtenerMargenCliente(conexion, idCliente) {
    const [filas] = await conexion.execute(
      `SELECT c.id, c.estado_cliente, tc.nombre AS tipo_cliente,
              tc.porcentaje AS porcentaje_margen
       FROM Clientes c
       INNER JOIN Tipo_Cliente tc ON tc.id = c.Tipo_Cliente_id
       WHERE c.id = ?
       LIMIT 1
       FOR UPDATE`,
      [Number(idCliente)]
    );
    if (filas.length === 0) {
      throw crearError('Cliente no encontrado', 404, 'CLIENTE_NO_ENCONTRADO');
    }
    if (Number(filas[0].estado_cliente) !== 1) {
      throw crearError('El cliente está inactivo', 409, 'CLIENTE_INACTIVO');
    }
    return Number(filas[0].porcentaje_margen);
  }

  async function recalcularTotal(idVenta, conexion) {
    await conexion.execute(
      `UPDATE Ventas
       SET valor_total = (
         SELECT COALESCE(SUM(dv.precio_total), 0)
         FROM Detalle_Venta dv
         WHERE dv.Ventas_id = ?
       ), fecha_actualizacion = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [Number(idVenta), Number(idVenta)]
    );
  }

  async function registrarHistorial(idVenta, accion, anteriores, nuevos, usuario, conexion) {
    if (typeof repository.registrarHistorial === 'function') {
      await repository.registrarHistorial({
        idVenta,
        accion,
        anteriores,
        nuevos,
        idUsuario: Number(usuario.id),
      }, conexion);
    }
  }

  return {
    async listar(filtros = {}) {
      const resultado = await repository.listar({
        ...normalizarFiltros(filtros),
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
      });
      return adjuntarMeta(
        resultado.data.map(crearVenta),
        resultado.meta
      );
    },

    async obtener(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) {
        throw new ErrorAplicacion('Venta no encontrada', {
          statusCode: 404,
          code: 'VENTA_NO_ENCONTRADA',
        });
      }
      return adjuntarMeta(crearVenta(fila));
    },

    async generarReporte(filtros = {}) {
      const formato = filtros.formato;
      if (!['pdf', 'xlsx'].includes(formato)) {
        throw new ErrorAplicacion('El formato debe ser pdf o xlsx', {
          statusCode: 422,
          code: 'FORMATO_REPORTE_INVALIDO',
        });
      }
      const campos = typeof filtros.campos === 'string'
        ? filtros.campos.split(',').map((campo) => campo.trim()).filter(Boolean)
        : [];
      if (formato === 'xlsx') {
        if (campos.length === 0) {
          throw new ErrorAplicacion('Debe seleccionar al menos un campo para exportar', {
            statusCode: 422,
            code: 'CAMPOS_REPORTE_REQUERIDOS',
          });
        }
        const ausentes = campos.filter((campo) => !CAMPOS_REPORTE.includes(campo));
        if (ausentes.length > 0) {
          throw errorPendiente('exportar_campos_no_disponibles', ausentes);
        }
      }
      const ventas = (await repository.listarParaReporte(
        normalizarFiltros(filtros)
      )).map(crearVenta);
      const total = ventas.reduce((suma, venta) => suma + venta.total, 0);

      if (formato === 'pdf') {
        const contenido = validarArchivo(
          await pdfVentas({ ventas, total }),
          formato
        );
        return { nombre: 'reporte-ventas.pdf', tipo: 'application/pdf', contenido };
      }
      if (formato === 'xlsx') {
        const contenido = validarArchivo(
          await excelVentas({ ventas, campos }),
          formato
        );
        return {
          nombre: 'reporte-ventas.xlsx',
          tipo: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          contenido,
        };
      }
    },

    async crear(datos, usuario) {
      if (!repository.ejecutarTransaccion) {
        throw errorPendiente('crear_venta', CAMPOS_NO_DISPONIBLES);
      }
      const idVenta = await repository.ejecutarTransaccion(async (conexion) => {
        const porcentajeMargen = await obtenerMargenCliente(
          conexion,
          datos.id_cliente
        );
        const [metodos] = await conexion.execute(
          'SELECT id FROM Metodos_de_pago WHERE nombre = ? LIMIT 1',
          [datos.metodo_pago]
        );
        if (metodos.length === 0) {
          throw crearError('Método de pago no encontrado', 422, 'METODO_PAGO_INVALIDO');
        }

        const ids = datos.productos.map((item) => item.id_producto);
        if (new Set(ids).size !== ids.length) {
          throw crearError('No se permiten productos duplicados', 422, 'PRODUCTO_DUPLICADO');
        }

        let total = 0;
        const detalles = [];
        for (const item of datos.productos) {
          const [productos] = await conexion.execute(
            `SELECT p.id, p.precio_compra
             FROM Producto p
             WHERE p.id = ? AND p.estado = 1
             FOR UPDATE`,
            [item.id_producto]
          );
          if (productos.length === 0) {
            throw crearError(`Producto ${item.id_producto} no encontrado`, 404, 'PRODUCTO_NO_ENCONTRADO');
          }
          const cantidad = Number(item.cantidad);
          if (!Number.isInteger(cantidad) || cantidad <= 0) {
            throw crearError('La cantidad debe ser un entero positivo', 422, 'CANTIDAD_INVALIDA');
          }
          if (typeof inventario.verificarDisponible !== 'function') {
            throw errorPendiente('verificar_stock_venta', ['inventario.verificarDisponible']);
          }
          await inventario.verificarDisponible({
            idProducto: item.id_producto,
            cantidad,
            conexion,
          });
          const precio = calcularPrecioVenta(
            productos[0].precio_compra,
            porcentajeMargen
          );
          const subtotal = precio * cantidad;
          total += subtotal;
          detalles.push({
            id_producto: item.id_producto,
            cantidad,
            precio_unitario: precio,
            costo_unitario: Number(productos[0].precio_compra),
            precio_total: subtotal,
          });
        }

        const idNuevo = await repository.insertar({
          codigo: `VEN-${Date.now().toString().slice(-8)}`,
          valor_total: total,
          pago: 0,
          saldo_pendiente: total,
          fecha_creacion: new Date(),
          tipo_transaccion: 'VENTA_DIRECTA',
          estado: 'EN_PROCESO',
          Clientes_id: datos.id_cliente,
          Metodos_de_pago_id: metodos[0].id,
          Credito_id: null,
          pedido_id: null,
          id_vendedor: Number(usuario.id),
        }, conexion);

        for (const detalle of detalles) {
          await repository.insertarDetalle({
            Ventas_id: idNuevo,
            Producto_id: detalle.id_producto,
            cantidad: detalle.cantidad,
            precio_unitario: detalle.precio_unitario,
            costo_unitario: detalle.costo_unitario,
            precio_total: detalle.precio_total,
          }, conexion);
        }
        await registrarHistorial(idNuevo, 'CREAR', null, {
          estado: 'EN_PROCESO',
          total,
          id_cliente: Number(datos.id_cliente),
          cantidad_detalles: detalles.length,
        }, usuario, conexion);
        return idNuevo;
      });
      return await this.obtener(idVenta);
    },
    async confirmar(id, usuario) {
      if (!repository.ejecutarTransaccion) {
        throw errorPendiente('confirmar_venta');
      }
      await repository.ejecutarTransaccion(async (conexion) => {
        const [ventas] = await conexion.execute(
          `SELECT id, codigo, valor_total, estado
           FROM Ventas WHERE id = ? FOR UPDATE`,
          [Number(id)]
        );
        if (ventas.length === 0) {
          throw crearError('Venta no encontrada', 404, 'VENTA_NO_ENCONTRADA');
        }
        const venta = ventas[0];
        if (String(venta.estado).toUpperCase() !== 'EN_PROCESO') {
          throw crearError('Solo se pueden confirmar ventas en proceso', 409, 'VENTA_NO_EN_PROCESO');
        }
        const [detalles] = await conexion.execute(
          `SELECT Producto_id AS id_producto, cantidad
           FROM Detalle_Venta
           WHERE Ventas_id = ?
           ORDER BY Producto_id
           FOR UPDATE`,
          [Number(id)]
        );
        if (detalles.length === 0) {
          throw crearError('La venta debe incluir al menos un producto', 422, 'VENTA_SIN_PRODUCTOS');
        }
        for (const detalle of detalles) {
          await inventario.registrarSalida({
            idProducto: Number(detalle.id_producto),
            cantidad: Number(detalle.cantidad),
            motivo: `Venta ${venta.codigo}`,
            idUsuario: Number(usuario.id),
            conexion,
          });
        }
        await conexion.execute(
          `UPDATE Ventas
           SET estado = 'ACTIVA', pago = ?, saldo_pendiente = 0,
               fecha_actualizacion = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [Number(venta.valor_total), Number(id)]
        );
        await registrarHistorial(id, 'CONFIRMAR', {
          estado: 'EN_PROCESO',
        }, {
          estado: 'ACTIVA',
          pago: Number(venta.valor_total),
          saldo_pendiente: 0,
        }, usuario, conexion);
      });
      return await this.obtener(id);
    },
    async agregarProducto(id, datos, usuario) {
      if (!repository.ejecutarTransaccion) {
        throw errorPendiente('agregar_producto_venta');
      }
      await repository.ejecutarTransaccion(async (conexion) => {
        const [ventas] = await conexion.execute(
          `SELECT id, Clientes_id, estado
           FROM Ventas WHERE id = ? FOR UPDATE`,
          [Number(id)]
        );
        if (ventas.length === 0) throw crearError('Venta no encontrada', 404, 'VENTA_NO_ENCONTRADA');
        if (String(ventas[0].estado).toUpperCase() !== 'EN_PROCESO') {
          throw crearError('Solo se pueden editar ventas en proceso', 409, 'VENTA_NO_MODIFICABLE');
        }
        const cantidad = Number(datos.cantidad);
        if (!Number.isSafeInteger(cantidad) || cantidad < 1) {
          throw crearError('La cantidad debe ser un entero positivo', 422, 'CANTIDAD_INVALIDA');
        }
        const porcentajeMargen = await obtenerMargenCliente(
          conexion,
          ventas[0].Clientes_id
        );
        const [productos] = await conexion.execute(
          `SELECT id, precio_compra, estado
           FROM Producto WHERE id = ? FOR UPDATE`,
          [Number(datos.id_producto)]
        );
        if (productos.length === 0) throw crearError('Producto no encontrado', 404, 'PRODUCTO_NO_ENCONTRADO');
        if (Number(productos[0].estado) !== 1) throw crearError('No se puede agregar un producto inactivo', 409, 'PRODUCTO_INACTIVO');
        const [lineas] = await conexion.execute(
          `SELECT id, cantidad, precio_unitario
           FROM Detalle_Venta
           WHERE Ventas_id = ? AND Producto_id = ?
           FOR UPDATE`,
          [Number(id), Number(datos.id_producto)]
        );
        if (typeof inventario.verificarDisponible !== 'function') {
          throw errorPendiente('verificar_stock_venta', ['inventario.verificarDisponible']);
        }
        await inventario.verificarDisponible({
          idProducto: Number(datos.id_producto),
          cantidad: cantidad + (lineas.length ? Number(lineas[0].cantidad) : 0),
          conexion,
        });
        if (lineas.length > 0) {
          const nuevaCantidad = Number(lineas[0].cantidad) + cantidad;
          if (!Number.isSafeInteger(nuevaCantidad)) throw crearError('La cantidad excede el límite permitido', 422, 'CANTIDAD_INVALIDA');
          await conexion.execute(
            `UPDATE Detalle_Venta
             SET cantidad = ?, precio_total = ? * ?
             WHERE id = ?`,
            [nuevaCantidad, Number(lineas[0].precio_unitario), nuevaCantidad, Number(lineas[0].id)]
          );
        } else {
          const precio = calcularPrecioVenta(productos[0].precio_compra, porcentajeMargen);
          await repository.insertarDetalle({
            Ventas_id: Number(id),
            Producto_id: Number(datos.id_producto),
            cantidad,
            precio_unitario: precio,
            costo_unitario: Number(productos[0].precio_compra),
            precio_total: precio * cantidad,
          }, conexion);
        }
        await recalcularTotal(id, conexion);
        await registrarHistorial(id, 'ACTUALIZAR_DETALLE', null, {
          id_producto: Number(datos.id_producto),
          cantidad_agregada: cantidad,
        }, usuario, conexion);
      });
      return await this.obtener(id);
    },
    async quitarProducto(id, idProducto, usuario) {
      if (!repository.ejecutarTransaccion) {
        throw errorPendiente('quitar_producto_venta');
      }
      await repository.ejecutarTransaccion(async (conexion) => {
        const [ventas] = await conexion.execute(
          `SELECT id, estado FROM Ventas WHERE id = ? FOR UPDATE`,
          [Number(id)]
        );
        if (ventas.length === 0) throw crearError('Venta no encontrada', 404, 'VENTA_NO_ENCONTRADA');
        if (String(ventas[0].estado).toUpperCase() !== 'EN_PROCESO') {
          throw crearError('Solo se pueden editar ventas en proceso', 409, 'VENTA_NO_MODIFICABLE');
        }
        const [lineas] = await conexion.execute(
          `SELECT id FROM Detalle_Venta
           WHERE Ventas_id = ? AND Producto_id = ? FOR UPDATE`,
          [Number(id), Number(idProducto)]
        );
        if (lineas.length === 0) throw crearError('El producto no está en esta venta', 404, 'PRODUCTO_NO_EN_VENTA');
        await conexion.execute('DELETE FROM Detalle_Venta WHERE id = ?', [lineas[0].id]);
        await recalcularTotal(id, conexion);
        await registrarHistorial(id, 'ELIMINAR_DETALLE', {
          id_producto: Number(idProducto),
        }, null, usuario, conexion);
      });
      return await this.obtener(id);
    },
    async anular(id, datos, usuario) {
      if (!repository.ejecutarTransaccion) {
        throw errorPendiente('anular_venta');
      }
      if (typeof datos.motivo !== 'string'
          || datos.motivo.trim().length < 2
          || datos.confirmar !== true) {
        throw crearError(
          'El motivo y la confirmación son obligatorios',
          422,
          'ANULACION_VENTA_INVALIDA'
        );
      }
      await repository.ejecutarTransaccion(async (conexion) => {
        const [ventas] = await conexion.execute(
          `SELECT id, codigo, pedido_id, estado
           FROM Ventas
           WHERE id = ?
           LIMIT 1
           FOR UPDATE`,
          [Number(id)]
        );
        if (ventas.length === 0) {
          throw crearError('Venta no encontrada', 404, 'VENTA_NO_ENCONTRADA');
        }
        const venta = ventas[0];
        if (String(venta.estado).toUpperCase() !== 'ACTIVA') {
          throw crearError('Solo se pueden anular ventas activas', 409, 'VENTA_NO_ACTIVA');
        }
        const [detalles] = await conexion.execute(
          `SELECT Producto_id AS id_producto, cantidad
           FROM Detalle_Venta
           WHERE Ventas_id = ?
           ORDER BY Producto_id
           FOR UPDATE`,
          [Number(id)]
        );
        if (detalles.length === 0) {
          throw crearError('La venta no tiene detalles para reversar', 409, 'VENTA_SIN_DETALLES');
        }

        let reponerReserva = false;
        if (venta.pedido_id != null) {
          const [pedidos] = await conexion.execute(
            `SELECT estado
             FROM Pedidos
             WHERE id = ?
             LIMIT 1
             FOR UPDATE`,
            [venta.pedido_id]
          );
          reponerReserva = pedidos.length > 0
            && ['pendiente', 'confirmado', 'preparando'].includes(
              String(pedidos[0].estado).toLowerCase()
            );
        }
        for (const detalle of detalles) {
          await inventario.registrarEntrada({
            idProducto: detalle.id_producto,
            cantidad: detalle.cantidad,
            motivo: `Anulación de venta ${venta.codigo}`,
            idUsuario: Number(usuario.id),
            conexion,
          });
          if (reponerReserva) {
            await inventario.reponerReserva({
              idProducto: detalle.id_producto,
              cantidad: detalle.cantidad,
              conexion,
            });
          }
        }
        await conexion.execute(
          `UPDATE Ventas
           SET estado = 'ANULADA', motivo_anulacion = ?,
               fecha_actualizacion = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [datos.motivo.trim(), Number(id)]
        );
        await registrarHistorial(id, 'ANULAR', {
          estado: venta.estado,
        }, {
          estado: 'ANULADA',
          motivo: datos.motivo.trim(),
        }, usuario, conexion);
      });
      return {
        id_venta: Number(id),
        estado: 'ANULADA',
        motivo_anulacion: datos.motivo.trim(),
      };
    },
    async generarComprobante(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) {
        throw new ErrorAplicacion('Venta no encontrada', {
          statusCode: 404,
          code: 'VENTA_NO_ENCONTRADA',
        });
      }
      const venta = crearVenta(fila);
      const contenido = await generarPdfComprobanteVenta(venta);
      return { nombre: `comprobante-${venta.codigo}.pdf`, tipo: 'application/pdf', contenido };
    },
    async facturarPedido(idPedido, usuario) {
      if (!repository.ejecutarTransaccion) {
        throw errorPendiente('facturar_pedido', CAMPOS_NO_DISPONIBLES);
      }
      const idVenta = await repository.ejecutarTransaccion(async (conexion) => {
        const [pedidoFilas] = await conexion.execute(
          `SELECT p.id, p.codigo, p.Clientes_id, p.metodo_pago, p.credito_id, p.estado
           FROM Pedidos p
           WHERE p.id = ?
           FOR UPDATE`,
          [Number(idPedido)]
        );
        if (pedidoFilas.length === 0) {
          throw crearError('Pedido no encontrado', 404, 'PEDIDO_NO_ENCONTRADO');
        }
        const pedido = pedidoFilas[0];
        if (!['confirmado', 'preparando'].includes(String(pedido.estado).toLowerCase())) {
          throw crearError(
            'El pedido debe estar confirmado o en preparación para facturarse',
            409,
            'ESTADO_PEDIDO_NO_FACTURABLE',
            { estado: pedido.estado }
          );
        }

        const [columna] = await conexion.execute(
          `SELECT COUNT(*) AS existe
           FROM information_schema.COLUMNS
           WHERE TABLE_SCHEMA = DATABASE()
             AND TABLE_NAME = 'Ventas'
             AND COLUMN_NAME = 'pedido_id'`
        );
        if (Number(columna[0].existe) !== 1) {
          throw errorPendiente('facturar_pedido', [
            'Migración 005_add_pedido_id_ventas.sql pendiente de aplicación',
          ]);
        }

        const [ventasExistentes] = await conexion.execute(
          'SELECT id FROM Ventas WHERE pedido_id = ? LIMIT 1',
          [Number(idPedido)]
        );
        if (ventasExistentes.length > 0) {
          throw crearError('El pedido ya fue facturado', 409, 'PEDIDO_YA_FACTURADO');
        }

        const [detallesPedido] = await conexion.execute(
          `SELECT dp.Producto_id, dp.cantidad, dp.precio_unitario, dp.precio_total
           FROM Detalle_pedido dp
           WHERE dp.Pedidos_id = ?
           FOR UPDATE`,
          [Number(idPedido)]
        );
        if (detallesPedido.length === 0) {
          throw crearError('El pedido no tiene productos', 422, 'PEDIDO_SIN_PRODUCTOS');
        }

        let total = 0;
        const detallesVenta = [];
        for (const detalle of detallesPedido) {
          const cantidad = Number(detalle.cantidad);
          const subtotal = Number(detalle.precio_total);
          total += subtotal;
          detallesVenta.push({ ...detalle, cantidad, precio_total: subtotal });
        }

        const [abonos] = await conexion.execute(
          `SELECT COALESCE(SUM(monto), 0) AS pagado
           FROM Abonos
           WHERE pedido_id = ?
             AND COALESCE(estado, 'pagado') = 'pagado'`,
          [Number(idPedido)]
        );
        const abonadoCentavos = Math.round(Number(abonos[0].pagado) * 100);
        const totalCentavos = Math.round(total * 100);
        if (abonadoCentavos > totalCentavos) {
          throw crearError(
            'Los abonos aprobados superan el total del pedido',
            409,
            'ABONOS_EXCEDEN_TOTAL_PEDIDO'
          );
        }

        const esCredito = String(pedido.metodo_pago).toLowerCase() === 'credito';
        if (!esCredito && abonadoCentavos !== totalCentavos) {
          throw crearError(
            'Solo se pueden facturar pedidos sin crédito cuando estén pagados por completo',
            409,
            'PEDIDO_CON_SALDO_PENDIENTE_SIN_CREDITO',
            {
              total_pedido: totalCentavos / 100,
              total_pagado: abonadoCentavos / 100,
              saldo_pendiente: (totalCentavos - abonadoCentavos) / 100,
            }
          );
        }

        let idCredito = null;
        let pago = total;
        let saldo = 0;
        let nombreMetodo = pedido.metodo_pago;
        if (esCredito) {
          if (!pedido.credito_id) {
            throw crearError('El pedido no tiene crédito asociado', 409, 'PEDIDO_SIN_CREDITO');
          }
          const [creditos] = await conexion.execute(
            `SELECT id, cupo_maximo, saldo_pendiente, estado_credito
             FROM Credito
             WHERE id = ? AND Clientes_id = ?
             FOR UPDATE`,
            [pedido.credito_id, pedido.Clientes_id]
          );
          if (creditos.length === 0) {
            throw crearError('Crédito asociado al pedido no encontrado', 404, 'CREDITO_NO_ENCONTRADO');
          }
          if (!['vigente', 'habilitado'].includes(
            String(creditos[0].estado_credito).toLowerCase()
          )) {
            throw crearError('El crédito del pedido no está vigente', 409, 'CREDITO_NO_VIGENTE');
          }
          idCredito = pedido.credito_id;
          pago = abonadoCentavos / 100;
          saldo = (totalCentavos - abonadoCentavos) / 100;
        }

        const [metodos] = await conexion.execute(
          'SELECT id FROM Metodos_de_pago WHERE nombre = ? LIMIT 1',
          [nombreMetodo]
        );
        if (metodos.length === 0) {
          throw crearError('Método de pago no encontrado', 422, 'METODO_PAGO_INVALIDO');
        }

        const idNuevo = await repository.insertar({
          codigo: `VEN-${Date.now().toString().slice(-8)}`,
          valor_total: total,
          pago,
          saldo_pendiente: saldo,
          fecha_creacion: new Date(),
          tipo_transaccion: String(pedido.metodo_pago).toLowerCase() === 'credito'
            ? 'CREDITO'
            : 'CONTADO',
          estado: 'ACTIVA',
          Clientes_id: pedido.Clientes_id,
          Metodos_de_pago_id: metodos[0].id,
          Credito_id: idCredito,
          pedido_id: Number(idPedido),
          id_vendedor: Number(usuario.id),
        }, conexion);

        for (const detalle of detallesVenta) {
          await repository.insertarDetalle({
            Ventas_id: idNuevo,
            Producto_id: detalle.Producto_id,
            cantidad: detalle.cantidad,
            precio_unitario: Number(detalle.precio_unitario),
            precio_total: detalle.precio_total,
          }, conexion);
          await inventario.registrarSalida({
            idProducto: detalle.Producto_id,
            cantidad: detalle.cantidad,
            motivo: `Facturación pedido ${pedido.codigo}`,
            idUsuario: Number(usuario.id),
            reservada: true,
            conexion,
          });
        }
        await registrarHistorial(idNuevo, 'FACTURAR_PEDIDO', null, {
          estado: 'ACTIVA',
          id_pedido: Number(idPedido),
          id_cliente: Number(pedido.Clientes_id),
          total,
        }, usuario, conexion);
        return idNuevo;
      });
      return await this.obtener(idVenta);
    },
  };
}

module.exports = {
  crearServicioVentas,
  CAMPOS_NO_DISPONIBLES,
  CAMPOS_REPORTE,
  errorPendiente,
};
