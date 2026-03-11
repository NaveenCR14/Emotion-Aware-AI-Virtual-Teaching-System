const express = require('express');
const db = require('../database');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();

// Log emotion data
router.post('/log', requireLogin, (req, res) => {
  const { lesson_id, emotion, confidence } = req.body;
  const userId = req.session.userId;
  
  db.prepare(`
    INSERT INTO emotion_logs (user_id, lesson_id, emotion, confidence)
    VALUES (?, ?, ?, ?)
  `).run(userId, lesson_id, emotion, confidence);
  
  res.json({ success: true });
});

// Get emotion stats for a lesson
router.get('/stats/:lessonId', requireLogin, (req, res) => {
  const stats = db.prepare(`
    SELECT emotion, COUNT(*) as count, AVG(confidence) as avg_confidence
    FROM emotion_logs
    WHERE user_id = ? AND lesson_id = ?
    GROUP BY emotion
  `).all(req.session.userId, req.params.lessonId);
  
  res.json(stats);
});

// Get emotion trends (last 7 days)
router.get('/trends', requireLogin, (req, res) => {
  const trends = db.prepare(`
    SELECT DATE(logged_at) as date, emotion, COUNT(*) as count
    FROM emotion_logs
    WHERE user_id = ? AND logged_at >= DATE('now', '-7 days')
    GROUP BY DATE(logged_at), emotion
    ORDER BY date ASC
  `).all(req.session.userId);
  
  res.json(trends);
});

module.exports = router;
