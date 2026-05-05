const puede = (user, accion, recurso) => {

  // ADMIN → todo permitido
  if (user.rol === 'Admin') return true;

  // =====================
  // PRODUCTOS
  // =====================

  if (recurso.tipo === 'producto') {

    // 🔍 SELECT
    if (accion === 'READ') {
      if (user.rol === 'Gerente' || user.rol === 'Empleado') {
        return recurso.tienda_id === user.tienda_id;
      }
      if (user.rol === 'Auditor') return true;
    }

    // ➕ INSERT
    if (accion === 'CREATE') {
      if (user.rol === 'Gerente') {
        return recurso.tienda_id === user.tienda_id;
      }
      if (user.rol === 'Empleado') {
        return !recurso.es_premium && recurso.tienda_id === user.tienda_id;
      }
    }

    // ✏️ UPDATE
    if (accion === 'UPDATE') {
      if (user.rol === 'Gerente') {
        return recurso.tienda_id === user.tienda_id;
      }
      if (user.rol === 'Empleado') {
        return recurso.tienda_id === user.tienda_id && recurso.soloStock;
      }
    }

    // ❌ DELETE
    if (accion === 'DELETE') {
      if (user.rol === 'Gerente') {
        return recurso.tienda_id === user.tienda_id && !recurso.es_premium;
      }
    }
  }

  return false;
};

module.exports = { puede };