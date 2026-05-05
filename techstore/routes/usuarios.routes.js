const router = require('express').Router();
const auth = require('../middlewares/auth.middleware');
const checkRole = require('../middlewares/role.middleware');
const pool = require('../config/db');

// 🔒 ruta protegida (la que ya tenías)
router.get('/', auth, (req, res) => {
  res.json({
    msg: "Acceso permitido",
    user: req.user
  });
});

// 🔐 asignar rol (solo Admin)
router.post('/asignar-rol', auth, checkRole(['Admin']), async (req, res) => {
  const { usuario_id, rol_id } = req.body;
  try {
    // Elimina el rol anterior si existe, luego inserta el nuevo
    await pool.query('DELETE FROM usuario_roles WHERE usuario_id = ?', [usuario_id]);
    await pool.query(
      'INSERT INTO usuario_roles (usuario_id, rol_id, asignado_por) VALUES (?, ?, ?)',
      [usuario_id, rol_id, req.user.id]
    );
    res.json({ msg: 'Rol asignado' });
  } catch (e) {
    res.status(500).json({ msg: 'Error al asignar' });
  }
});

module.exports = router;

// Lista todos los usuarios (solo Admin)
router.get('/lista', auth, checkRole(['Admin']), async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT u.id, u.email, u.nombre_completo, u.activo,
             r.id   AS rol_id,
             r.nombre AS rol_nombre
      FROM usuarios u
      LEFT JOIN usuario_roles ur ON ur.usuario_id = u.id
      LEFT JOIN roles r          ON r.id = ur.rol_id
      ORDER BY u.nombre_completo
    `);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ msg: 'Error' });
  }
});