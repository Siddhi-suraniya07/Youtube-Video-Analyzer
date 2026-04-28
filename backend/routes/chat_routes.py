from flask import Blueprint, request, jsonify, current_app, Response
from models.database import db, Video, ChatHistory
from services.agent import VideoAnalyzerAgent
import json
import uuid

chat_bp = Blueprint('chat', __name__)

def get_services():
    """Get service instances from app config"""
    groq_service = current_app.config.get('GROQ_SERVICE')
    vector_store = current_app.config.get('VECTOR_STORE')
    return groq_service, vector_store

@chat_bp.route('/chat', methods=['POST'])
def chat():
    """Send a message and get a response about a video"""
    data = request.get_json()
    
    if not data or 'video_id' not in data or 'message' not in data:
        return jsonify({"error": "video_id and message are required"}), 400
    
    video_id = data['video_id']
    message = data['message']
    session_id = data.get('session_id', str(uuid.uuid4()))
    
    groq_service, vector_store = get_services()
    
    try:
        # Get video from database
        video = Video.query.filter_by(video_id=video_id).first()
        
        if not video:
            return jsonify({"error": "Video not found. Please analyze the video first."}), 404
        
        # Get chat history for this session
        chat_history = ChatHistory.query.filter_by(
            video_id=video_id,
            session_id=session_id
        ).order_by(ChatHistory.created_at.asc()).all()
        
        history_list = [{"role": h.role, "content": h.content} for h in chat_history]
        
        # Save user message
        user_msg = ChatHistory(
            video_id=video_id,
            session_id=session_id,
            role="user",
            content=message
        )
        db.session.add(user_msg)
        
        # Create agent and process query
        agent = VideoAnalyzerAgent(groq_service, vector_store)
        
        result = agent.process_query(
            video_id=video_id,
            query=message,
            transcript=video.transcript,
            summary=video.summary,
            chat_history=history_list
        )
        
        response_text = result.get('response', 'Sorry, I could not process your request.')
        
        # Save assistant response
        assistant_msg = ChatHistory(
            video_id=video_id,
            session_id=session_id,
            role="assistant",
            content=response_text
        )
        db.session.add(assistant_msg)
        
        db.session.commit()
        
        return jsonify({
            "success": True,
            "response": response_text,
            "session_id": session_id,
            "tool_used": result.get('tool_used'),
            "sources": result.get('sources', [])
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@chat_bp.route('/chat/stream', methods=['POST'])
def chat_stream():
    """Stream a response about a video"""
    data = request.get_json()
    
    if not data or 'video_id' not in data or 'message' not in data:
        return jsonify({"error": "video_id and message are required"}), 400
    
    video_id = data['video_id']
    message = data['message']
    session_id = data.get('session_id', str(uuid.uuid4()))
    
    groq_service, vector_store = get_services()
    
    try:
        video = Video.query.filter_by(video_id=video_id).first()
        
        if not video:
            return jsonify({"error": "Video not found"}), 404
        
        # Get relevant context from vector store
        relevant = vector_store.search_similar(message, video_id=video_id, n_results=3)
        context = "\n".join([r["content"] for r in relevant]) if relevant else ""
        
        system_prompt = f"""You are an AI assistant specialized in analyzing YouTube videos.
Answer questions based on the video content below.

Video Title: {video.title}
Video Summary: {video.summary}

Relevant Transcript Sections:
{context}

Full Transcript (excerpt):
{video.transcript[:4000]}"""
        
        def generate():
            # Save user message
            with current_app.app_context():
                user_msg = ChatHistory(
                    video_id=video_id,
                    session_id=session_id,
                    role="user",
                    content=message
                )
                db.session.add(user_msg)
                db.session.commit()
            
            full_response = []
            
            for chunk in groq_service.generate_stream(
                message, 
                system_prompt=system_prompt,
                temperature=0.7,
                max_tokens=2048
            ):
                full_response.append(chunk)
                yield f"data: {json.dumps({'chunk': chunk})}\n\n"
            
            # Save complete response
            complete_response = "".join(full_response)
            with current_app.app_context():
                assistant_msg = ChatHistory(
                    video_id=video_id,
                    session_id=session_id,
                    role="assistant",
                    content=complete_response
                )
                db.session.add(assistant_msg)
                db.session.commit()
            
            yield f"data: {json.dumps({'done': True, 'session_id': session_id})}\n\n"
        
        return Response(generate(), mimetype='text/event-stream')
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@chat_bp.route('/chat/history/<video_id>', methods=['GET'])
def get_chat_history(video_id):
    """Get chat history for a video"""
    session_id = request.args.get('session_id')
    
    try:
        query = ChatHistory.query.filter_by(video_id=video_id)
        
        if session_id:
            query = query.filter_by(session_id=session_id)
        
        history = query.order_by(ChatHistory.created_at.asc()).all()
        
        # Group by session
        sessions = {}
        for msg in history:
            if msg.session_id not in sessions:
                sessions[msg.session_id] = []
            sessions[msg.session_id].append(msg.to_dict())
        
        return jsonify({
            "success": True,
            "sessions": sessions,
            "history": [h.to_dict() for h in history]
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@chat_bp.route('/chat/sessions/<video_id>', methods=['GET'])
def get_sessions(video_id):
    """Get all chat sessions for a video"""
    try:
        sessions = db.session.query(
            ChatHistory.session_id,
            db.func.min(ChatHistory.created_at).label('started_at'),
            db.func.count(ChatHistory.id).label('message_count')
        ).filter_by(
            video_id=video_id
        ).group_by(
            ChatHistory.session_id
        ).order_by(
            db.func.min(ChatHistory.created_at).desc()
        ).all()
        
        return jsonify({
            "success": True,
            "sessions": [
                {
                    "session_id": s.session_id,
                    "started_at": s.started_at.isoformat() if s.started_at else None,
                    "message_count": s.message_count
                }
                for s in sessions
            ]
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@chat_bp.route('/chat/compare', methods=['POST'])
def compare_query():
    """Compare a research query with video content"""
    data = request.get_json()
    
    if not data or 'video_id' not in data or 'query' not in data:
        return jsonify({"error": "video_id and query are required"}), 400
    
    video_id = data['video_id']
    query = data['query']
    
    groq_service, vector_store = get_services()
    
    try:
        video = Video.query.filter_by(video_id=video_id).first()
        
        if not video:
            return jsonify({"error": "Video not found"}), 404
        
        agent = VideoAnalyzerAgent(groq_service, vector_store)
        comparison = agent.compare_with_query(video_id, query, video.transcript)
        
        return jsonify({
            "success": True,
            "comparison": comparison
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500
