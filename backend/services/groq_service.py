from groq import Groq
from typing import List, Dict, Optional
import json

class GroqService:
    """Service for interacting with Groq API for fast LLM inference"""
    
    def __init__(self, api_key: str, model: str = "mixtral-8x7b-32768"):
        self.client = Groq(api_key=api_key)
        self.model = model
    
    def generate_response(self, prompt: str, system_prompt: str = None, 
                         temperature: float = 0.7, max_tokens: int = 4096) -> str:
        """Generate a response using Groq API"""
        messages = []
        
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        
        messages.append({"role": "user", "content": prompt})
        
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens
            )
            return response.choices[0].message.content
        except Exception as e:
            print(f"Groq API error: {str(e)}")
            raise Exception(f"Failed to generate response: {str(e)}")
    
    def generate_stream(self, prompt: str, system_prompt: str = None,
                       temperature: float = 0.7, max_tokens: int = 4096):
        """Generate a streaming response using Groq API"""
        messages = []
        
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        
        messages.append({"role": "user", "content": prompt})
        
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
                stream=True
            )
            
            for chunk in response:
                if chunk.choices[0].delta.content:
                    yield chunk.choices[0].delta.content
                    
        except Exception as e:
            print(f"Groq API error: {str(e)}")
            raise Exception(f"Failed to generate stream: {str(e)}")
    
    def summarize_video(self, transcript: str, summary_type: str = "detailed") -> Dict:
        """Generate a video summary using Groq API"""
        
        system_prompt = """You are an expert video content analyzer. Your task is to create comprehensive 
        summaries of YouTube video transcripts. Be precise, well-structured, and capture the key points."""
        
        prompts = {
            "brief": f"""Provide a brief 2-3 sentence summary of this video transcript:
            
{transcript}

Respond in JSON format:
{{
    "summary": "Your brief summary here",
    "key_points": ["point1", "point2", "point3"]
}}""",
            
            "detailed": f"""Provide a detailed summary of this video transcript. Include:
1. Main topic and purpose
2. Key arguments or points made
3. Important examples or evidence
4. Conclusions or takeaways

Transcript:
{transcript}

Respond in JSON format:
{{
    "summary": "Your detailed summary here (multiple paragraphs)",
    "key_points": ["point1", "point2", "point3", "point4", "point5"],
    "topics": ["topic1", "topic2"],
    "sentiment": "positive/neutral/negative"
}}""",
            
            "bullet_points": f"""Extract the key points from this video transcript as bullet points:

{transcript}

Respond in JSON format:
{{
    "summary": "One sentence overview",
    "key_points": ["bullet point 1", "bullet point 2", "bullet point 3", ...],
    "main_topic": "Main topic"
}}"""
        }
        
        prompt = prompts.get(summary_type, prompts["detailed"])
        
        try:
            response = self.generate_response(prompt, system_prompt, temperature=0.3)
            
            # Parse JSON response
            # Try to extract JSON from the response
            try:
                # Find JSON in the response
                json_match = response
                if '```json' in response:
                    json_match = response.split('```json')[1].split('```')[0]
                elif '```' in response:
                    json_match = response.split('```')[1].split('```')[0]
                
                result = json.loads(json_match.strip())
                return result
            except json.JSONDecodeError:
                # If JSON parsing fails, return a structured response
                return {
                    "summary": response,
                    "key_points": [],
                    "topics": [],
                    "sentiment": "neutral"
                }
                
        except Exception as e:
            print(f"Error summarizing video: {str(e)}")
            return {
                "summary": f"Error generating summary: {str(e)}",
                "key_points": [],
                "error": str(e)
            }
    
    def chat_about_video(self, question: str, transcript: str, 
                         chat_history: List[Dict] = None, summary: str = None) -> str:
        """Answer questions about a video based on its transcript"""
        
        context = f"""You are an AI assistant that helps users understand YouTube videos. 
You have access to the video transcript and should answer questions based on its content.
Be helpful, accurate, and cite specific parts of the transcript when relevant.

Video Summary: {summary if summary else 'Not available'}

Video Transcript:
{transcript}"""
        
        messages = [{"role": "system", "content": context}]
        
        # Add chat history
        if chat_history:
            for msg in chat_history[-10:]:  # Keep last 10 messages for context
                messages.append({"role": msg["role"], "content": msg["content"]})
        
        # Add current question
        messages.append({"role": "user", "content": question})
        
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=0.7,
                max_tokens=2048
            )
            return response.choices[0].message.content
        except Exception as e:
            print(f"Chat error: {str(e)}")
            return f"I encountered an error: {str(e)}"
