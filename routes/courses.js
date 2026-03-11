const express = require('express');
const db = require('../database');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();

// API: Get all courses as JSON
router.get('/api', (req, res) => {
  const courses = db.prepare(`
    SELECT c.*, 
      (SELECT COUNT(*) FROM lessons WHERE course_id = c.id) as lesson_count
    FROM courses c
    ORDER BY c.created_at DESC
  `).all();
  res.json(courses);
});

// Get all courses (page)
router.get('/', (req, res) => {
  const courses = db.prepare(`
    SELECT c.*, 
      (SELECT COUNT(*) FROM lessons WHERE course_id = c.id) as lesson_count,
      (SELECT COUNT(*) FROM enrollments WHERE course_id = c.id AND user_id = ?) as enrolled
    FROM courses c
    ORDER BY c.created_at DESC
  `).all(req.session.userId || 0);
  
  res.render('courses', { 
    user: req.session, 
    courses,
    isEnrolled: (courseId) => courses.find(c => c.id === courseId)?.enrolled > 0
  });
});

// Get course by ID
router.get('/:id', requireLogin, (req, res) => {
  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(req.params.id);
  
  if (!course) {
    return res.status(404).send('Course not found');
  }
  
  const lessons = db.prepare(`
    SELECT * FROM lessons 
    WHERE course_id = ? 
    ORDER BY order_index ASC
  `).all(req.params.id);
  
  const enrollment = db.prepare(`
    SELECT * FROM enrollments 
    WHERE user_id = ? AND course_id = ?
  `).get(req.session.userId, req.params.id);
  
  const progress = db.prepare(`
    SELECT p.* FROM progress p
    JOIN lessons l ON p.lesson_id = l.id
    WHERE p.user_id = ? AND l.course_id = ?
  `).all(req.session.userId, req.params.id);
  
  res.render('course-detail', { 
    user: req.session, 
    course, 
    lessons, 
    enrollment,
    progress 
  });
});

module.exports = router;
