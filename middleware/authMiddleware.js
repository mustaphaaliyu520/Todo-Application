const jwt = require('jsonwebtoken');

const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.split(' ')[1]
      : req.session?.jwtToken;

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.userId = decoded.id || decoded.userId;
      return next();
    } catch (err) {
      // If an explicit Bearer header was sent and is invalid, reject immediately
      if (authHeader) {
        return res.status(401).json({ message: 'Invalid or expired JWT token' });
      }
    }
  }

  // Fallback to existing session userId
  if (req.session && req.session.userId) {
    req.userId = req.session.userId;
    return next();
  }

  // Handle API vs browser redirect
  if (req.headers.accept?.includes('application/json') || req.headers.authorization) {
    return res.status(401).json({ message: 'Unauthorized: Please log in' });
  }
  return res.redirect('/login');
};

module.exports = { protect };