import re
from youtube_transcript_api import YouTubeTranscriptApi
from youtube_transcript_api.formatters import TextFormatter
import requests
from typing import Dict, Optional, Tuple

class YouTubeService:
    """Service for extracting YouTube video information and transcripts"""
    
    YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3"
    
    @staticmethod
    def extract_video_id(url: str) -> Optional[str]:
        """Extract video ID from various YouTube URL formats"""
        patterns = [
            r'(?:v=|\/)([0-9A-Za-z_-]{11}).*',
            r'(?:youtu\.be\/)([0-9A-Za-z_-]{11})',
            r'(?:embed\/)([0-9A-Za-z_-]{11})',
            r'^([0-9A-Za-z_-]{11})$'
        ]
        
        for pattern in patterns:
            match = re.search(pattern, url)
            if match:
                return match.group(1)
        return None
    
    @staticmethod
    def get_transcript(video_id: str, languages: list = None) -> Tuple[Optional[str], Optional[list]]:
        """Get transcript for a YouTube video"""
        if languages is None:
            languages = ['en', 'en-US', 'en-GB']
        
        try:
            transcript_list = YouTubeTranscriptApi.list_transcripts(video_id)
            
            # Try to get manual transcript first
            try:
                transcript = transcript_list.find_manually_created_transcript(languages)
            except:
                # Fall back to auto-generated
                transcript = transcript_list.find_generated_transcript(languages)
            
            transcript_data = transcript.fetch()
            
            # Format transcript with timestamps
            formatted_parts = []
            plain_text_parts = []
            
            for entry in transcript_data:
                start_time = entry.get('start', 0)
                text = entry.get('text', '')
                
                # Convert seconds to MM:SS format
                minutes = int(start_time // 60)
                seconds = int(start_time % 60)
                timestamp = f"[{minutes:02d}:{seconds:02d}]"
                
                formatted_parts.append(f"{timestamp} {text}")
                plain_text_parts.append(text)
            
            formatted_transcript = '\n'.join(formatted_parts)
            plain_transcript = ' '.join(plain_text_parts)
            
            return plain_transcript, transcript_data
            
        except Exception as e:
            print(f"Error getting transcript: {str(e)}")
            return None, None
    
    @staticmethod
    def get_video_metadata(video_id: str) -> Dict:
        """Get video metadata using oembed (no API key required)"""
        try:
            oembed_url = f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={video_id}&format=json"
            response = requests.get(oembed_url)
            
            if response.status_code == 200:
                data = response.json()
                return {
                    'title': data.get('title', 'Unknown Title'),
                    'channel': data.get('author_name', 'Unknown Channel'),
                    'thumbnail_url': f"https://img.youtube.com/vi/{video_id}/maxresdefault.jpg",
                    'video_id': video_id
                }
            else:
                return {
                    'title': 'Unknown Title',
                    'channel': 'Unknown Channel',
                    'thumbnail_url': f"https://img.youtube.com/vi/{video_id}/maxresdefault.jpg",
                    'video_id': video_id
                }
                
        except Exception as e:
            print(f"Error getting video metadata: {str(e)}")
            return {
                'title': 'Unknown Title',
                'channel': 'Unknown Channel',
                'thumbnail_url': f"https://img.youtube.com/vi/{video_id}/maxresdefault.jpg",
                'video_id': video_id
            }
    
    @staticmethod
    def process_video(url: str) -> Tuple[Optional[Dict], Optional[str]]:
        """Process a YouTube video URL and extract all information"""
        video_id = YouTubeService.extract_video_id(url)
        
        if not video_id:
            return None, "Invalid YouTube URL"
        
        # Get metadata
        metadata = YouTubeService.get_video_metadata(video_id)
        
        # Get transcript
        transcript, transcript_data = YouTubeService.get_transcript(video_id)
        
        if not transcript:
            return None, "Could not extract transcript. The video might not have subtitles."
        
        metadata['transcript'] = transcript
        metadata['transcript_data'] = transcript_data
        
        return metadata, None
