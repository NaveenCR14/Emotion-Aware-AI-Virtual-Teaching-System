const express = require('express');
const { v4: uuidv4 } = require('uuid');
const PDFDocument = require('pdfkit');
const db = require('../database');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();

// Get user certificates
router.get('/', requireLogin, (req, res) => {
  const certificates = db.prepare(`
    SELECT cert.*, c.title as course_name, c.instructor
    FROM certificates cert
    JOIN courses c ON cert.course_id = c.id
    WHERE cert.user_id = ?
    ORDER BY cert.created_at DESC
  `).all(req.session.userId);
  
  res.render('dashboard', { 
    user: req.session, 
    section: 'certificates',
    certificates 
  });
});

// Generate certificate
router.post('/generate', requireLogin, (req, res) => {
  const { course_id } = req.body;
  const userId = req.session.userId;
  
  // Check if certificate already exists
  const existing = db.prepare(`
    SELECT * FROM certificates WHERE user_id = ? AND course_id = ?
  `).get(userId, course_id);
  
  if (existing) {
    return res.json({ success: true, certificate: existing });
  }
  
  // Get user and course info
  const user = db.prepare('SELECT name FROM users WHERE id = ?').get(userId);
  const course = db.prepare('SELECT title FROM courses WHERE id = ?').get(course_id);
  
  const certificateId = uuidv4();
  const completionDate = new Date().toISOString().split('T')[0];
  
  db.prepare(`
    INSERT INTO certificates (user_id, course_id, certificate_id, student_name, course_name, completion_date)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(userId, course_id, certificateId, user.name, course.title, completionDate);
  
  const certificate = db.prepare('SELECT * FROM certificates WHERE certificate_id = ?').get(certificateId);
  
  res.json({ success: true, certificate });
});

// Get certificate by ID
router.get('/:id', requireLogin, (req, res) => {
  const certificate = db.prepare(`
    SELECT cert.*, c.title as course_name, c.instructor
    FROM certificates cert
    JOIN courses c ON cert.course_id = c.id
    WHERE cert.certificate_id = ? AND cert.user_id = ?
  `).get(req.params.id, req.session.userId);
  
  if (!certificate) {
    return res.status(404).send('Certificate not found');
  }
  
  // Generate PDF
  const doc = new PDFDocument({
    layout: 'landscape',
    size: 'A4'
  });
  
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=certificate-${certificate.certificate_id}.pdf`);
  
  doc.pipe(res);
  
  // Background
  doc.rect(0, 0, doc.page.width, doc.page.height).fill('#1a1a2e');
  
  // Border
  doc.rect(20, 20, doc.page.width - 40, doc.page.height - 40)
    .lineWidth(3)
    .stroke('#e94560');
  
  // Inner border
  doc.rect(30, 30, doc.page.width - 60, doc.page.height - 60)
    .lineWidth(1)
    .stroke('#00d9a5');
  
  // Title
  doc.fillColor('#ffffff')
    .fontSize(48)
    .font('Helvetica-Bold')
    .text('Certificate of Completion', 0, 100, { align: 'center' });
  
  // Subtitle
  doc.fillColor('#a0a0b0')
    .fontSize(18)
    .font('Helvetica')
    .text('This is to certify that', 0, 180, { align: 'center' });
  
  // Student name
  doc.fillColor('#e94560')
    .fontSize(36)
    .font('Helvetica-Bold')
    .text(certificate.student_name, 0, 220, { align: 'center' });
  
  // Completion text
  doc.fillColor('#a0a0b0')
    .fontSize(18)
    .font('Helvetica')
    .text('has successfully completed the course', 0, 280, { align: 'center' });
  
  // Course name
  doc.fillColor('#00d9a5')
    .fontSize(28)
    .font('Helvetica-Bold')
    .text(certificate.course_name, 0, 320, { align: 'center' });
  
  // Date
  doc.fillColor('#a0a0b0')
    .fontSize(14)
    .font('Helvetica')
    .text(`Completed on: ${certificate.completion_date}`, 0, 400, { align: 'center' });
  
  // Certificate ID
  doc.fontSize(10)
    .text(`Certificate ID: ${certificate.certificate_id}`, 0, 440, { align: 'center' });
  
  // Platform name
  doc.fillColor('#e94560')
    .fontSize(24)
    .font('Helvetica-Bold')
    .text('EmoLearn', 0, 480, { align: 'center' });
  
  doc.fillColor('#a0a0b0')
    .fontSize(12)
    .text('Emotion Aware AI Virtual Teaching System', { align: 'center' });
  
  doc.end();
});

module.exports = router;
