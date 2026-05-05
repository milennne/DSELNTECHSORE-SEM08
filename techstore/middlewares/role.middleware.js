const pool = require('../config/db');

const checkRole = (rolesPermitidos) => {
  return async (req, res, next) => {
    try {
      const userId = req.user.id;

      const [rows] = await pool.query(`
        SELECT r.nombre
        FROM usuario_roles ur
        JOIN roles r ON ur.rol_id = r.id
        WHERE ur.usuario_id = ?
      `, [userId]);

      const rolesUsuario = rows.map(r => r.nombre);

      const tienePermiso = rolesPermitidos.some(rol =>
        rolesUsuario.includes(rol)
      );

      if (!tienePermiso) {
        return res.status(403).json({
          msg: "No tienes permisos para esta acción"
        });
      }

      req.roles = rolesUsuario;
      next();

    } catch (error) {
      console.error(error);
      res.status(500).json({ msg: "Error en autorización" });
    }
  };
};

module.exports = checkRole;