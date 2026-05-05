const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { generarCodigo, enviarCodigo } = require('../utils/mfa.utils');
const audit = require('../utils/audit'); // ← NUEVO

// 🔐 REGISTRO
exports.register = async (req, res) => {
  try {
    const { email, password, nombre_completo, tienda_id } = req.body;

    if (!email || !password || !nombre_completo) {
      return res.status(400).json({ msg: "Faltan datos" });
    }

    const regex = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
    if (!regex.test(password)) {
      return res.status(400).json({
        msg: "La contraseña debe tener mínimo 8 caracteres, mayúscula, número y carácter especial"
      });
    }

    const [existe] = await pool.query(
      "SELECT id FROM usuarios WHERE email = ?",
      [email]
    );

    if (existe.length > 0) {
      return res.status(400).json({ msg: "El email ya está registrado" });
    }

    const hash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      `INSERT INTO usuarios (email, password_hash, nombre_completo, tienda_id)
       VALUES (?, ?, ?, ?)`,
      [email, hash, nombre_completo, tienda_id]
    );

    // ✅ LOG REGISTRO
    await audit.log({
      usuarioId: result.insertId,
      accion: 'REGISTRO',
      recurso: 'auth',
      ip: req.ip,
      resultado: 'exitoso'
    });

    res.json({ msg: "Usuario registrado correctamente" });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error interno del servidor" });
  }
};


// 🔐 LOGIN + BLOQUEO + MFA
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const [rows] = await pool.query(
      "SELECT * FROM usuarios WHERE email = ?",
      [email]
    );

    const user = rows[0];

    if (!user) {
      return res.status(404).json({ msg: "Usuario no encontrado" });
    }

    // 🚫 bloqueo por intentos
    if (user.login_intentos >= process.env.MAX_LOGIN_ATTEMPTS) {
      // ✅ LOG BLOQUEO
      await audit.log({
        usuarioId: user.id,
        accion: 'LOGIN_BLOQUEADO',
        recurso: 'auth',
        ip: req.ip,
        resultado: 'denegado'
      });
      return res.status(403).json({ msg: "Cuenta bloqueada por intentos fallidos" });
    }

    const valid = await bcrypt.compare(password, user.password_hash);

    if (!valid) {
      await pool.query(
        "UPDATE usuarios SET login_intentos = login_intentos + 1 WHERE id = ?",
        [user.id]
      );

      // ✅ LOG LOGIN FALLIDO
      await audit.log({
        usuarioId: user.id,
        accion: 'LOGIN_FALLIDO',
        recurso: 'auth',
        ip: req.ip,
        resultado: 'denegado'
      });

      return res.status(401).json({ msg: "Credenciales incorrectas" });
    }

    // reset intentos
    await pool.query(
      "UPDATE usuarios SET login_intentos = 0 WHERE id = ?",
      [user.id]
    );

    // 🔐 MFA
    const codigo = generarCodigo();

    await pool.query(
      `UPDATE usuarios 
       SET mfa_secret=?, 
           mfa_expira_en=DATE_ADD(NOW(), INTERVAL 5 MINUTE),
           mfa_intentos=0
       WHERE id=?`,
      [codigo, user.id]
    );

    await enviarCodigo(user.email, codigo);

    // ✅ LOG MFA ENVIADO
    await audit.log({
      usuarioId: user.id,
      accion: 'MFA_ENVIADO',
      recurso: 'auth',
      ip: req.ip,
      resultado: 'exitoso'
    });

    res.json({ msg: "Código MFA enviado al correo" });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error interno del servidor" });
  }
};


// 🔐 VERIFY MFA
exports.verifyMFA = async (req, res) => {
  try {
    const { email, codigo } = req.body;

    const [rows] = await pool.query(
      "SELECT * FROM usuarios WHERE email = ?",
      [email]
    );

    const user = rows[0];

    if (!user) {
      return res.status(404).json({ msg: "Usuario no encontrado" });
    }

    // 🚫 límite de intentos MFA
    if (user.mfa_intentos >= process.env.MAX_MFA_ATTEMPTS) {
      // ✅ LOG MFA BLOQUEADO
      await audit.log({
        usuarioId: user.id,
        accion: 'MFA_BLOQUEADO',
        recurso: 'auth',
        ip: req.ip,
        resultado: 'denegado'
      });
      return res.status(403).json({ msg: "Máximo de intentos MFA alcanzado" });
    }

    // ⏰ expiración
    if (new Date(user.mfa_expira_en) < new Date()) {
      return res.status(400).json({ msg: "Código expirado" });
    }

    // ❌ código incorrecto
    if (user.mfa_secret !== codigo) {
      await pool.query(
        "UPDATE usuarios SET mfa_intentos = mfa_intentos + 1 WHERE id=?",
        [user.id]
      );

      // ✅ LOG MFA FALLIDO
      await audit.log({
        usuarioId: user.id,
        accion: 'MFA_FALLIDO',
        recurso: 'auth',
        ip: req.ip,
        resultado: 'denegado'
      });

      return res.status(400).json({ msg: "Código incorrecto" });
    }

    // limpiar MFA
    await pool.query(
      "UPDATE usuarios SET mfa_secret=NULL, mfa_intentos=0 WHERE id=?",
      [user.id]
    );

    // 🎯 TOKEN FINAL
    const token = jwt.sign(
      { id: user.id, tienda_id: user.tienda_id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    // ✅ LOG LOGIN EXITOSO
    await audit.log({
      usuarioId: user.id,
      accion: 'LOGIN_EXITOSO',
      recurso: 'auth',
      ip: req.ip,
      resultado: 'exitoso'
    });

    res.json({ token });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error interno del servidor" });
  }
};