const ErrorAplicacion = require('../utils/error-aplicacion');
const { crearCliente } = require('../models/cliente.model');

const CAMPOS_CLIENTE_PENDIENTES = [
  'Clientes.razon_social',
  'Clientes.direccion',
  'Clientes.ciudad',
  'Clientes.id_vendedor_asignado',
  'Clientes.acepta_tratamiento_datos',
  'Clientes.fecha_autorizacion',
];

function errorPendiente(operacion, pendientes = CAMPOS_CLIENTE_PENDIENTES) {
  return new ErrorAplicacion(
    'La operación requiere columnas o relaciones que no existen en schema.sql',
    {
      statusCode: 501,
      code: 'ESQUEMA_CLIENTES_PENDIENTE',
      details: { operacion, pendientes },
    }
  );
}

function errorNoEncontrado() {
  return new ErrorAplicacion('Cliente no encontrado', {
    statusCode: 404,
    code: 'CLIENTE_NO_ENCONTRADO',
  });
}

function errorDocumentoDuplicado() {
  return new ErrorAplicacion('Ya existe un cliente con ese documento', {
    statusCode: 409,
    code: 'DOCUMENTO_CLIENTE_DUPLICADO',
  });
}

function normalizarTipo(tipo) {
  if (tipo === undefined) return undefined;
  if (tipo === 'mayorista') return 'mayorista';
  if (tipo === 'detal') return 'detal';
  throw new ErrorAplicacion('El tipo de cliente no es válido', {
    statusCode: 422,
    code: 'TIPO_CLIENTE_INVALIDO',
  });
}

function crearServicioClientes(repository) {
  function adjuntarMeta(data, meta = {}) {
    return {
      data,
      meta: {
        ...meta,
        campos_no_disponibles: CAMPOS_CLIENTE_PENDIENTES,
      },
    };
  }

  return {
    async listar(filtros = {}) {
      const resultado = await repository.listar({
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        q: (filtros.q || '').trim(),
        tipo: normalizarTipo(filtros.tipo),
        estado: filtros.estado,
      });
      return adjuntarMeta(resultado.data.map(crearCliente), resultado.meta);
    },

    async obtener(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) throw errorNoEncontrado();
      const cliente = crearCliente(fila);
      return adjuntarMeta({
        ...cliente,
        creditos: fila.creditos.map((credito) => ({
          id_credito: Number(credito.id_credito),
          cupo_maximo: Number(credito.cupo_maximo),
          cuotas: Number(credito.cuotas),
          saldo_pendiente: Number(credito.saldo_pendiente),
          estado: credito.estado_credito,
          fecha_creacion: credito.fecha_creacion,
        })),
        ultimos_pedidos: fila.ultimos_pedidos.map((pedido) => ({
          id_pedido: Number(pedido.id_pedido),
          codigo: pedido.codigo,
          fecha_pedido: pedido.fecha_pedido,
          estado: pedido.estado,
          fecha_vencimiento: pedido.fecha_vencimiento,
          cantidad_detalles: Number(pedido.cantidad_detalles),
        })),
      });
    },

    async crear() {
      throw errorPendiente('crear_cliente', [
        ...CAMPOS_CLIENTE_PENDIENTES,
        'Clientes requiere persistir la autorización de tratamiento antes de registrar datos personales',
      ]);
    },

    async actualizar(id, datos) {
      const cliente = await repository.obtenerPorId(Number(id));
      if (!cliente) throw errorNoEncontrado();

      const noDisponibles = [
        'razon_social',
        'nombre_contacto',
        'apellido',
        'nit',
        'direccion',
        'ciudad',
        'id_vendedor_asignado',
        'acepta_tratamiento_datos',
      ].filter((campo) => Object.prototype.hasOwnProperty.call(datos, campo));
      if (noDisponibles.length > 0) {
        throw errorPendiente('actualizar_cliente', noDisponibles);
      }

      const cambios = { ...datos };
      if (cambios.nombre_registrado !== undefined) {
        cambios.primer_nombre = cambios.nombre_registrado;
        delete cambios.nombre_registrado;
      }
      if (cambios.tipo_cliente !== undefined) {
        const tipo = normalizarTipo(cambios.tipo_cliente);
        const registroTipo = await repository.obtenerTipoCliente(tipo);
        if (!registroTipo) {
          throw new ErrorAplicacion('El tipo de cliente no existe en Tipo_Cliente', {
            statusCode: 422,
            code: 'TIPO_CLIENTE_NO_CONFIGURADO',
          });
        }
        cambios.Tipo_Cliente_id = registroTipo.id;
        delete cambios.tipo_cliente;
      }
      if (cambios.documento !== undefined
        && cambios.documento !== cliente.documento
        && await repository.existeDocumento(cambios.documento, Number(id))) {
        throw errorDocumentoDuplicado();
      }

      if (!await repository.actualizar(Number(id), cambios)) {
        throw errorNoEncontrado();
      }
      return { id_cliente: Number(id), actualizado: true };
    },

    async eliminar(id) {
      const cliente = await repository.obtenerPorId(Number(id));
      if (!cliente) throw errorNoEncontrado();
      const pedidos = await repository.contarPedidos(Number(id));
      if (pedidos > 0) {
        throw new ErrorAplicacion('No se puede eliminar un cliente con pedidos registrados', {
          statusCode: 409,
          code: 'CLIENTE_CON_PEDIDOS',
          details: { cantidad_pedidos: pedidos },
        });
      }
      if (!await repository.actualizar(Number(id), { estado_cliente: 0 })) {
        throw errorNoEncontrado();
      }
      return { id_cliente: Number(id), eliminado_logicamente: true };
    },

    async cambiarEstado(id, estado, confirmarPedidosPendientes = false) {
      if (estado !== 'activo' && estado !== 'inactivo') {
        throw new ErrorAplicacion('El estado debe ser activo o inactivo', {
          statusCode: 422,
          code: 'ESTADO_CLIENTE_INVALIDO',
        });
      }
      const cliente = await repository.obtenerPorId(Number(id));
      if (!cliente) throw errorNoEncontrado();

      const pedidosPendientes = estado === 'inactivo'
        ? await repository.contarPedidosPendientes(Number(id))
        : 0;
      if (pedidosPendientes > 0 && !confirmarPedidosPendientes) {
        throw new ErrorAplicacion(
          'El cliente tiene pedidos pendientes; confirme el cambio de estado',
          {
            statusCode: 409,
            code: 'CLIENTE_CON_PEDIDOS_PENDIENTES',
            details: {
              cantidad_pedidos: pedidosPendientes,
              requiere_confirmacion: true,
            },
          }
        );
      }

      if (!await repository.actualizar(Number(id), {
        estado_cliente: estado === 'activo' ? 1 : 0,
      })) {
        throw errorNoEncontrado();
      }
      return {
        id_cliente: Number(id),
        estado,
        pedidos_pendientes_confirmados: pedidosPendientes,
      };
    },
  };
}

module.exports = {
  crearServicioClientes,
  CAMPOS_CLIENTE_PENDIENTES,
  errorPendiente,
};
