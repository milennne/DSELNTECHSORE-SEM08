// server.js - Punto de entrada de la aplicación TechStore API
 
require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const app     = express();
const auth = require('./middlewares/auth.middleware');

 
// ── Middlewares globales ──────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
 
// ── Rutas (se irán agregando por fase) ───────────────────────
// Fase 1: Autenticación
app.use('/api/auth',     require('./routes/auth.routes'));
 
// Fase 2: RBAC
app.use('/api/roles',    require('./routes/roles.routes'));
app.use('/api/usuarios', require('./routes/usuarios.routes'));
 
// Fase 3: ABAC
app.use('/api/productos', require('./routes/productos.routes'));
 
// ── Ruta de salud ─────────────────────────────────────────────
app.get('/', (req, res) => {
    res.json({ mensaje: '🛒 TechStore API funcionando', version: '1.0.0' });
});

app.get('/api/audit', require('./middlewares/auth.middleware'), async (req, res) => {
  try {
    const pool = require('./config/db');
    if (req.user.rol !== 'Admin') {
      return res.status(403).json({ msg: 'Solo administradores' });
    }
    const [rows] = await pool.query(`
      SELECT al.id, al.accion, al.recurso, al.recurso_id,
             al.detalle, al.ip_address, al.resultado, al.fecha,
             u.email, u.nombre_completo
      FROM audit_log al
      LEFT JOIN usuarios u ON u.id = al.usuario_id
      ORDER BY al.fecha DESC
      LIMIT 200
    `);
    res.json(rows);
  } catch(err) {
    res.status(500).json({ msg: 'Error' });
  }
});
 
// ── Manejo de rutas no encontradas ────────────────────────────
app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
});
 
// ── Manejo global de errores ──────────────────────────────────
app.use((err, req, res, next) => {
    console.error('Error no manejado:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
});
 
// ── Iniciar servidor ──────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 TechStore API corriendo en http://localhost:${PORT}`);
});
