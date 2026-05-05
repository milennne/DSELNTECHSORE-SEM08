const pool = require('../config/db');

async function log({ usuarioId, accion, recurso, recursoId, detalle, ip, resultado }) {
  try {
    await pool.query(
      `INSERT INTO audit_log (usuario_id, accion, recurso, recurso_id, detalle, ip_address, resultado)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [usuarioId || null, accion, recurso, recursoId || null, detalle || null, ip || null, resultado]
    );
  } catch(err) {
    console.error('Error guardando audit log:', err.message);
  }
}

module.exports = { log };