function requireAdmin(req, res, next) {
  if (req.session?.role === 'admin') return next();
  req.flash('error', 'Admin access required.');
  res.redirect('/auth/login?role=admin');
}

function requireInstructor(req, res, next) {
  if (req.session?.role === 'instructor') return next();
  req.flash('error', 'Please log in as an instructor.');
  res.redirect('/auth/login?role=instructor');
}

function requireStudent(req, res, next) {
  if (req.session?.role === 'student') return next();
  req.flash('error', 'Please log in to access your dashboard.');
  res.redirect('/auth/login?role=student');
}

function requireAny(req, res, next) {
  if (req.session?.role) return next();
  req.flash('error', 'Please log in.');
  res.redirect('/auth/login');
}

module.exports = { requireAdmin, requireInstructor, requireStudent, requireAny };
