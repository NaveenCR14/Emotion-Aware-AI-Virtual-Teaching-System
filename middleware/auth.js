const requireLogin = (req, res, next) => {
  if (!req.session.userId) {
    return res.redirect('/auth/login');
  }
  next();
};

const requireGuest = (req, res, next) => {
  if (req.session.userId) {
    if (req.session.role === 'admin') {
      return res.redirect('/admin');
    }
    return res.redirect('/dashboard');
  }
  next();
};

const requireAdmin = (req, res, next) => {
  if (!req.session.userId || req.session.role !== 'admin') {
    return res.status(403).send('Access denied');
  }
  next();
};

module.exports = {
  requireLogin,
  requireGuest,
  requireAdmin
};
