const { pool } = require('../config/base-datos');

async function verificarConexion(connection = pool) {
  const [rows] = await connection.query('SELECT 1 AS conexion');
  return Number(rows[0]?.conexion) === 1;
}

module.exports = {
  verificarConexion,
};
