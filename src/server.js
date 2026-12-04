
const app = require('./config/app');
const entorno = require('./config/entorno');

const {
  probarConexion,
  cerrarPool,
} = require('./config/db');
const pedidosRepository = require('./repositories/pedidos.repository');
const { crearServicioPedidos } = require('./services/pedidos.service');
const {
  crearProgramadorPedidosVencidos,
} = require('./utils/programador-pedidos-vencidos');
const { crearServicioCorreo } = require('./services/correo.service');

let server;
let cerrando = false;
const servicioCorreo = crearServicioCorreo();
const programadorPedidos = crearProgramadorPedidosVencidos(
  crearServicioPedidos(pedidosRepository),
  {
    servicioCorreo: servicioCorreo.estaDisponible() ? servicioCorreo : null,
    obtenerDestinatarioPedido: async (idPedido) => {
      // La tabla Clientes no garantiza un campo de correo poblado.
      // Si se configura un correo de contacto para notificaciones, se puede
      // retornar aquí. De lo contrario, se omite la notificación sin error.
      return null;
    },
  }
);

async function iniciarServidor() {
  try {
    await probarConexion();

    console.info('MySQL conectado correctamente');
    programadorPedidos.iniciar();

    server = app.listen(entorno.port, () => {
      console.info(`API escuchando en el puerto ${entorno.port}`);
      console.info(`URL base: http://localhost:${entorno.port}/api/v1`);
    });
  } catch (error) {
    console.error('Error al iniciar la aplicación:', error.message);
    process.exitCode = 1;

    try {
      await cerrarPool();
    } catch (poolError) {
      console.error('Error al cerrar MySQL:', poolError.message);
    }
  }
}

async function detener(signal) {
  if (cerrando) return;

  cerrando = true;
  console.info(`Señal ${signal} recibida; cerrando servidor`);

  try {
    await programadorPedidos.detener();
  } catch (error) {
    console.error('Error al detener el programador de pedidos:', error.message);
    process.exitCode = 1;
  }

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }

    await cerrarPool();

    console.info('Servidor y MySQL cerrados correctamente');
  } catch (error) {
    console.error('Error durante el cierre:', error.message);
    process.exitCode = 1;
  }
}

process.once('SIGINT', () => detener('SIGINT'));
process.once('SIGTERM', () => detener('SIGTERM'));

iniciarServidor();
