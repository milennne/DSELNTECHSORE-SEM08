const { puede } = require('../utils/policy-engine');

module.exports = (accion) => {
  return async (req, res, next) => {

    const user = req.user;

    const recurso = {
      tipo: 'producto',
      tienda_id: req.body.tienda_id,
      es_premium: req.body.es_premium,
      soloStock: Object.keys(req.body).length === 1 && req.body.stock
    };

    if (!puede(user, accion, recurso)) {
      return res.status(403).json({ msg: "No autorizado (ABAC)" });
    }

    next();
  };
};