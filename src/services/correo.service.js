const ErrorAplicacion = require('../utils/error-aplicacion');
const { enviarCorreo, estaConfigurado } = require('../utils/transportador-correo');

const EVENTOS_SOPORTADOS = new Set([
  'pedido_vencido_anulado',
  'venta_anulada',
]);

function plantillaPedidoVencidoAnulado({ codigoPedido, cliente, fecha }) {
  const texto = `
Almacén El Hueco — Notificación automática

El pedido ${codigoPedido} para el cliente ${cliente || '—'} ha vencido y fue anulado automáticamente el ${fecha || '—'}.

No se requiere acción adicional por su parte. Si tiene preguntas, comuníquese con el vendedor de bodega.

— Almacén El Hueco (mensaje automático, no responder)
`;
  const html = `
<h2>Almacén El Hueco — Notificación automática</h2>
<p>El pedido <strong>${codigoPedido}</strong> para el cliente <strong>${cliente || '—'}</strong> ha vencido y fue anulado automáticamente el <strong>${fecha || '—'}</strong>.</p>
<p>No se requiere acción adicional por su parte.</p>
<hr>
<p><small>Mensaje automático de Almacén El Hueco. No responder a este correo.</small></p>
`;
  return { texto, html };
}

function plantillaVentaAnulada({ codigoVenta, cliente, motivo, fecha, total }) {
  const texto = `
Almacén El Hueco — Notificación de anulación de venta

La venta ${codigoVenta} para el cliente ${cliente || '—'} ha sido anulada.
Motivo: ${motivo}
Fecha: ${fecha || '—'}
Total: $${total || 0}

Si tiene preguntas, comuníquese con el vendedor de bodega.

— Almacén El Hueco (mensaje automático, no responder)
`;
  const html = `
<h2>Almacén El Hueco — Notificación de anulación de venta</h2>
<p>La venta <strong>${codigoVenta}</strong> para el cliente <strong>${cliente || '—'}</strong> ha sido anulada.</p>
<ul>
  <li><strong>Motivo:</strong> ${motivo}</li>
  <li><strong>Fecha:</strong> ${fecha || '—'}</li>
  <li><strong>Total:</strong> $${total || 0}</li>
</ul>
<p>Si tiene preguntas, comuníquese con el vendedor de bodega.</p>
<hr>
<p><small>Mensaje automático de Almacén El Hueco. No responder a este correo.</small></p>
`;
  return { texto, html };
}

function crearServicioCorreo(opciones = {}) {
  const logger = opciones.logger || console;

  async function estaDisponible() {
    return estaConfigurado();
  }

  async function notificar(destinatario, evento, datos = {}) {
    if (!EVENTOS_SOPORTADOS.has(evento)) {
      throw new ErrorAplicacion(`Evento de notificación no soportado: ${evento}`, {
        statusCode: 422,
        code: 'EVENTO_CORREO_NO_SOPORTADO',
        details: { evento, soportados: [...EVENTOS_SOPORTADOS] },
      });
    }

    const configDisponible = estaDisponible();
    if (!configDisponible) {
      const error = new ErrorAplicacion(
        'El servicio de correo no está configurado en el entorno.',
        {
          statusCode: 503,
          code: 'CORREO_NO_CONFIGURADO',
          details: {
            variable: 'SMTP_HOST / SMTP_PORT / SMTP_FROM',
            evento,
            destinatario,
          },
        }
      );
      logger.warn(`Notificación de correo omitida (no configurado): ${evento} → ${destinatario}`);
      throw error;
    }

    let plantilla;
    if (evento === 'pedido_vencido_anulado') {
      plantilla = plantillaPedidoVencidoAnulado(datos);
    } else if (evento === 'venta_anulada') {
      plantilla = plantillaVentaAnulada(datos);
    }

    try {
      await enviarCorreo(destinatario, plantilla.texto.split('\n')[0], plantilla.texto, plantilla.html);
      logger.info(`Notificación de correo enviada: ${evento} → ${destinatario}`);
      return { enviado: true, evento, destinatario };
    } catch (error) {
      logger.error(`Error enviando notificación de correo: ${evento} → ${destinatario}`, error.message);
      throw error;
    }
  }

  return {
    estaDisponible,
    notificar,
    eventosSoportados: [...EVENTOS_SOPORTADOS],
  };
}

module.exports = { crearServicioCorreo };
