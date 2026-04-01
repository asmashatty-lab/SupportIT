const jwt = require('jsonwebtoken');

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: '24h'
  });
};

const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return null;
  }
};

const validateEmail = (email) => {
  const allowedDomains = ['@alight.eu', '@615v2s.onmicrosoft.com'];
  return allowedDomains.some(domain => email.endsWith(domain));
};

module.exports = {
  generateToken,
  verifyToken,
  validateEmail
};
