const jwt = require('jsonwebtoken');
require('dotenv').config();

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token manquant' });
  }

  const token = authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token manquant' });
  }

  try {
    const jwtSecret = process.env.JWT_SECRET || 'secret_key_alight_mea_2024';
    const decoded = jwt.verify(token, jwtSecret);
    req.userId = decoded.id;
    req.userRole = decoded.role;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token invalide' });
  }
};

const roleMiddleware = (allowedRoles) => {
  return (req, res, next) => {
    const userRole = (req.userRole || '').toString().toLowerCase();
    const allowed = allowedRoles.map(r => r.toString().toLowerCase());
    if (!userRole || !allowed.includes(userRole)) {
      return res.status(403).json({ error: 'Accès refusé - rôle insuffisant' });
    }
    next();
  };
};

module.exports = {
  authMiddleware,
  roleMiddleware
};
