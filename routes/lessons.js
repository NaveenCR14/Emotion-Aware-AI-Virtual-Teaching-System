const express = require('express');
const db = require('../database');
const { requireLogin, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Get lessons for a course
router.get('/course/:courseId', requireLogin, (req, res) => {
  const lessons = db.prepare(`
    SELECT * FROM lessons 
    WHERE course_id = ? 
    ORDER BY order_index ASC
  `).all(req.params.courseId);
  
  res.json(lessons);
});

// Get single lesson
router.get('/:id', requireLogin, (req, res) => {
  const lesson = db.prepare(`
    SELECT l.*, c.title as course_title
    FROM lessons l
    JOIN courses c ON l.course_id = c.id
    WHERE l.id = ?
  `).get(req.params.id);
  
  if (!lesson) {
    return res.status(404).json({ error: 'Lesson not found' });
  }
  
  // Get course progress
  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(lesson.course_id);
  const enrollment = db.prepare(`
    SELECT * FROM enrollments 
    WHERE user_id = ? AND course_id = ?
  `).get(req.session.userId, lesson.course_id);
  
  const allLessons = db.prepare(`
    SELECT * FROM lessons 
    WHERE course_id = ? 
    ORDER BY order_index ASC
  `).all(lesson.course_id);
  
  const completedLessons = db.prepare(`
    SELECT COUNT(*) as count FROM progress p
    JOIN lessons l ON p.lesson_id = l.id
    WHERE p.user_id = ? AND l.course_id = ? AND p.completed = 1
  `).get(req.session.userId, lesson.course_id);
  
  res.render('lesson', { 
    user: req.session, 
    lesson,
    course,
    enrollment,
    allLessons,
    completedLessons
  });
});

// Create lesson (admin only)
router.post('/', requireAdmin, (req, res) => {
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
  
  const result = db.prepare(`
    INSERT INTO lessons (course_id, title, description, video_url, order_index)
    VALUES (?, ?, ?, ?, ?)
  `).run(course_id, title, description, embedUrl, order_index || 0);
  
  res.json({ success: true, lessonId: result.lastInsertRowid });
});

// Update lesson (admin only)
router.put('/:id', requireAdmin, (req, res) => {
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
    UPDATE lessons 
    SET title = ?, description = ?, video_url = ?, order_index = ?
    WHERE id = ?
  `).run(title, description, embedUrl, order_index, req.params.id);
  
  res.json({ success: true });
});

// Delete lesson (admin only)
router.delete('/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM lessons WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
