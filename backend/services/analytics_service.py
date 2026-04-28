"""
Analytics Service - Track usage and generate insights
"""

from datetime import datetime, timedelta
from models.database import db, Video, ChatHistory, Summary
from sqlalchemy import func
import json

class AnalyticsService:
    """Service for tracking usage analytics"""
    
    @staticmethod
    def get_dashboard_stats():
        """Get dashboard statistics"""
        try:
            total_videos = Video.query.count()
            total_chats = ChatHistory.query.count()
            total_summaries = Summary.query.count()
            
            # Recent activity (last 7 days)
            week_ago = datetime.utcnow() - timedelta(days=7)
            recent_videos = Video.query.filter(Video.created_at >= week_ago).count()
            recent_chats = ChatHistory.query.filter(ChatHistory.created_at >= week_ago).count()
            
            # Most analyzed channels
            channels = db.session.query(
                Video.channel,
                func.count(Video.id).label('count')
            ).group_by(Video.channel).order_by(func.count(Video.id).desc()).limit(5).all()
            
            return {
                "total_videos": total_videos,
                "total_chats": total_chats,
                "total_summaries": total_summaries,
                "recent_videos": recent_videos,
                "recent_chats": recent_chats,
                "top_channels": [{"channel": c[0], "count": c[1]} for c in channels if c[0]],
                "generated_at": datetime.utcnow().isoformat()
            }
        except Exception as e:
            return {"error": str(e)}
    
    @staticmethod
    def get_video_analytics(video_id):
        """Get analytics for a specific video"""
        try:
            video = Video.query.filter_by(video_id=video_id).first()
            if not video:
                return {"error": "Video not found"}
            
            chat_count = ChatHistory.query.filter_by(video_id=video_id).count()
            summary_count = Summary.query.filter_by(video_id=video_id).count()
            
            # Unique sessions
            sessions = db.session.query(
                func.count(func.distinct(ChatHistory.session_id))
            ).filter_by(video_id=video_id).scalar()
            
            return {
                "video_id": video_id,
                "title": video.title,
                "chat_messages": chat_count,
                "summaries_generated": summary_count,
                "unique_sessions": sessions or 0,
                "created_at": video.created_at.isoformat() if video.created_at else None,
                "transcript_length": len(video.transcript) if video.transcript else 0
            }
        except Exception as e:
            return {"error": str(e)}
    
    @staticmethod
    def get_usage_timeline(days=30):
        """Get usage timeline for the last N days"""
        try:
            timeline = []
            for i in range(days):
                date = datetime.utcnow() - timedelta(days=days - 1 - i)
                next_date = date + timedelta(days=1)
                
                video_count = Video.query.filter(
                    Video.created_at >= date,
                    Video.created_at < next_date
                ).count()
                
                chat_count = ChatHistory.query.filter(
                    ChatHistory.created_at >= date,
                    ChatHistory.created_at < next_date
                ).count()
                
                timeline.append({
                    "date": date.strftime("%Y-%m-%d"),
                    "videos": video_count,
                    "chats": chat_count
                })
            
            return timeline
        except Exception as e:
            return {"error": str(e)}
