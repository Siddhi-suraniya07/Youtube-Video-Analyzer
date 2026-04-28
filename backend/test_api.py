"""
YouTube Video Analyzer - API Test Script
Run this script to test all API endpoints
"""

import requests
import json
import sys

BASE_URL = "http://localhost:5000/api"

def test_health():
    """Test health endpoint"""
    print("\n🔍 Testing Health Check...")
    try:
        response = requests.get(f"{BASE_URL}/health")
        data = response.json()
        print(f"✅ Status: {data.get('status')}")
        print(f"   Service: {data.get('service')}")
        print(f"   Version: {data.get('version')}")
        return True
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def test_analyze_video(url):
    """Test video analysis"""
    print(f"\n🎥 Testing Video Analysis...")
    print(f"   URL: {url}")
    try:
        response = requests.post(f"{BASE_URL}/analyze", json={
            "url": url,
            "summary_type": "detailed"
        })
        data = response.json()
        
        if data.get('success'):
            video = data.get('video', {})
            print(f"✅ Video analyzed successfully!")
            print(f"   Title: {video.get('title')}")
            print(f"   Channel: {video.get('channel')}")
            print(f"   Summary: {video.get('summary', '')[:100]}...")
            return video.get('video_id')
        else:
            print(f"❌ Error: {data.get('error')}")
            return None
    except Exception as e:
        print(f"❌ Error: {e}")
        return None

def test_get_videos():
    """Test get all videos"""
    print("\n📋 Testing Get Videos...")
    try:
        response = requests.get(f"{BASE_URL}/videos")
        data = response.json()
        
        if data.get('success'):
            videos = data.get('videos', [])
            print(f"✅ Found {len(videos)} videos")
            for v in videos[:3]:
                print(f"   - {v.get('title', 'Unknown')}")
            return True
        else:
            print(f"❌ Error: {data.get('error')}")
            return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def test_chat(video_id, message):
    """Test chat endpoint"""
    print(f"\n💬 Testing Chat...")
    print(f"   Message: {message}")
    try:
        response = requests.post(f"{BASE_URL}/chat", json={
            "video_id": video_id,
            "message": message
        })
        data = response.json()
        
        if data.get('success'):
            print(f"✅ Response received!")
            print(f"   Answer: {data.get('response', '')[:150]}...")
            print(f"   Tool Used: {data.get('tool_used', 'None')}")
            return True
        else:
            print(f"❌ Error: {data.get('error')}")
            return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def test_study_guide(video_id):
    """Test study guide generation"""
    print(f"\n📚 Testing Study Guide...")
    try:
        response = requests.get(f"{BASE_URL}/videos/{video_id}/study-guide")
        data = response.json()
        
        if data.get('success'):
            guide = data.get('study_guide', {})
            print(f"✅ Study guide generated!")
            print(f"   Overview: {guide.get('overview', '')[:100]}...")
            print(f"   Key Concepts: {len(guide.get('key_concepts', []))}")
            print(f"   Quiz Questions: {len(guide.get('quiz_questions', []))}")
            return True
        else:
            print(f"❌ Error: {data.get('error')}")
            return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def test_search(query):
    """Test search endpoint"""
    print(f"\n🔍 Testing Search...")
    print(f"   Query: {query}")
    try:
        response = requests.post(f"{BASE_URL}/search", json={"query": query})
        data = response.json()
        
        if data.get('success'):
            results = data.get('results', [])
            print(f"✅ Found {len(results)} results")
            for r in results[:2]:
                print(f"   - Similarity: {r.get('similarity', 0):.2f}")
                print(f"     Content: {r.get('content', '')[:80]}...")
            return True
        else:
            print(f"❌ Error: {data.get('error')}")
            return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def test_analytics():
    """Test analytics endpoint"""
    print(f"\n📊 Testing Analytics...")
    try:
        response = requests.get(f"{BASE_URL}/analytics/dashboard")
        data = response.json()
        
        if data.get('success'):
            stats = data.get('stats', {})
            print(f"✅ Analytics retrieved!")
            print(f"   Total Videos: {stats.get('total_videos')}")
            print(f"   Total Chats: {stats.get('total_chats')}")
            print(f"   Total Summaries: {stats.get('total_summaries')}")
            return True
        else:
            print(f"❌ Error: {data.get('error')}")
            return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def main():
    """Run all tests"""
    print("=" * 60)
    print("🧪 YouTube Video Analyzer - API Tests")
    print("=" * 60)
    
    # Test health
    if not test_health():
        print("\n❌ Backend is not running. Start it with: cd backend && python run.py")
        sys.exit(1)
    
    # Test video analysis (use a sample video)
    sample_url = "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
    video_id = test_analyze_video(sample_url)
    
    if video_id:
        # Test chat
        test_chat(video_id, "What is this video about?")
        
        # Test study guide
        test_study_guide(video_id)
    
    # Test get videos
    test_get_videos()
    
    # Test search
    test_search("main topic")
    
    # Test analytics
    test_analytics()
    
    print("\n" + "=" * 60)
    print("✅ All tests completed!")
    print("=" * 60)

if __name__ == "__main__":
    main()
