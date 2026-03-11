import os
import sys

# Add the project root to the path
PROJECT_ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, PROJECT_ROOT)

# Now we can import using relative paths
from flask import Flask, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from config import Config
from models.models import db

# Get the frontend directory (parent of backend)
FRONTEND_DIR = os.path.join(PROJECT_ROOT, '..', 'frontend', 'public')

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    # Initialize extensions
    CORS(app)
    db.init_app(app)
    jwt = JWTManager(app)
    
    # Register blueprints
    from routes.auth import auth_bp
    from routes.courses import courses_bp
    from routes.enrollment import enrollment_bp
    from routes.quiz import quiz_bp
    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(courses_bp, url_prefix='/api/courses')
    app.register_blueprint(enrollment_bp, url_prefix='/api/enrollment')
    app.register_blueprint(quiz_bp, url_prefix='/api/quiz')
    
    # Serve frontend static files
    @app.route('/')
    def index():
        return send_from_directory(FRONTEND_DIR, 'index.html')
    
    @app.route('/<path:path>')
    def serve_static(path):
        if path.startswith('api/'):
            return {"error": "Not found"}, 404
        try:
            return send_from_directory(FRONTEND_DIR, path)
        except:
            return send_from_directory(FRONTEND_DIR, 'index.html')
    
    # Create database tables
    with app.app_context():
        db.create_all()
        
        # Create default admin user if not exists
        from models.models import User
        admin = User.query.filter_by(username='admin').first()
        if not admin:
            admin = User(
                username='admin',
                email='admin@emolearn.com',
                is_admin=True
            )
            admin.set_password('admin123')
            db.session.add(admin)
            db.session.commit()
            print("Default admin user created: admin / admin123")
    
    @app.route('/api/health')
    def health_check():
        return {'status': 'healthy', 'message': 'EmoLearn API is running'}
    
    return app

if __name__ == '__main__':
    app = create_app()
    app.run(host='0.0.0.0', port=5000, debug=True)
