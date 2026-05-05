const pool = require('../config/db');

const User = {
  async create(user) {
    const [result] = await pool.query(
      `INSERT INTO usuarios (email, password_hash, nombre_completo, tienda_id)
       VALUES (?, ?, ?, ?)`,
      [user.email, user.password_hash, user.nombre_completo, user.tienda_id]
    );
    return result;
  },

  async findByEmail(email) {
    const [rows] = await pool.query(
      `SELECT * FROM usuarios WHERE email = ?`,
      [email]
    );
    return rows[0];
  }
};

module.exports = User;