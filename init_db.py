# Script to create sample courses and initialize the database
import sys
import os

# Fix path
PROJECT_ROOT = '/workspace/project/Emotion-Aware-AI-Virtual-Teaching-System'
sys.path.insert(0, os.path.join(PROJECT_ROOT, 'backend'))

from app import create_app
from models.models import db, Course, Lesson

def init_sample_data():
    app = create_app()
    
    with app.app_context():
        # Check if courses already exist
        if Course.query.count() > 0:
            print("Sample data already exists!")
            return
        
        # Create sample courses
        courses_data = [
            {
                'title': 'Python Programming Fundamentals',
                'description': 'Learn Python from scratch! This comprehensive course covers variables, data types, control flow, functions, and object-oriented programming concepts.',
                'instructor': 'Dr. Sarah Johnson',
                'difficulty': 'Beginner',
                'lessons': [
                    {'title': 'Introduction to Python', 'description': 'What is Python and why learn it?', 'video_url': 'https://www.youtube.com/watch?v=kqtD5dpn9C8'},
                    {'title': 'Variables and Data Types', 'description': 'Understanding Python variables and data types', 'video_url': 'https://www.youtube.com/watch?v=cQT33yu9pY8'},
                    {'title': 'Control Flow', 'description': 'If statements, loops, and conditionals', 'video_url': 'https://www.youtube.com/watch?v=Zp5MuPOtsSY'},
                    {'title': 'Functions', 'description': 'Creating and using functions in Python', 'video_url': 'https://www.youtube.com/watch?v=9Os0o3wzS_I'},
                ]
            },
            {
                'title': 'Web Development with JavaScript',
                'description': 'Master modern web development with JavaScript, DOM manipulation, and asynchronous programming.',
                'instructor': 'Prof. Michael Chen',
                'difficulty': 'Intermediate',
                'lessons': [
                    {'title': 'JavaScript Basics', 'description': 'Introduction to JavaScript syntax', 'video_url': 'https://www.youtube.com/watch?v=W6NZfCO5SIk'},
                    {'title': 'DOM Manipulation', 'description': 'Working with the Document Object Model', 'video_url': 'https://www.youtube.com/watch?v=y17Ru1Wk9ZQ'},
                    {'title': 'Events and Event Handling', 'description': 'Handling user interactions', 'video_url': 'https://www.youtube.com/watch?v=XF1_MlZ5l24'},
                    {'title': 'Async JavaScript', 'description': 'Promises, async/await, and callbacks', 'video_url': 'https://www.youtube.com/watch?v=PoRJizFvM7s'},
                ]
            },
            {
                'title': 'Data Science with Python',
                'description': 'Explore data analysis, visualization, and machine learning fundamentals using Python libraries.',
                'instructor': 'Dr. Emily Watson',
                'difficulty': 'Advanced',
                'lessons': [
                    {'title': 'Introduction to Data Science', 'description': 'What is data science?', 'video_url': 'https://www.youtube.com/watch?v=ua-CiDNNj30'},
                    {'title': 'NumPy Fundamentals', 'description': 'Working with numerical data in Python', 'video_url': 'https://www.youtube.com/watch?v=QUT1VHiLmmI'},
                    {'title': 'Pandas for Data Analysis', 'description': 'Data manipulation and analysis', 'video_url': 'https://www.youtube.com/watch?v=vQ4n9aB1bqo'},
                    {'title': 'Data Visualization', 'description': 'Creating charts and graphs with Matplotlib', 'video_url': 'https://www.youtube.com/watch?v=LOYXiX8v3jA'},
                ]
            },
            {
                'title': 'Machine Learning Basics',
                'description': 'Introduction to machine learning algorithms and their applications using scikit-learn.',
                'instructor': 'Dr. Alan Turing',
                'difficulty': 'Advanced',
                'lessons': [
                    {'title': 'What is Machine Learning?', 'description': 'Introduction to ML concepts', 'video_url': 'https://www.youtube.com/watch?v=GwIo3gDZCVQ'},
                    {'title': 'Linear Regression', 'description': 'Understanding linear regression models', 'video_url': 'https://www.youtube.com/watch?v=zN4G4CZkGDM'},
                    {'title': 'Classification Algorithms', 'description': 'Decision trees and random forests', 'video_url': 'https://www.youtube.com/watch?v=7eh4d6sabAo'},
                    {'title': 'Model Evaluation', 'description': 'Evaluating model performance', 'video_url': 'https://www.youtube.com/watch?v=S6-pq87x2Ds'},
                ]
            },
            {
                'title': 'Introduction to Cloud Computing',
                'description': 'Learn about cloud services, deployment models, and infrastructure basics.',
                'instructor': 'Ms. Lisa Cloud',
                'difficulty': 'Beginner',
                'lessons': [
                    {'title': 'Cloud Computing Overview', 'description': 'Understanding cloud computing', 'video_url': 'https://www.youtube.com/watch?v=S-7bX3zD6aU'},
                    {'title': 'AWS Fundamentals', 'description': 'Getting started with Amazon Web Services', 'video_url': 'https://www.youtube.com/watch?v=SclWKd1o7q0'},
                    {'title': 'Cloud Deployment', 'description': 'Deploying applications to the cloud', 'video_url': 'https://www.youtube.com/watch?v=7bO66TmO3rA'},
                    {'title': 'Cloud Security', 'description': 'Best practices for cloud security', 'video_url': 'https://www.youtube.com/watch?v=xR4utJ1WflY'},
                ]
            }
        ]
        
        for course_data in courses_data:
            lessons_data = course_data.pop('lessons')
            course = Course(**course_data)
            db.session.add(course)
            db.session.flush()
            
            for i, lesson_data in enumerate(lessons_data):
                # Convert YouTube URL to embed format
                video_url = lesson_data['video_url']
                if 'youtube.com/watch?v=' in video_url:
                    video_id = video_url.split('v=')[1].split('&')[0]
                    video_url = f'https://www.youtube.com/embed/{video_id}'
                elif 'youtu.be/' in video_url:
                    video_id = video_url.split('/')[-1].split('?')[0]
                    video_url = f'https://www.youtube.com/embed/{video_id}'
                
                lesson = Lesson(
                    course_id=course.id,
                    title=lesson_data['title'],
                    description=lesson_data['description'],
                    video_url=video_url,
                    order=i+1
                )
                db.session.add(lesson)
        
        db.session.commit()
        print("Sample courses and lessons created successfully!")

if __name__ == '__main__':
    init_sample_data()
