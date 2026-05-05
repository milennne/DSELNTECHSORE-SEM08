const router = require('express').Router();
const pool = require('../config/db');

const auth = require('../middlewares/auth.middleware');
const checkRole = require('../middlewares/role.middleware');

// 🔹 CREATE (solo Admin)
router.post('/', auth, checkRole(['Admin']), async (req, res) => {
  const { nombre, descripcion } = req.body;

  await pool.query(
    "INSERT INTO roles (nombre, descripcion) VALUES (?, ?)",
    [nombre, descripcion]
  );

  res.json({ msg: "Rol creado" });
});

// 🔹 READ (todos)
router.get('/', auth, async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM roles");
  res.json(rows);
});

// 🔹 UPDATE (solo Admin)
router.put('/:id', auth, checkRole(['Admin']), async (req, res) => {
  const { nombre, descripcion } = req.body;

  await pool.query(
    "UPDATE roles SET nombre=?, descripcion=? WHERE id=?",
    [nombre, descripcion, req.params.id]
  );

  res.json({ msg: "Rol actualizado" });
});

// 🔹 DELETE (solo Admin y sin usuarios)
router.delete('/:id', auth, checkRole(['Admin']), async (req, res) => {

  const [existe] = await pool.query(
    "SELECT * FROM usuario_roles WHERE rol_id=?",
    [req.params.id]
  );

  if (existe.length > 0) {
    return res.status(400).json({
      msg: "No se puede eliminar, hay usuarios asignados"
    });
  }

  await pool.query("DELETE FROM roles WHERE id=?", [req.params.id]);

  res.json({ msg: "Rol eliminado" });
});

module.exports = router;