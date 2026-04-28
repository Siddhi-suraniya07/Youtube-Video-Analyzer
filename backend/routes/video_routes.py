from flask import Blueprint, request, jsonify, current_app
from models.database import db, Video, Summary
from services.youtube_service import YouTubeService
from services.groq_service import GroqService
from services.vector_store import VectorStoreService
import json

video_bp = Blueprint('video', __name__)

def get_services():
    """Get service instances from app config"""
    groq_service = current_app.config.get('GROQ_SERVICE')
    vector_store = current_app.config.get('VECTOR_STORE')
    return groq_service, vector_store

@video_bp.route('/analyze', methods=['POST'])
def analyze_video():
    """Analyze a YouTube video URL"""
    data = request.get_json()
    
    if not data or 'url' not in data:
        return jsonify({"error": "URL is required"}), 400
    
    url = data['url']
    summary_type = data.get('summary_type', 'detailed')
    
    groq_service, vector_store = get_services()
    
    try:
        # Check if video already exists in database
        video_id = YouTubeService.extract_video_id(url)
        existing_video = Video.query.filter_by(video_id=video_id).first()
        
        if existing_video:
            return jsonify({
                "success": True,
                "message": "Video already analyzed",
                "video": existing_video.to_dict()
            })
        
        # Process the YouTube video
        metadata, error = YouTubeService.process_video(url)
        
        if error:
            return jsonify({"error": error}), 400
        
        # Generate summary using Groq
        summary_result = groq_service.summarize_video(
            metadata['transcript'], 
            summary_type=summary_type
        )
        
        # Store in database
        video = Video(
            video_id=metadata['video_id'],
            title=metadata['title'],
            channel=metadata['channel'],
            thumbnail_url=metadata['thumbnail_url'],
            transcript=metadata['transcript'],
            summary=summary_result.get('summary', ''),
            key_points=json.dumps(summary_result.get('key_points', []))
        )
        
        db.session.add(video)
        
        # Store summary
        summary_record = Summary(
            video_id=metadata['video_id'],
            summary_type=summary_type,
            content=summary_result.get('summary', '')
        )
        db.session.add(summary_record)
        
        # Add to vector store
        vector_store.add_video_transcript(
            video_id=metadata['video_id'],
            title=metadata['title'],
            transcript=metadata['transcript'],
            metadata={"channel": metadata['channel']}
        )
        
        db.session.commit()
        
        return jsonify({
            "success": True,
            "video": video.to_dict(),
            "summary": summary_result
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@video_bp.route('/videos', methods=['GET'])
def get_videos():
    """Get all analyzed videos"""
    try:
        videos = Video.query.order_by(Video.created_at.desc()).all()
        return jsonify({
            "success": True,
            "videos": [v.to_dict() for v in videos]
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@video_bp.route('/videos/<video_id>', methods=['GET'])
def get_video(video_id):
    """Get a specific video by ID"""
    try:
        video = Video.query.filter_by(video_id=video_id).first()
        
        if not video:
            return jsonify({"error": "Video not found"}), 404
        
        return jsonify({
            "success": True,
            "video": video.to_dict()
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@video_bp.route('/videos/<video_id>/summary', methods=['POST'])
def regenerate_summary(video_id):
    """Regenerate summary with different type"""
    data = request.get_json()
    summary_type = data.get('summary_type', 'detailed')
    
    groq_service, _ = get_services()
    
    try:
        video = Video.query.filter_by(video_id=video_id).first()
        
        if not video:
            return jsonify({"error": "Video not found"}), 404
        
        # Generate new summary
        summary_result = groq_service.summarize_video(video.transcript, summary_type=summary_type)
        
        # Update video summary
        video.summary = summary_result.get('summary', '')
        video.key_points = json.dumps(summary_result.get('key_points', []))
        
        # Store new summary record
        summary_record = Summary(
            video_id=video_id,
            summary_type=summary_type,
            content=summary_result.get('summary', '')
        )
        db.session.add(summary_record)
        
        db.session.commit()
        
        return jsonify({
            "success": True,
            "summary": summary_result
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@video_bp.route('/videos/<video_id>/study-guide', methods=['GET'])
def get_study_guide(video_id):
    """Generate a study guide for a video"""
    from services.agent import VideoAnalyzerAgent
    
    groq_service, vector_store = get_services()
    
    try:
        video = Video.query.filter_by(video_id=video_id).first()
        
        if not video:
            return jsonify({"error": "Video not found"}), 404
        
        agent = VideoAnalyzerAgent(groq_service, vector_store)
        study_guide = agent.generate_study_guide(video_id, video.transcript, video.summary)
        
        return jsonify({
            "success": True,
            "study_guide": study_guide
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@video_bp.route('/videos/<video_id>', methods=['DELETE'])
def delete_video(video_id):
    """Delete a video and its data"""
    _, vector_store = get_services()
    
    try:
        video = Video.query.filter_by(video_id=video_id).first()
        
        if not video:
            return jsonify({"error": "Video not found"}), 404
        
        # Delete from vector store
        vector_store.delete_video(video_id)
        
        # Delete from database (cascade will handle chat history)
        db.session.delete(video)
        db.session.commit()
        
        return jsonify({
            "success": True,
            "message": "Video deleted successfully"
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@video_bp.route('/search', methods=['POST'])
def search_videos():
    """Search across all video transcripts"""
    data = request.get_json()
    query = data.get('query', '')
    
    _, vector_store = get_services()
    
    try:
        results = vector_store.search_similar(query, n_results=10)
        
        return jsonify({
            "success": True,
            "results": results
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500
