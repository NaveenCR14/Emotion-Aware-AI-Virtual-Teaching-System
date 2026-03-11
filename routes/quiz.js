const express = require('express');
const db = require('../database');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();

// Generate quiz questions
router.post('/generate', requireLogin, async (req, res) => {
  const { course_title, lesson_title, lesson_description, type } = req.body;
  
  let prompt = '';
  
  if (type === 'course') {
    prompt = `Generate 5 multiple-choice questions based on the following lesson:
Course: ${course_title}
Lesson: ${lesson_title}
Description: ${lesson_description}

Requirements:
- Each question should test understanding of the lesson content
- Include 4 options per question (A, B, C, D)
- Mark the correct answer
- Return ONLY valid JSON array in this exact format:
[
  {
    "question": "Question text here",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct": 0
  }
]
Where "correct" is the index of the correct option (0-3).`;
  } else {
    prompt = `Generate 5 logical thinking/brain teaser questions that test reasoning and problem-solving skills.

Requirements:
- Include number patterns, quick reasoning puzzles, and logic questions
- Include 4 options per question (A, B, C, D)
- Mark the correct answer
- Return ONLY valid JSON array in this exact format:
[
  {
    "question": "Question text here",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct": 0
  }
]
Where "correct" is the index of the correct option (0-3).`;
  }
  
  try {
    // Use fetch to call Groq API directly
    const groqKey = process.env.GROQ_API_KEY || 'demo';
    
    if (groqKey === 'demo') {
      throw new Error('Demo mode');
    }
    
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${groqKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 2000
      })
    });
    
    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '';
    
    // Extract JSON from response
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const questions = JSON.parse(jsonMatch[0]);
      res.json({ success: true, questions });
    } else {
      throw new Error('No valid JSON found');
    }
  } catch (error) {
    console.error('Quiz generation error:', error);
    // Return fallback questions
    const fallbackQuestions = type === 'course' ? [
      {
        question: `What is a key concept covered in "${lesson_title}"?`,
        options: ['The main topic discussed', 'An unrelated concept', 'Something not in the lesson', 'A future topic'],
        correct: 0
      },
      {
        question: 'Based on the lesson content, which statement is true?',
        options: ['The lesson covered important concepts', 'The lesson was about something else', 'No concepts were covered', 'The lesson was cancelled'],
        correct: 0
      },
      {
        question: 'What can you apply from this lesson?',
        options: ['The knowledge from the lesson', 'Nothing', 'Unrelated information', 'Future lessons only'],
        correct: 0
      },
      {
        question: 'How would you describe the lesson content?',
        options: ['Educational and informative', 'Not useful', 'Confusing only', 'Already known'],
        correct: 0
      },
      {
        question: 'What is the best way to use this knowledge?',
        options: ['Practice and apply it', 'Ignore it', 'Forget it', 'Only read about it'],
        correct: 0
      }
    ] : [
      {
        question: 'What comes next: 2, 4, 6, 8, ?',
        options: ['9', '10', '11', '12'],
        correct: 1
      },
      {
        question: 'If all roses are flowers and some flowers fade quickly, then:',
        options: ['All roses fade quickly', 'Some roses might fade', 'No roses fade', 'Cannot be determined'],
        correct: 1
      },
      {
        question: 'What comes next: 1, 1, 2, 3, 5, 8, ?',
        options: ['11', '13', '15', '21'],
        correct: 1
      },
      {
        question: 'A bat and ball cost $1.10 total. The bat costs $1.00 more than the ball. How much does the ball cost?',
        options: ['$0.10', '$0.05', '$0.15', '$0.01'],
        correct: 1
      },
      {
        question: 'What comes next: J, F, M, A, M, J, ?',
        options: ['J', 'A', 'S', 'O'],
        correct: 0
      }
    ];
    
    res.json({ success: true, questions: fallbackQuestions });
  }
});

// Submit quiz answers
router.post('/submit', requireLogin, (req, res) => {
  const { course_id, lesson_id, score, total, quiz_type } = req.body;
  
  db.prepare(`
    INSERT INTO quiz_scores (user_id, course_id, lesson_id, score, total, quiz_type)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(req.session.userId, course_id, lesson_id, score, total, quiz_type);
  
  res.json({ success: true, score, total, percentage: Math.round((score / total) * 100) });
});

module.exports = router;
