const router = require('express').Router();
const authController = require('../controllers/auth.controller');
const auth = require('../middlewares/auth.middleware');
const pool = require('../config/db');

router.post('/register',   authController.register);
router.post('/login',      authController.login);
router.post('/verify-mfa', authController.verifyMFA);

// Nueva ruta para obtener perfil completo con rol
router.get('/me', auth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.email, u.nombre_completo, u.tienda_id, r.nombre as rol
       FROM usuarios u
       LEFT JOIN usuario_roles ur ON ur.usuario_id = u.id
       LEFT JOIN roles r ON r.id = ur.rol_id
       WHERE u.id = ?`,
      [req.user.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ msg: 'Error obteniendo perfil' });
  }
});

module.exports = router;