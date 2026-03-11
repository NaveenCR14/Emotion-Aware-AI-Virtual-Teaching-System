const express = require('express');
const db = require('../database');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();

// Mark lesson as complete
router.post('/', requireLogin, (req, res) => {
  const { lesson_id } = req.body;
  const userId = req.session.userId;
  
  // Get lesson info
  const lesson = db.prepare('SELECT * FROM lessons WHERE id = ?').get(lesson_id);
  if (!lesson) {
    return res.json({ success: false, error: 'Lesson not found' });
  }
  
  // Check if already marked
  const existing = db.prepare(`
    SELECT id FROM progress WHERE user_id = ? AND lesson_id = ?
  `).get(userId, lesson_id);
  
  if (existing) {
    db.prepare(`
      UPDATE progress SET completed = 1, completed_at = CURRENT_TIMESTAMP
      WHERE user_id = ? AND lesson_id = ?
    `).run(userId, lesson_id);
  } else {
    db.prepare(`
      INSERT INTO progress (user_id, lesson_id, completed, completed_at)
      VALUES (?, ?, 1, CURRENT_TIMESTAMP)
    `).run(userId, lesson_id);
  }
  
  // Check if all lessons completed
  const totalLessons = db.prepare(`
    SELECT COUNT(*) as count FROM lessons WHERE course_id = ?
  `).get(lesson.course_id);
  
  const completedLessons = db.prepare(`
    SELECT COUNT(*) as count FROM progress p
    JOIN lessons l ON p.lesson_id = l.id
    WHERE p.user_id = ? AND l.course_id = ? AND p.completed = 1
  `).get(userId, lesson.course_id);
  
  const allCompleted = completedLessons.count >= totalLessons.count;
  
  if (allCompleted) {
    // Mark course as completed
    db.prepare(`
      UPDATE enrollments SET completed_at = CURRENT_TIMESTAMP
      WHERE user_id = ? AND course_id = ?
    `).run(userId, lesson.course_id);
  }
  
  res.json({ success: true, allCompleted });
});

// Get progress for a course
router.get('/:courseId', requireLogin, (req, res) => {
  const progress = db.prepare(`
    SELECT l.id, l.title, l.order_index, p.completed, p.completed_at
    FROM lessons l
    LEFT JOIN progress p ON l.id = p.lesson_id AND p.user_id = ?
    WHERE l.course_id = ?
    ORDER BY l.order_index ASC
  `).all(req.session.userId, req.params.courseId);
  
  res.json(progress);
});

// Get dashboard stats
router.get('/stats/dashboard', requireLogin, (req, res) => {
  const userId = req.session.userId;
  
  // Enrolled courses count
  const enrolledCount = db.prepare(`
    SELECT COUNT(*) as count FROM enrollments WHERE user_id = ?
  `).get(userId);
  
  // Completed lessons count
  const lessonsCompleted = db.prepare(`
    SELECT COUNT(*) as count FROM progress WHERE user_id = ? AND completed = 1
  `).get(userId);
  
  // Quiz accuracy
  const quizStats = db.prepare(`
    SELECT AVG(CAST(score AS FLOAT) / total * 100) as accuracy
    FROM quiz_scores
    WHERE user_id = ?
  `).get(userId);
  
  // Engagement score (based on emotion logs)
  const emotionStats = db.prepare(`
    SELECT emotion, COUNT(*) as count
    FROM emotion_logs
    WHERE user_id = ?
    GROUP BY emotion
  `).all(userId);
  
  let engagementScore = 0;
  if (emotionStats.length > 0) {
    const totalEmotions = emotionStats.reduce((sum, e) => sum + e.count, 0);
    const positiveEmotions = emotionStats
      .filter(e => ['happy', 'surprised'].includes(e.emotion))
      .reduce((sum, e) => sum + e.count, 0);
    engagementScore = Math.round((positiveEmotions / totalEmotions) * 100);
  }
  
  res.json({
    enrolledCourses: enrolledCount.count,
    lessonsCompleted: lessonsCompleted.count,
    quizAccuracy: quizStats.accuracy ? Math.round(quizStats.accuracy) : 0,
    engagementScore,
    emotionStats
  });
});

module.exports = router;
