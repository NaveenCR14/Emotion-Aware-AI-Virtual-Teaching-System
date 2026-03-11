from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from services.ai_service import generate_course_quiz, generate_logical_questions

quiz_bp = Blueprint('quiz', __name__)

@quiz_bp.route('/course-quiz', methods=['POST'])
@jwt_required()
def get_course_quiz():
    data = request.get_json()
    
    if not data or not data.get('course_id') or not data.get('lesson_id'):
        return jsonify({'error': 'Missing course_id or lesson_id'}), 400
    
    from models.models import Course, Lesson
    course = Course.query.get(data['course_id'])
    lesson = Lesson.query.get(data['lesson_id'])
    
    if not course or not lesson:
        return jsonify({'error': 'Course or lesson not found'}), 404
    
    questions = generate_course_quiz(
        course.title,
        lesson.title,
        lesson.description or '',
        5
    )
    
    return jsonify({
        'questions': questions,
        'course_title': course.title,
        'lesson_title': lesson.title
    }), 200

@quiz_bp.route('/logical-quiz', methods=['GET'])
@jwt_required()
def get_logical_quiz():
    questions = generate_logical_questions(5)
    
    return jsonify({
        'questions': questions,
        'type': 'logical'
    }), 200
