const INTERVALO_PREDETERMINADO_MS = 5 * 60 * 1000;

function crearProgramadorPedidosVencidos(servicio, opciones = {}) {
  const intervaloMs = opciones.intervaloMs || INTERVALO_PREDETERMINADO_MS;
  const logger = opciones.logger || console;
  const crearIntervalo = opciones.setInterval || setInterval;
  const cancelarIntervalo = opciones.clearInterval || clearInterval;
  const servicioCorreo = opciones.servicioCorreo || null;
  const obtenerDestinatarioPedido = opciones.obtenerDestinatarioPedido || null;
  let intervalo = null;
  let ejecucionEnCurso = null;

  async function ejecutar() {
    if (ejecucionEnCurso) return ejecucionEnCurso;

    ejecucionEnCurso = (async () => {
      try {
        const anulados = await Promise.resolve()
          .then(() => servicio.anularPedidosVencidos());
        if (anulados.length > 0) {
          logger.info(`Pedidos vencidos anulados automáticamente: ${anulados.length}`);
        }
        for (const anulado of anulados) {
          if (servicioCorreo && obtenerDestinatarioPedido) {
            try {
              const destinatario = await obtenerDestinatarioPedido(anulado.id_pedido);
              if (destinatario) {
                await servicioCorreo.notificar(destinatario, 'pedido_vencido_anulado', {
                  codigoPedido: anulado.id_pedido,
                  cliente: anulado.cliente || '—',
                  fecha: new Date().toLocaleDateString('es-CO'),
                });
              }
            } catch (errorCorreo) {
              if (errorCorreo.code === 'CORREO_NO_CONFIGURADO') {
                logger.warn(`Notificación de correo omitida (no configurado): pedido_vencido_anulado → pedido ${anulado.id_pedido}`);
              } else {
                logger.error(`Error notificando por correo pedido vencido ${anulado.id_pedido}:`, errorCorreo.message);
              }
            }
          }
        }
        return anulados;
      } catch (error) {
        logger.error('Falló la anulación automática de pedidos vencidos:', error);
        throw error;
      } finally {
        ejecucionEnCurso = null;
      }
    })();

    return ejecucionEnCurso;
  }

  function iniciar() {
    if (intervalo !== null) return;
    void ejecutar().catch(() => {});
    intervalo = crearIntervalo(() => {
      void ejecutar().catch(() => {});
    }, intervaloMs);
  }

  async function detener() {
    if (intervalo !== null) {
      cancelarIntervalo(intervalo);
      intervalo = null;
    }
    if (ejecucionEnCurso) await ejecucionEnCurso;
  }

  return { iniciar, detener, ejecutar };
}

module.exports = {
  crearProgramadorPedidosVencidos,
  INTERVALO_PREDETERMINADO_MS,
};
