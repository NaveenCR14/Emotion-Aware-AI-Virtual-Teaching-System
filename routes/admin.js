const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../database');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../public/uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only image files are allowed!'));
  }
});

// Admin dashboard
router.get('/', requireAdmin, (req, res) => {
  const courses = db.prepare('SELECT * FROM courses ORDER BY created_at DESC').all();
  const totalStudents = db.prepare('SELECT COUNT(*) as count FROM users WHERE role = ?').get('student');
  const totalEnrollments = db.prepare('SELECT COUNT(*) as count FROM enrollments').get();
  const totalLessons = db.prepare('SELECT COUNT(*) as count FROM lessons').get();
  
  res.render('admin/index', { 
    user: req.session,
    courses,
    stats: {
      totalStudents: totalStudents.count,
      totalEnrollments: totalEnrollments.count,
      totalLessons: totalLessons.count,
      totalCourses: courses.length
    }
  });
});

// Course management
router.get('/courses', requireAdmin, (req, res) => {
  const courses = db.prepare(`
    SELECT c.*, 
      (SELECT COUNT(*) FROM lessons WHERE course_id = c.id) as lesson_count,
      (SELECT COUNT(*) FROM enrollments WHERE course_id = c.id) as enrollment_count
    FROM courses c
    ORDER BY c.created_at DESC
  `).all();
  
  res.render('admin/courses', { user: req.session, courses });
});

// Create course
router.post('/courses', requireAdmin, upload.single('thumbnail'), (req, res) => {
  const { title, description, instructor, difficulty } = req.body;
  
  const thumbnail = req.file ? '/uploads/' + req.file.filename : null;
  
  db.prepare(`
    INSERT INTO courses (title, description, instructor, thumbnail, difficulty)
    VALUES (?, ?, ?, ?, ?)
  `).run(title, description, instructor, thumbnail, difficulty || 'Beginner');
  
  res.redirect('/admin/courses');
});

// Update course
router.put('/courses/:id', requireAdmin, upload.single('thumbnail'), (req, res) => {
  const { title, description, instructor, difficulty } = req.body;
  
  if (req.file) {
    db.prepare(`
      UPDATE courses SET title = ?, description = ?, instructor = ?, thumbnail = ?, difficulty = ?
      WHERE id = ?
    `).run(title, description, instructor, '/uploads/' + req.file.filename, difficulty, req.params.id);
  } else {
    db.prepare(`
      UPDATE courses SET title = ?, description = ?, instructor = ?, difficulty = ?
      WHERE id = ?
    `).run(title, description, instructor, difficulty, req.params.id);
  }
  
  res.json({ success: true });
});

// Delete course
router.delete('/courses/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM courses WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Lesson management
router.get('/lessons', requireAdmin, (req, res) => {
  const courses = db.prepare('SELECT * FROM courses ORDER BY title').all();
  const lessons = db.prepare(`
    SELECT l.*, c.title as course_title
    FROM lessons l
    JOIN courses c ON l.course_id = c.id
    ORDER BY c.title, l.order_index
  `).all();
  
  res.render('admin/lessons', { user: req.session, courses, lessons });
});

// Create lesson
router.post('/lessons', requireAdmin, (req, res) => {
  const { course_id, title, description, video_url, order_index } = req.body;
  
  // Convert YouTube URL to embed format
  let embedUrl = video_url;
  if (video_url.includes('youtube.com/watch')) {
    const videoId = video_url.split('v=')[1]?.split('&')[0];
    if (videoId) {
      embedUrl = `https://www.youtube.com/embed/${videoId}`;
    }
  } else if (video_url.includes('youtu.be/')) {
    const videoId = video_url.split('youtu.be/')[1]?.split('?')[0];
    if (videoId) {
      embedUrl = `https://www.youtube.com/embed/${videoId}`;
    }
  }
  
  db.prepare(`
    INSERT INTO lessons (course_id, title, description, video_url, order_index)
    VALUES (?, ?, ?, ?, ?)
  `).run(course_id, title, description, embedUrl, order_index || 0);
  
  res.redirect('/admin/lessons');
});

// Update lesson
router.put('/lessons/:id', requireAdmin, (req, res) => {
  const { title, description, video_url, order_index } = req.body;
  
  // Convert YouTube URL to embed format
  let embedUrl = video_url;
  if (video_url.includes('youtube.com/watch')) {
    const videoId = video_url.split('v=')[1]?.split('&')[0];
    if (videoId) {
      embedUrl = `https://www.youtube.com/embed/${videoId}`;
    }
  } else if (video_url.includes('youtu.be/')) {
    const videoId = video_url.split('youtu.be/')[1]?.split('?')[0];
    if (videoId) {
      embedUrl = `https://www.youtube.com/embed/${videoId}`;
    }
  }
  
  db.prepare(`
    UPDATE lessons SET title = ?, description = ?, video_url = ?, order_index = ?
    WHERE id = ?
  `).run(title, description, embedUrl, order_index, req.params.id);
  
  res.json({ success: true });
});

// Delete lesson
router.delete('/lessons/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM lessons WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
