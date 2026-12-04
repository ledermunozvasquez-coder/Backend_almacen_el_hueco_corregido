const net = require('node:net');
const tls = require('node:tls');

/**
 * Cliente SMTP mínimo y autónomo para el envío de correos transaccionales.
 * No depende de librerías externas. Lee su configuración exclusivamente de
 * variables de entorno. Si no están definidas, todas las operaciones fallan
 * con un error 503 explícito en lugar de fallar en silencio.
 *
 * Variables de entorno soportadas:
 *   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM,
 *   SMTP_SECURE (true/false), SMTP_TLS_REJECT_UNAUTHORIZED (true/false)
 */

function leerConfiguracion() {
  const host = process.env.SMTP_HOST;
  const puerto = Number(process.env.SMTP_PORT || 25);
  const usuario = process.env.SMTP_USER;
  const contrasena = process.env.SMTP_PASS;
  const remitente = process.env.SMTP_FROM;
  const seguro = process.env.SMTP_SECURE === 'true';
  const rechazarNoAutorizado = process.env.SMTP_TLS_REJECT_UNAUTHORIZED !== 'false';

  return { host, puerto, usuario, contrasena, remitente, seguro, rechazarNoAutorizado };
}

function estaConfigurado() {
  const config = leerConfiguracion();
  return Boolean(config.host && config.puerto && config.remitente);
}

function leerRespuesta(flujo) {
  return new Promise((resolve, reject) => {
    let datos = '';
    const temporizador = setTimeout(() => {
      flujo.destroy();
      reject(new Error('Tiempo de agotado esperando respuesta del servidor SMTP'));
    }, 10000);

    flujo.on('data', (fragmento) => {
      datos += fragmento.toString('utf8');
    });
    flujo.on('end', () => {
      clearTimeout(temporizador);
      resolve(datos.trim());
    });
    flujo.on('error', (error) => {
      clearTimeout(temporizador);
      reject(error);
    });
  });
}

function enviarComando(flujo, comando) {
  return new Promise((resolve, reject) => {
    flujo.write(`${comando}\r\n`);
    leerRespuesta(flujo).then(resolve).catch(reject);
  });
}

function codigoEstado(respuesta) {
  const coincidencia = respuesta.match(/^(\d{3})/);
  return coincidencia ? Number(coincidencia[1]) : null;
}

function esExito(respuesta) {
  const codigo = codigoEstado(respuesta);
  return codigo !== null && codigo >= 200 && codigo < 400;
}

function crearConexion(config) {
  return new Promise((resolve, reject) => {
    const opcionesSocket = {
      host: config.host,
      port: config.puerto,
    };

    let flujo;
    if (config.seguro) {
      flujo = tls.connect({
        ...opcionesSocket,
        rejectUnauthorized: config.rechazarNoAutorizado,
      });
    } else {
      flujo = net.connect(opcionesSocket);
    }

    flujo.on('secureConnect', () => {
      resolve(flujo);
    });
    flujo.on('connect', () => {
      if (!config.seguro) resolve(flujo);
    });
    flujo.on('error', reject);
  });
}

async function iniciarSesionSmtp(flujo, config) {
  const bienvenida = await leerRespuesta(flujo);
  if (!esExito(bienvenida)) {
    throw new Error(`El servidor SMTP no aceptó la conexión: ${bienvenida}`);
  }

  if (config.usuario && config.contrasena) {
    await enviarComando(flujo, 'EHLO almacen-el-hueco');
    await enviarComando(flujo, 'AUTH LOGIN');
    await enviarComando(flujo, Buffer.from(config.usuario).toString('base64'));
    await enviarComando(flujo, Buffer.from(config.contrasena).toString('base64'));
  } else {
    await enviarComando(flujo, 'HELO almacen-el-hueco');
  }
}

function construirMensaje({ de, para, asunto, texto, html }) {
  const limite = `----=_AlmacenElHueco_${Date.now()}`;
  const lineas = [];
  lineas.push(`From: ${de}`);
  lineas.push(`To: ${para}`);
  lineas.push(`Subject: ${asunto}`);
  lineas.push('MIME-Version: 1.0');
  lineas.push(`Content-Type: multipart/alternative; boundary="${limite}"`);
  lineas.push('');
  lineas.push(`--${limite}`);
  lineas.push('Content-Type: text/plain; charset=UTF-8');
  lineas.push('Content-Transfer-Encoding: 7bit');
  lineas.push('');
  lineas.push(texto || '');
  lineas.push('');
  lineas.push(`--${limite}`);
  lineas.push('Content-Type: text/html; charset=UTF-8');
  lineas.push('Content-Transfer-Encoding: 7bit');
  lineas.push('');
  lineas.push(html || texto || '');
  lineas.push('');
  lineas.push(`--${limite}--`);
  lineas.push('.');

  return lineas.join('\r\n') + '\r\n';
}

async function enviarCorreo(destinatario, asunto, texto, html) {
  const config = leerConfiguracion();
  if (!estaConfigurado()) {
    const error = new Error('Servicio de correo no configurado');
    error.codigo = 'CORREO_NO_CONFIGURADO';
    error.statusCode = 503;
    error.detalle = 'Defina SMTP_HOST, SMTP_PORT, SMTP_FROM (y SMTP_USER/SMTP_PASS si requiere autenticación) en el entorno.';
    throw error;
  }

  const flujo = await crearConexion(config);
  try {
    await iniciarSesionSmtp(flujo, config);

    const de = config.remitente;
    const mensaje = construirMensaje({ de, para: destinatario, asunto, texto, html });

    await enviarComando(flujo, `MAIL FROM:<${de}>`);
    await enviarComando(flujo, `RCPT TO:<${destinatario}>`);
    await enviarComando(flujo, 'DATA');
    await enviarComando(flujo, mensaje);
    await enviarComando(flujo, 'QUIT');
  } finally {
    try { flujo.end(); } catch (_) {}
  }
}

module.exports = {
  enviarCorreo,
  estaConfigurado,
  leerConfiguracion,
};
