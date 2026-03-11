const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'emolearn.db'));

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'student',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    instructor TEXT NOT NULL,
    thumbnail TEXT,
    difficulty TEXT DEFAULT 'Beginner',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS lessons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    video_url TEXT NOT NULL,
    order_index INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS enrollments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    course_id INTEGER NOT NULL,
    enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    UNIQUE(user_id, course_id)
  );

  CREATE TABLE IF NOT EXISTS progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    lesson_id INTEGER NOT NULL,
    completed INTEGER DEFAULT 0,
    completed_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
    UNIQUE(user_id, lesson_id)
  );

  CREATE TABLE IF NOT EXISTS quiz_scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    course_id INTEGER NOT NULL,
    lesson_id INTEGER NOT NULL,
    score INTEGER NOT NULL,
    total INTEGER NOT NULL,
    quiz_type TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS certificates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    course_id INTEGER NOT NULL,
    certificate_id TEXT UNIQUE NOT NULL,
    student_name TEXT NOT NULL,
    course_name TEXT NOT NULL,
    completion_date DATE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS emotion_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    lesson_id INTEGER NOT NULL,
    emotion TEXT NOT NULL,
    confidence REAL NOT NULL,
    logged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
  );
`);

// Seed admin user if not exists
const adminExists = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@emolearn.com');
if (!adminExists) {
  const bcrypt = require('bcryptjs');
  const hashedPassword = bcrypt.hashSync('admin123', 10);
  db.prepare(`
    INSERT INTO users (name, email, password, role)
    VALUES (?, ?, ?, ?)
  `).run('Admin', 'admin@emolearn.com', hashedPassword, 'admin');
  console.log('Admin user created: admin@emolearn.com / admin123');
}

// Seed sample courses if none exist
const courseCount = db.prepare('SELECT COUNT(*) as count FROM courses').get();
if (courseCount.count === 0) {
  const courses = [
    {
      title: 'Introduction to Python Programming',
      description: 'Learn Python from scratch. This comprehensive course covers fundamentals, data structures, and practical projects.',
      instructor: 'Dr. Sarah Johnson',
      difficulty: 'Beginner'
    },
    {
      title: 'Advanced JavaScript Techniques',
      description: 'Master modern JavaScript with ES6+, async programming, and popular frameworks.',
      instructor: 'Michael Chen',
      difficulty: 'Intermediate'
    },
    {
      title: 'Data Science with Python',
      description: 'Explore data analysis, visualization, and machine learning using Python libraries.',
      instructor: 'Dr. Emily Watson',
      difficulty: 'Advanced'
    },
    {
      title: 'Web Development Fundamentals',
      description: 'Build responsive websites with HTML, CSS, and JavaScript from the ground up.',
      instructor: 'James Miller',
      difficulty: 'Beginner'
    },
    {
      title: 'Machine Learning Basics',
      description: 'Introduction to machine learning algorithms and their practical applications.',
      instructor: 'Dr. Robert Kim',
      difficulty: 'Intermediate'
    },
    {
      title: 'Cloud Computing Essentials',
      description: 'Learn cloud concepts, services, and deployment strategies with AWS.',
      instructor: 'Lisa Anderson',
      difficulty: 'Intermediate'
    }
  ];

  const insertCourse = db.prepare(`
    INSERT INTO courses (title, description, instructor, difficulty)
    VALUES (?, ?, ?, ?)
  `);

  courses.forEach(course => {
    insertCourse.run(course.title, course.description, course.instructor, course.difficulty);
  });

  // Add sample lessons for the first course
  const lessons = [
    { title: 'Welcome to Python', description: 'Introduction to the course and what you will learn.', video_id: 'kqtD5dpn9C8', order: 1 },
    { title: 'Setting Up Your Environment', description: 'Installing Python and IDEs.', video_id: 'rfscVS0vtbw', order: 2 },
    { title: 'Variables and Data Types', description: 'Understanding Python basics.', video_id: 'cQT33yu9pY8', order: 3 },
    { title: 'Control Flow', description: 'If statements and loops.', video_id: 'Zp5MuPOtsSY', order: 4 },
    { title: 'Functions', description: 'Creating and using functions.', video_id: 'O-6f5wQSu8I', order: 5 },
    { title: 'Working with Lists', description: 'List operations and methods.', video_id: 'NESy6T8cXKg', order: 6 }
  ];

  const insertLesson = db.prepare(`
    INSERT INTO lessons (course_id, title, description, video_url, order_index)
    VALUES (?, ?, ?, ?, ?)
  `);

  lessons.forEach(lesson => {
    insertLesson.run(1, lesson.title, lesson.description, `https://www.youtube.com/embed/${lesson.video_id}`, lesson.order);
  });

  console.log('Sample courses and lessons created');
}

module.exports = db;
