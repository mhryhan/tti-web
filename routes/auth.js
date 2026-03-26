const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { Admins, Instructors, Students } = require('../middleware/db');

// GET login page
router.get('/login', (req, res) => {
  const role = req.query.role || 'student';
  if (req.session.role) return res.redirect(dashboardFor(req.session.role));
  res.render('auth/login', { title: 'Login – TTI LMS', role });
});

// POST login
router.post('/login', async (req, res) => {
  const { email, password, role } = req.body;
  try {
    let user = null;
    if (role === 'admin') {
      user = Admins.findByUsername(email) || Admins.findByUsername(email.split('@')[0]);
      // also try email match
      if (!user) {
        const db = require('../middleware/db');
        // admins use username field
        user = Admins.findByUsername(email);
      }
    } else if (role === 'instructor') {
      user = Instructors.findByEmail(email);
      if (user && !user.approved) {
        req.flash('error', 'Your account is pending admin approval.');
        return res.redirect('/auth/login?role=instructor');
      }
    } else {
      user = Students.findByEmail(email);
    }

    if (!user) {
      req.flash('error', 'Invalid credentials. Please try again.');
      return res.redirect('/auth/login?role=' + role);
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      req.flash('error', 'Invalid credentials. Please try again.');
      return res.redirect('/auth/login?role=' + role);
    }

    req.session.role = role;
    req.session.userId = user.id;
    req.session.userName = user.name || user.username;
    req.flash('success', 'Welcome back, ' + (user.name || user.username) + '!');
    res.redirect(dashboardFor(role));
  } catch (err) {
    console.error(err);
    req.flash('error', 'Login error. Please try again.');
    res.redirect('/auth/login?role=' + (req.body.role || 'student'));
  }
});

// GET register (students & instructors only)
router.get('/register', (req, res) => {
  const role = req.query.role || 'student';
  if (role === 'admin') return res.redirect('/auth/login?role=admin');
  res.render('auth/register', { title: 'Register – TTI LMS', role });
});

// POST register
router.post('/register', async (req, res) => {
  const { name, email, password, phone, role } = req.body;
  try {
    const hash = await bcrypt.hash(password, 10);
    if (role === 'instructor') {
      const existing = Instructors.findByEmail(email);
      if (existing) { req.flash('error', 'Email already registered.'); return res.redirect('/auth/register?role=instructor'); }
      Instructors.create({ name, email: email.toLowerCase(), passwordHash: hash, phone, bio: req.body.bio || '', expertise: req.body.expertise || '', avatar: '' });
      req.flash('success', 'Registration submitted! Admin will approve your account shortly.');
      res.redirect('/auth/login?role=instructor');
    } else {
      const existing = Students.findByEmail(email);
      if (existing) { req.flash('error', 'Email already registered.'); return res.redirect('/auth/register?role=student'); }
      Students.create({ name, email: email.toLowerCase(), passwordHash: hash, phone, avatar: '' });
      req.flash('success', 'Account created! You can now log in.');
      res.redirect('/auth/login?role=student');
    }
  } catch (err) {
    console.error(err);
    req.flash('error', 'Registration failed. Please try again.');
    res.redirect('/auth/register?role=' + (req.body.role || 'student'));
  }
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

function dashboardFor(role) {
  if (role === 'admin') return '/admin';
  if (role === 'instructor') return '/instructor';
  return '/student';
}

module.exports = router;
