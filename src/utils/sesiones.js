const VENTANA_INTENTOS_MS = 15 * 60 * 1000;
const BLOQUEO_MS = 15 * 60 * 1000;
const MAX_INTENTOS = 5;

function crearAlmacenSesiones(reloj = Date.now) {
  const intentos = new Map();
  const tokensRevocados = new Map();

  function limpiarTokensExpirados(ahora) {
    for (const [jti, expiraEn] of tokensRevocados) {
      if (expiraEn <= ahora) {
        tokensRevocados.delete(jti);
      }
    }
  }

  function limpiarIntentosVencidos(ahora) {
    for (const [correo, estado] of intentos) {
      const bloqueoVencido = estado.bloqueadoHasta
        && estado.bloqueadoHasta <= ahora;
      const ventanaVencida = !estado.bloqueadoHasta
        && ahora - estado.inicio >= VENTANA_INTENTOS_MS;
      if (bloqueoVencido || ventanaVencida) {
        intentos.delete(correo);
      }
    }
  }

  function estadoIntentos(correo) {
    const clave = correo.trim().toLowerCase();
    const ahora = reloj();
    limpiarIntentosVencidos(ahora);
    const estado = intentos.get(clave);
    if (!estado) {
      return { clave, estado: null, ahora };
    }

    if (estado.bloqueadoHasta && estado.bloqueadoHasta <= ahora) {
      intentos.delete(clave);
      return { clave, estado: null, ahora };
    }
    if (!estado.bloqueadoHasta && ahora - estado.inicio >= VENTANA_INTENTOS_MS) {
      intentos.delete(clave);
      return { clave, estado: null, ahora };
    }
    return { clave, estado, ahora };
  }

  return {
    estaBloqueado(correo) {
      const { estado, ahora } = estadoIntentos(correo);
      return Boolean(estado && estado.bloqueadoHasta > ahora);
    },

    registrarFallo(correo) {
      const { clave, estado, ahora } = estadoIntentos(correo);
      const nuevoEstado = estado || { cantidad: 0, inicio: ahora };
      nuevoEstado.cantidad += 1;
      if (nuevoEstado.cantidad >= MAX_INTENTOS) {
        nuevoEstado.bloqueadoHasta = ahora + BLOQUEO_MS;
      }
      intentos.set(clave, nuevoEstado);
      return {
        cantidad: nuevoEstado.cantidad,
        bloqueadoHasta: nuevoEstado.bloqueadoHasta || null,
      };
    },

    limpiarIntentos(correo) {
      intentos.delete(correo.trim().toLowerCase());
    },

    revocarToken(jti, exp) {
      if (!jti || !Number.isFinite(Number(exp))) {
        return false;
      }
      const ahora = reloj();
      limpiarTokensExpirados(ahora);
      const expiraEn = Number(exp) * 1000;
      if (expiraEn <= ahora) {
        tokensRevocados.delete(jti);
        return false;
      }
      tokensRevocados.set(jti, expiraEn);
      return true;
    },

    tokenEstaRevocado(jti) {
      if (!jti) {
        return false;
      }
      limpiarTokensExpirados(reloj());
      const expiraEn = tokensRevocados.get(jti);
      if (!expiraEn) {
        return false;
      }
      return true;
    },
  };
}

const almacenSesiones = crearAlmacenSesiones();

module.exports = {
  ...almacenSesiones,
  crearAlmacenSesiones,
  MAX_INTENTOS,
  VENTANA_INTENTOS_MS,
  BLOQUEO_MS,
};
