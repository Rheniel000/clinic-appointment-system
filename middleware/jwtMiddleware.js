const jwt = require('jsonwebtoken');

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(403).json({ message: 'No token provided' });

  const token = authHeader.split(' ')[1];
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ message: 'Invalid or expired token' });
    req.user = decoded;
    next();
  });
}

function isDoctor(req, res, next) {
  if (req.user.role === 'doctor') return next();
  return res.status(403).json({ message: 'Access denied: not doctor' });
}

function isPatient(req, res, next) {
  if (req.user.role === 'patient') return next();
  return res.status(403).json({ message: 'Access denied: not patient' });
}

module.exports = { authenticateToken, isDoctor, isPatient };
