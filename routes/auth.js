const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../database');
const { requireGuest, requireLogin } = require('../middleware/auth');

const router = express.Router();

// Register page
router.get('/register', requireGuest, (req, res) => {
  res.render('register', { user: null, error: null });
});

// Register handler
router.post('/register', requireGuest, (req, res) => {
  const { name, email, password, role } = req.body;
  
  try {
    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return res.render('register', { user: null, error: 'Email already registered' });
    }
    
    const hashedPassword = bcrypt.hashSync(password, 10);
    const userRole = role === 'admin' ? 'student' : 'student'; // Always student unless manually set
    
    const result = db.prepare(`
      INSERT INTO users (name, email, password, role)
      VALUES (?, ?, ?, ?)
    `).run(name, email, hashedPassword, userRole);
    
    req.session.userId = result.lastInsertRowid;
    req.session.name = name;
    req.session.role = userRole;
    
    res.redirect('/dashboard');
  } catch (error) {
    res.render('register', { user: null, error: 'Registration failed. Please try again.' });
  }
});

// Login page
router.get('/login', requireGuest, (req, res) => {
  res.render('login', { user: null, error: null });
});

// Login handler
router.post('/login', requireGuest, (req, res) => {
  const { email, password } = req.body;
  
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.render('login', { user: null, error: 'Invalid email or password' });
  }
  
  req.session.userId = user.id;
  req.session.name = user.name;
  req.session.role = user.role;
  
  if (user.role === 'admin') {
    return res.redirect('/admin');
  }
  
  res.redirect('/dashboard');
});

// Logout
router.get('/logout', requireLogin, (req, res) => {
  req.session.destroy();
  res.redirect('/auth/login');
});

module.exports = router;
