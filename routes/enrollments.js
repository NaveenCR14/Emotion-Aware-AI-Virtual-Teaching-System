const express = require('express');
const db = require('../database');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();

// Enroll in a course
router.post('/', requireLogin, (req, res) => {
  const { course_id } = req.body;
  const userId = req.session.userId;
  
  // Check if already enrolled
  const existing = db.prepare(`
    SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?
  `).get(userId, course_id);
  
  if (existing) {
    return res.json({ success: false, message: 'Already enrolled' });
  }
  
  db.prepare(`
    INSERT INTO enrollments (user_id, course_id)
    VALUES (?, ?)
  `).run(userId, course_id);
  
  res.json({ success: true });
});

// Get user enrollments
router.get('/', requireLogin, (req, res) => {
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
  
  res.json(enrollments);
});

// Check enrollment status
router.get('/check/:courseId', requireLogin, (req, res) => {
  const enrollment = db.prepare(`
    SELECT * FROM enrollments 
    WHERE user_id = ? AND course_id = ?
  `).get(req.session.userId, req.params.courseId);
  
  res.json({ enrolled: !!enrollment });
});

module.exports = router;
