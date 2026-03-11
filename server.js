require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');

// Initialize database
require('./database');

const authRoutes = require('./routes/auth');
const courseRoutes = require('./routes/courses');
const lessonRoutes = require('./routes/lessons');
const enrollmentRoutes = require('./routes/enrollments');
const progressRoutes = require('./routes/progress');
const quizRoutes = require('./routes/quiz');
const certificateRoutes = require('./routes/certificates');
const emotionRoutes = require('./routes/emotion');
const adminRoutes = require('./routes/admin');

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'emolearn-secret-key-2024',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Make user session available to all views
app.use((req, res, next) => {
  res.locals.user = req.session;
  next();
});

// Routes
app.use('/auth', authRoutes);
app.use('/courses', courseRoutes);
app.use('/lessons', lessonRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/emotion', emotionRoutes);
app.use('/admin', adminRoutes);

// Dashboard
app.get('/dashboard', (req, res) => {
  if (!req.session.userId) {
    return res.redirect('/auth/login');
  }
  if (req.session.role === 'admin') {
    return res.redirect('/admin');
  }
  
  const db = require('./database');
  const enrollments = db.prepare(`
    SELECT e.*, c.title, c.description, c.instructor, c.thumbnail, c.difficulty,
      (SELECT COUNT(*) FROM lessons WHERE course_id = c.id) as total_lessons,
      (SELECT COUNT(*) FROM progress p
       JOIN lessons l ON p.lesson_id = l.id
       WHERE p.user_id = e.user_id AND l.course_id = c.id AND p.completed = 1) as completed_lessons
    FROM enrollments e
    JOIN courses c ON e.course_id = c.id
    WHERE e.user_id = ?
    ORDER BY e.enrolled_at DESC
  `).all(req.session.userId);
  
  const lessonsCompleted = db.prepare(`
    SELECT COUNT(*) as count FROM progress WHERE user_id = ? AND completed = 1
  `).get(req.session.userId);
  
  const quizStats = db.prepare(`
    SELECT AVG(CAST(score AS FLOAT) / total * 100) as accuracy
    FROM quiz_scores
    WHERE user_id = ?
  `).get(req.session.userId);
  
  const emotionStats = db.prepare(`
    SELECT emotion, COUNT(*) as count
    FROM emotion_logs
    WHERE user_id = ?
    GROUP BY emotion
  `).all(req.session.userId);
  
  let engagementScore = 0;
  if (emotionStats.length > 0) {
    const totalEmotions = emotionStats.reduce((sum, e) => sum + e.count, 0);
    const positiveEmotions = emotionStats
      .filter(e => ['happy', 'surprised'].includes(e.emotion))
      .reduce((sum, e) => sum + e.count, 0);
    engagementScore = Math.round((positiveEmotions / totalEmotions) * 100);
  }
  
  const certificates = db.prepare(`
    SELECT cert.*, c.title as course_name
    FROM certificates cert
    JOIN courses c ON cert.course_id = c.id
    WHERE cert.user_id = ?
    ORDER BY cert.created_at DESC
  `).all(req.session.userId);
  
  res.render('dashboard', { 
    user: req.session,
    section: 'overview',
    enrollments,
    lessonsCompleted: lessonsCompleted.count,
    quizAccuracy: quizStats.accuracy ? Math.round(quizStats.accuracy) : 0,
    engagementScore,
    certificates
  });
});

// Home page
app.get('/', (req, res) => {
  if (req.session.userId) {
    if (req.session.role === 'admin') {
      return res.redirect('/admin');
    }
    return res.redirect('/dashboard');
  }
  res.render('index', { user: null });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`EmoLearn server running on http://localhost:${PORT}`);
  console.log(`Admin login: admin@emolearn.com / admin123`);
});
