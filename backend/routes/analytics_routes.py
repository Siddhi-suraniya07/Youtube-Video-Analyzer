"""
Analytics Routes - API endpoints for usage analytics
"""

from flask import Blueprint, jsonify, request
from services.analytics_service import AnalyticsService

analytics_bp = Blueprint('analytics', __name__)

@analytics_bp.route('/analytics/dashboard', methods=['GET'])
def get_dashboard():
    """Get dashboard statistics"""
    try:
        stats = AnalyticsService.get_dashboard_stats()
        return jsonify({
            "success": True,
            "stats": stats
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@analytics_bp.route('/analytics/video/<video_id>', methods=['GET'])
def get_video_analytics(video_id):
    """Get analytics for a specific video"""
    try:
        analytics = AnalyticsService.get_video_analytics(video_id)
        return jsonify({
            "success": True,
            "analytics": analytics
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@analytics_bp.route('/analytics/timeline', methods=['GET'])
def get_timeline():
    """Get usage timeline"""
    days = request.args.get('days', 30, type=int)
    try:
        timeline = AnalyticsService.get_usage_timeline(days)
        return jsonify({
            "success": True,
            "timeline": timeline
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500
