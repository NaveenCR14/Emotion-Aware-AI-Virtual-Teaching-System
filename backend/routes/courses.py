from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models.models import db, Course, Lesson, Enrollment, LessonProgress

courses_bp = Blueprint('courses', __name__)

@courses_bp.route('', methods=['GET'])
def get_courses():
    courses = Course.query.all()
    return jsonify([course.to_dict() for course in courses]), 200

@courses_bp.route('/<int:course_id>', methods=['GET'])
def get_course(course_id):
    course = Course.query.get(course_id)
    if not course:
        return jsonify({'error': 'Course not found'}), 404
    
    course_data = course.to_dict()
    course_data['lessons'] = [lesson.to_dict() for lesson in course.lessons]
    return jsonify(course_data), 200

@courses_bp.route('', methods=['POST'])
@jwt_required()
def create_course():
    user_id = get_jwt_identity()
    from models.models import User
    user = User.query.get(user_id)
    
    if not user or not user.is_admin:
        return jsonify({'error': 'Admin access required'}), 403
    
    data = request.get_json()
    
    if not data or not data.get('title') or not data.get('description') or not data.get('instructor'):
        return jsonify({'error': 'Missing required fields'}), 400
    
    course = Course(
        title=data['title'],
        description=data['description'],
        instructor=data['instructor'],
        thumbnail=data.get('thumbnail', ''),
        difficulty=data.get('difficulty', 'Beginner')
    )
    
    db.session.add(course)
    db.session.commit()
    
    return jsonify(course.to_dict()), 201

@courses_bp.route('/<int:course_id>', methods=['PUT'])
@jwt_required()
def update_course(course_id):
    user_id = get_jwt_identity()
    from models.models import User
    user = User.query.get(user_id)
    
    if not user or not user.is_admin:
        return jsonify({'error': 'Admin access required'}), 403
    
    course = Course.query.get(course_id)
    if not course:
        return jsonify({'error': 'Course not found'}), 404
    
    data = request.get_json()
    
    if data.get('title'):
        course.title = data['title']
    if data.get('description'):
        course.description = data['description']
    if data.get('instructor'):
        course.instructor = data['instructor']
    if data.get('thumbnail'):
        course.thumbnail = data['thumbnail']
    if data.get('difficulty'):
        course.difficulty = data['difficulty']
    
    db.session.commit()
    
    return jsonify(course.to_dict()), 200

@courses_bp.route('/<int:course_id>', methods=['DELETE'])
@jwt_required()
def delete_course(course_id):
    user_id = get_jwt_identity()
    from models.models import User
    user = User.query.get(user_id)
    
    if not user or not user.is_admin:
        return jsonify({'error': 'Admin access required'}), 403
    
    course = Course.query.get(course_id)
    if not course:
        return jsonify({'error': 'Course not found'}), 404
    
    db.session.delete(course)
    db.session.commit()
    
    return jsonify({'message': 'Course deleted'}), 200

# Lesson routes
@courses_bp.route('/<int:course_id>/lessons', methods=['POST'])
@jwt_required()
def add_lesson(course_id):
    user_id = get_jwt_identity()
    from models.models import User
    user = User.query.get(user_id)
    
    if not user or not user.is_admin:
        return jsonify({'error': 'Admin access required'}), 403
    
    course = Course.query.get(course_id)
    if not course:
        return jsonify({'error': 'Course not found'}), 404
    
    data = request.get_json()
    
    if not data or not data.get('title') or not data.get('video_url'):
        return jsonify({'error': 'Missing required fields'}), 400
    
    # Convert YouTube URL to embed format
    video_url = data['video_url']
    if 'youtube.com/watch?v=' in video_url:
        video_id = video_url.split('v=')[1].split('&')[0]
        video_url = f'https://www.youtube.com/embed/{video_id}'
    elif 'youtu.be/' in video_url:
        video_id = video_url.split('/')[-1].split('?')[0]
        video_url = f'https://www.youtube.com/embed/{video_id}'
    
    # Get next order number
    max_order = db.session.query(db.func.max(Lesson.order)).filter_by(course_id=course_id).scalar() or 0
    
    lesson = Lesson(
        course_id=course_id,
        title=data['title'],
        description=data.get('description', ''),
        video_url=video_url,
        order=max_order + 1
    )
    
    db.session.add(lesson)
    db.session.commit()
    
    return jsonify(lesson.to_dict()), 201

@courses_bp.route('/lessons/<int:lesson_id>', methods=['PUT'])
@jwt_required()
def update_lesson(lesson_id):
    user_id = get_jwt_identity()
    from models.models import User
    user = User.query.get(user_id)
    
    if not user or not user.is_admin:
        return jsonify({'error': 'Admin access required'}), 403
    
    lesson = Lesson.query.get(lesson_id)
    if not lesson:
        return jsonify({'error': 'Lesson not found'}), 404
    
    data = request.get_json()
    
    if data.get('title'):
        lesson.title = data['title']
    if data.get('description'):
        lesson.description = data['description']
    if data.get('video_url'):
        video_url = data['video_url']
        if 'youtube.com/watch?v=' in video_url:
            video_id = video_url.split('v=')[1].split('&')[0]
            video_url = f'https://www.youtube.com/embed/{video_id}'
        elif 'youtu.be/' in video_url:
            video_id = video_url.split('/')[-1].split('?')[0]
            video_url = f'https://www.youtube.com/embed/{video_id}'
        lesson.video_url = video_url
    if data.get('order'):
        lesson.order = data['order']
    
    db.session.commit()
    
    return jsonify(lesson.to_dict()), 200

@courses_bp.route('/lessons/<int:lesson_id>', methods=['DELETE'])
@jwt_required()
def delete_lesson(lesson_id):
    user_id = get_jwt_identity()
    from models.models import User
    user = User.query.get(user_id)
    
    if not user or not user.is_admin:
        return jsonify({'error': 'Admin access required'}), 403
    
    lesson = Lesson.query.get(lesson_id)
    if not lesson:
        return jsonify({'error': 'Lesson not found'}), 404
    
    db.session.delete(lesson)
    db.session.commit()
    
    return jsonify({'message': 'Lesson deleted'}), 200
