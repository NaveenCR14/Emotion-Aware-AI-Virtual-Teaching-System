from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, Course, Lesson, Enrollment, LessonProgress, QuizResult, Certificate
import uuid
from datetime import datetime

enrollment_bp = Blueprint('enrollment', __name__)

@enrollment_bp.route('/enroll/<int:course_id>', methods=['POST'])
@jwt_required()
def enroll_course(course_id):
    user_id = get_jwt_identity()
    
    course = Course.query.get(course_id)
    if not course:
        return jsonify({'error': 'Course not found'}), 404
    
    # Check if already enrolled
    existing = Enrollment.query.filter_by(user_id=user_id, course_id=course_id).first()
    if existing:
        return jsonify({'error': 'Already enrolled', 'enrollment': existing.to_dict()}), 400
    
    enrollment = Enrollment(user_id=user_id, course_id=course_id)
    db.session.add(enrollment)
    db.session.commit()
    
    return jsonify(enrollment.to_dict()), 201

@enrollment_bp.route('/my-courses', methods=['GET'])
@jwt_required()
def get_my_courses():
    user_id = get_jwt_identity()
    
    enrollments = Enrollment.query.filter_by(user_id=user_id).all()
    return jsonify([enrollment.to_dict() for enrollment in enrollments]), 200

@enrollment_bp.route('/<int:enrollment_id>/progress', methods=['GET'])
@jwt_required()
def get_enrollment_progress(enrollment_id):
    user_id = get_jwt_identity()
    
    enrollment = Enrollment.query.get(enrollment_id)
    if not enrollment or enrollment.user_id != user_id:
        return jsonify({'error': 'Enrollment not found'}), 404
    
    course = Course.query.get(enrollment.course_id)
    lessons = Lesson.query.filter_by(course_id=enrollment.course_id).order_by(Lesson.order).all()
    
    progress_data = []
    for lesson in lessons:
        lesson_progress = LessonProgress.query.filter_by(
            enrollment_id=enrollment_id, lesson_id=lesson.id
        ).first()
        
        progress_data.append({
            'lesson': lesson.to_dict(),
            'completed': lesson_progress.completed if lesson_progress else False
        })
    
    return jsonify({
        'enrollment': enrollment.to_dict(),
        'course': course.to_dict(),
        'lessons': progress_data
    }), 200

@enrollment_bp.route('/<int:enrollment_id>/lessons/<int:lesson_id>/complete', methods=['POST'])
@jwt_required()
def mark_lesson_complete(enrollment_id, lesson_id):
    user_id = get_jwt_identity()
    
    enrollment = Enrollment.query.get(enrollment_id)
    if not enrollment or enrollment.user_id != user_id:
        return jsonify({'error': 'Enrollment not found'}), 404
    
    lesson = Lesson.query.get(lesson_id)
    if not lesson or lesson.course_id != enrollment.course_id:
        return jsonify({'error': 'Lesson not found'}), 404
    
    # Check or create progress
    progress = LessonProgress.query.filter_by(
        enrollment_id=enrollment_id, lesson_id=lesson_id
    ).first()
    
    if not progress:
        progress = LessonProgress(
            enrollment_id=enrollment_id,
            lesson_id=lesson_id,
            completed=True,
            completed_at=datetime.utcnow()
        )
        db.session.add(progress)
    else:
        progress.completed = True
        progress.completed_at = datetime.utcnow()
    
    db.session.commit()
    
    # Check if all lessons are completed
    course = Course.query.get(enrollment.course_id)
    total_lessons = len(course.lessons)
    completed_lessons = LessonProgress.query.filter_by(
        enrollment_id=enrollment_id, completed=True
    ).count()
    
    if completed_lessons >= total_lessons and not enrollment.completed:
        enrollment.completed = True
        db.session.commit()
        
        # Generate certificate
        certificate_id = str(uuid.uuid4())[:8].upper()
        certificate = Certificate(
            user_id=user_id,
            course_id=enrollment.course_id,
            certificate_id=certificate_id
        )
        db.session.add(certificate)
        db.session.commit()
    
    return jsonify({
        'message': 'Lesson completed',
        'all_completed': enrollment.completed
    }), 200

@enrollment_bp.route('/quiz-results', methods=['POST'])
@jwt_required()
def save_quiz_result():
    user_id = get_jwt_identity()
    data = request.get_json()
    
    if not data or not data.get('course_id') or not data.get('lesson_id'):
        return jsonify({'error': 'Missing required fields'}), 400
    
    result = QuizResult(
        user_id=user_id,
        course_id=data['course_id'],
        lesson_id=data['lesson_id'],
        score=data.get('score', 0),
        total=data.get('total', 5),
        quiz_type=data.get('quiz_type', 'course')
    )
    
    db.session.add(result)
    db.session.commit()
    
    return jsonify({'message': 'Quiz result saved', 'result': {
        'score': result.score,
        'total': result.total
    }}), 201

@enrollment_bp.route('/quiz-results/<int:course_id>', methods=['GET'])
@jwt_required()
def get_quiz_results(course_id):
    user_id = get_jwt_identity()
    
    results = QuizResult.query.filter_by(user_id=user_id, course_id=course_id).all()
    return jsonify([{
        'id': r.id,
        'lesson_id': r.lesson_id,
        'score': r.score,
        'total': r.total,
        'quiz_type': r.quiz_type,
        'created_at': r.created_at.isoformat()
    } for r in results]), 200

@enrollment_bp.route('/certificates', methods=['GET'])
@jwt_required()
def get_certificates():
    user_id = get_jwt_identity()
    
    certificates = Certificate.query.filter_by(user_id=user_id).all()
    return jsonify([cert.to_dict() for cert in certificates]), 200

@enrollment_bp.route('/certificates/<certificate_id>', methods=['GET'])
@jwt_required()
def get_certificate(certificate_id):
    user_id = get_jwt_identity()
    
    certificate = Certificate.query.filter_by(certificate_id=certificate_id, user_id=user_id).first()
    if not certificate:
        return jsonify({'error': 'Certificate not found'}), 404
    
    course = Course.query.get(certificate.course_id)
    from models.models import User
    user = User.query.get(user_id)
    
    return jsonify({
        'certificate_id': certificate.certificate_id,
        'student_name': user.username,
        'course_name': course.title,
        'instructor': course.instructor,
        'issued_at': certificate.issued_at.isoformat()
    }), 200
