const router = require('express').Router();
const pool = require('../config/db');
const auth = require('../middlewares/auth.middleware');
const audit = require('../utils/audit'); // ← AGREGAR

// 🟢 GET /api/productos (SELECT)
router.get('/', auth, async (req, res) => {
  try {
    const { rol, tienda_id } = req.user;
    let rows;

    if (rol === 'Admin' || rol === 'Auditor') {
      [rows] = await pool.query("SELECT * FROM productos");
      await audit.log({ usuarioId: req.user.id, accion: 'SELECT', recurso: 'productos', ip: req.ip, resultado: 'exitoso' }); // ← AGREGAR
      return res.json(rows);
    }

    if (rol === 'Gerente' || rol === 'Empleado') {
      [rows] = await pool.query("SELECT * FROM productos WHERE tienda_id = ?", [tienda_id]);
      await audit.log({ usuarioId: req.user.id, accion: 'SELECT', recurso: 'productos', ip: req.ip, resultado: 'exitoso' }); // ← AGREGAR
      return res.json(rows);
    }

    await audit.log({ usuarioId: req.user.id, accion: 'SELECT', recurso: 'productos', ip: req.ip, resultado: 'denegado' }); // ← AGREGAR
    return res.status(403).json({ msg: "Rol no válido" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Error interno" });
  }
});


// 🟢 POST /api/productos (INSERT)
router.post('/', auth, async (req, res) => {
  try {
    const { rol, tienda_id, id } = req.user;
    const { nombre, descripcion, precio, stock, categoria, tienda_id: tiendaBody, es_premium } = req.body;

    if (rol === 'Auditor') {
      await audit.log({ usuarioId: id, accion: 'INSERT', recurso: 'productos', ip: req.ip, resultado: 'denegado' }); // ← AGREGAR
      return res.status(403).json({ msg: "Auditor no puede crear" });
    }

    if (rol === 'Admin') {
      const [result] = await pool.query(
        "INSERT INTO productos (nombre, descripcion, precio, stock, categoria, tienda_id, es_premium, creado_por) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [nombre, descripcion, precio, stock, categoria, tiendaBody, es_premium, id]
      );
      await audit.log({ usuarioId: id, accion: 'INSERT', recurso: 'productos', recursoId: result.insertId, ip: req.ip, resultado: 'exitoso' }); // ← AGREGAR
      return res.json({ msg: "Admin creó producto" });
    }

    if (rol === 'Gerente') {
      if (tiendaBody !== tienda_id) {
        await audit.log({ usuarioId: id, accion: 'INSERT', recurso: 'productos', ip: req.ip, resultado: 'denegado' }); // ← AGREGAR
        return res.status(403).json({ msg: "Solo puedes crear en tu tienda" });
      }
      const [result] = await pool.query(
        "INSERT INTO productos (nombre, descripcion, precio, stock, categoria, tienda_id, es_premium, creado_por) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [nombre, descripcion, precio, stock, categoria, tiendaBody, es_premium, id]
      );
      await audit.log({ usuarioId: id, accion: 'INSERT', recurso: 'productos', recursoId: result.insertId, ip: req.ip, resultado: 'exitoso' }); // ← AGREGAR
      return res.json({ msg: "Gerente creó producto" });
    }

    if (rol === 'Empleado') {
      if (tiendaBody !== tienda_id) {
        await audit.log({ usuarioId: id, accion: 'INSERT', recurso: 'productos', ip: req.ip, resultado: 'denegado' }); // ← AGREGAR
        return res.status(403).json({ msg: "Solo puedes crear en tu tienda" });
      }
      if (es_premium) {
        await audit.log({ usuarioId: id, accion: 'INSERT', recurso: 'productos', ip: req.ip, resultado: 'denegado' }); // ← AGREGAR
        return res.status(403).json({ msg: "Empleado no puede crear premium" });
      }
      const [result] = await pool.query(
        "INSERT INTO productos (nombre, descripcion, precio, stock, categoria, tienda_id, es_premium, creado_por) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [nombre, descripcion, precio, stock, categoria, tiendaBody, es_premium, id]
      );
      await audit.log({ usuarioId: id, accion: 'INSERT', recurso: 'productos', recursoId: result.insertId, ip: req.ip, resultado: 'exitoso' }); // ← AGREGAR
      return res.json({ msg: "Empleado creó producto" });
    }

    return res.status(403).json({ msg: "Rol no válido" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Error interno" });
  }
});


// 🟢 PUT /api/productos/:id (UPDATE)
router.put('/:id', auth, async (req, res) => {
  try {
    const { rol, tienda_id } = req.user;
    const idProducto = req.params.id;

    const [rows] = await pool.query("SELECT * FROM productos WHERE id = ?", [idProducto]);
    const producto = rows[0];
    if (!producto) return res.status(404).json({ msg: "Producto no encontrado" });

    if (rol === 'Auditor') {
      await audit.log({ usuarioId: req.user.id, accion: 'UPDATE', recurso: 'productos', recursoId: idProducto, ip: req.ip, resultado: 'denegado' }); // ← AGREGAR
      return res.status(403).json({ msg: "Auditor no puede actualizar" });
    }

    if (rol === 'Admin') {
      await pool.query("UPDATE productos SET ? WHERE id = ?", [req.body, idProducto]);
      await audit.log({ usuarioId: req.user.id, accion: 'UPDATE', recurso: 'productos', recursoId: idProducto, ip: req.ip, resultado: 'exitoso' }); // ← AGREGAR
      return res.json({ msg: "Admin actualizó producto" });
    }

    if (rol === 'Gerente') {
      if (producto.tienda_id !== tienda_id) {
        await audit.log({ usuarioId: req.user.id, accion: 'UPDATE', recurso: 'productos', recursoId: idProducto, ip: req.ip, resultado: 'denegado' }); // ← AGREGAR
        return res.status(403).json({ msg: "No es tu tienda" });
      }
      if (req.body.categoria) {
        await audit.log({ usuarioId: req.user.id, accion: 'UPDATE', recurso: 'productos', recursoId: idProducto, ip: req.ip, resultado: 'denegado' }); // ← AGREGAR
        return res.status(403).json({ msg: "No puedes modificar categoría" });
      }
      await pool.query("UPDATE productos SET ? WHERE id = ?", [req.body, idProducto]);
      await audit.log({ usuarioId: req.user.id, accion: 'UPDATE', recurso: 'productos', recursoId: idProducto, ip: req.ip, resultado: 'exitoso' }); // ← AGREGAR
      return res.json({ msg: "Gerente actualizó producto" });
    }

    if (rol === 'Empleado') {
      if (producto.tienda_id !== tienda_id) {
        await audit.log({ usuarioId: req.user.id, accion: 'UPDATE', recurso: 'productos', recursoId: idProducto, ip: req.ip, resultado: 'denegado' }); // ← AGREGAR
        return res.status(403).json({ msg: "No es tu tienda" });
      }
      if (Object.keys(req.body).length !== 1 || !req.body.stock) {
        await audit.log({ usuarioId: req.user.id, accion: 'UPDATE', recurso: 'productos', recursoId: idProducto, ip: req.ip, resultado: 'denegado' }); // ← AGREGAR
        return res.status(403).json({ msg: "Solo puedes modificar stock" });
      }
      await pool.query("UPDATE productos SET stock = ? WHERE id = ?", [req.body.stock, idProducto]);
      await audit.log({ usuarioId: req.user.id, accion: 'UPDATE', recurso: 'productos', recursoId: idProducto, ip: req.ip, resultado: 'exitoso' }); // ← AGREGAR
      return res.json({ msg: "Empleado actualizó stock" });
    }

    return res.status(403).json({ msg: "Rol no válido" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Error interno" });
  }
});


// 🟢 DELETE /api/productos/:id (DELETE)
router.delete('/:id', auth, async (req, res) => {
  try {
    const { rol, tienda_id } = req.user;
    const idProducto = req.params.id;

    const [rows] = await pool.query("SELECT * FROM productos WHERE id = ?", [idProducto]);
    const producto = rows[0];
    if (!producto) return res.status(404).json({ msg: "Producto no encontrado" });

    if (rol === 'Admin') {
      await pool.query("DELETE FROM productos WHERE id = ?", [idProducto]);
      await audit.log({ usuarioId: req.user.id, accion: 'DELETE', recurso: 'productos', recursoId: idProducto, ip: req.ip, resultado: 'exitoso' }); // ← AGREGAR
      return res.json({ msg: "Admin eliminó producto" });
    }

    if (rol === 'Gerente') {
      if (producto.tienda_id !== tienda_id) {
        await audit.log({ usuarioId: req.user.id, accion: 'DELETE', recurso: 'productos', recursoId: idProducto, ip: req.ip, resultado: 'denegado' }); // ← AGREGAR
        return res.status(403).json({ msg: "No es tu tienda" });
      }
      if (producto.es_premium) {
        await audit.log({ usuarioId: req.user.id, accion: 'DELETE', recurso: 'productos', recursoId: idProducto, ip: req.ip, resultado: 'denegado' }); // ← AGREGAR
        return res.status(403).json({ msg: "No puedes eliminar premium" });
      }
      await pool.query("DELETE FROM productos WHERE id = ?", [idProducto]);
      await audit.log({ usuarioId: req.user.id, accion: 'DELETE', recurso: 'productos', recursoId: idProducto, ip: req.ip, resultado: 'exitoso' }); // ← AGREGAR
      return res.json({ msg: "Gerente eliminó producto" });
    }

    await audit.log({ usuarioId: req.user.id, accion: 'DELETE', recurso: 'productos', recursoId: idProducto, ip: req.ip, resultado: 'denegado' }); // ← AGREGAR
    return res.status(403).json({ msg: "No tienes permisos" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Error interno" });
  }
});

module.exports = router;