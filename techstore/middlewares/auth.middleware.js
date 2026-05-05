const jwt = require('jsonwebtoken');
const pool = require('../config/db');

module.exports = async (req, res, next) => {

  const authHeader = req.headers['authorization'];

  if (!authHeader) {
    return res.status(401).json({ msg: "No hay token" });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 🔥 TRAER ROL DESDE BD
    const [roles] = await pool.query(`
      SELECT r.nombre
      FROM usuario_roles ur
      JOIN roles r ON ur.rol_id = r.id
      WHERE ur.usuario_id = ?
    `, [decoded.id]);

    // 🔥 ARMAR USER COMPLETO
    req.user = {
      id: decoded.id,
      tienda_id: decoded.tienda_id,
      rol: roles[0]?.nombre
    };

    next();

  } catch (error) {
    console.error(error);
    return res.status(403).json({ msg: "Token inválido" });
  }
};