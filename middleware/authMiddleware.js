const protect = (req, res, next) => {
  if (req.session && req.session.user) {
    req.user = req.session.user;
    return next();
  }
  res.redirect('/login');
};

const forwardAuthenticated = (req, res, next) => {
  if (req.session && req.session.user) {
    return res.redirect('/tasks');
  }
  next();
};

module.exports = { protect, forwardAuthenticated };