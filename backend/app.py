from flask import Flask, jsonify
from flask_cors import CORS
from config import Config
from models.database import db
from routes.video_routes import video_bp
from routes.chat_routes import chat_bp
from routes.analytics_routes import analytics_bp
from services.groq_service import GroqService
from services.vector_store import VectorStoreService
import os

def create_app(config_class=Config):
    """Application factory pattern"""
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    # Initialize extensions
    db.init_app(app)
    CORS(app, origins=app.config['CORS_ORIGINS'])
    
    # Initialize services
    groq_service = GroqService(
        api_key=app.config['GROQ_API_KEY'],
        model=app.config['GROQ_MODEL']
    )
    
    vector_store = VectorStoreService(
        persist_dir=app.config['CHROMA_PERSIST_DIR'],
        collection_name=app.config['CHROMA_COLLECTION']
    )
    
    # Store services in app config for access in routes
    app.config['GROQ_SERVICE'] = groq_service
    app.config['VECTOR_STORE'] = vector_store
    
    # Register blueprints
    app.register_blueprint(video_bp, prefix='/api')
    app.register_blueprint(chat_bp, prefix='/api')
    app.register_blueprint(analytics_bp, prefix='/api')
    
    # Create database tables
    with app.app_context():
        db.create_all()
    
    # Health check endpoint
    @app.route('/api/health', methods=['GET'])
    def health_check():
        return jsonify({
            "status": "healthy",
            "service": "YouTube Video Analyzer",
            "version": "1.0.0"
        })
    
    # Error handlers
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({"error": "Resource not found"}), 404
    
    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({"error": "Internal server error"}), 500
    
    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({"error": "Bad request"}), 400
    
    return app

if __name__ == '__main__':
    app = create_app()
    
    # Ensure required directories exist
    os.makedirs('chroma_db', exist_ok=True)
    os.makedirs('instance', exist_ok=True)
    
    print("=" * 50)
    print("YouTube Video Analyzer API")
    print("=" * 50)
    print(f"Server starting on http://localhost:5000")
    print(f"API docs available at http://localhost:5000/api/health")
    print("=" * 50)
    
    app.run(host='0.0.0.0', port=5000, debug=True)
