from typing import List, Dict, Optional, Callable
from .groq_service import GroqService
from .vector_store import VectorStoreService
import json

class VideoAnalyzerAgent:
    """
    Agentic AI system for analyzing YouTube videos.
    Uses LangChain-inspired patterns with Groq for fast inference.
    Implements tool-use and reasoning capabilities.
    """
    
    def __init__(self, groq_service: GroqService, vector_store: VectorStoreService):
        self.groq = groq_service
        self.vector_store = vector_store
        self.tools = self._initialize_tools()
    
    def _initialize_tools(self) -> Dict:
        """Initialize available tools for the agent"""
        return {
            "search_transcript": {
                "name": "search_transcript",
                "description": "Search through the video transcript for specific information",
                "function": self._search_transcript_tool
            },
            "get_context": {
                "name": "get_context",
                "description": "Get relevant context from the video based on a query",
                "function": self._get_context_tool
            },
            "analyze_sentiment": {
                "name": "analyze_sentiment",
                "description": "Analyze the sentiment of a text passage",
                "function": self._analyze_sentiment_tool
            },
            "extract_entities": {
                "name": "extract_entities",
                "description": "Extract key entities (people, places, concepts) from text",
                "function": self._extract_entities_tool
            }
        }
    
    def _search_transcript_tool(self, video_id: str, query: str) -> str:
        """Tool: Search transcript for specific content"""
        results = self.vector_store.search_similar(query, video_id=video_id, n_results=3)
        if results:
            return "\n\n".join([r["content"] for r in results])
        return "No relevant content found in the transcript."
    
    def _get_context_tool(self, video_id: str, query: str) -> str:
        """Tool: Get relevant context for answering a question"""
        results = self.vector_store.search_similar(query, video_id=video_id, n_results=5)
        if results:
            context_parts = []
            for r in results:
                context_parts.append(f"[Relevance: {r['similarity']:.2f}] {r['content']}")
            return "\n\n".join(context_parts)
        return "No relevant context found."
    
    def _analyze_sentiment_tool(self, text: str) -> str:
        """Tool: Analyze sentiment of text"""
        prompt = f"""Analyze the sentiment of the following text and respond in JSON format:
        
Text: {text}

Response format:
{{"sentiment": "positive/negative/neutral", "confidence": 0.0-1.0, "explanation": "brief explanation"}}"""
        
        try:
            response = self.groq.generate_response(prompt, temperature=0.3)
            return response
        except Exception as e:
            return json.dumps({"error": str(e)})
    
    def _extract_entities_tool(self, text: str) -> str:
        """Tool: Extract entities from text"""
        prompt = f"""Extract key entities from the following text. Respond in JSON format:

Text: {text}

Response format:
{{"people": [], "places": [], "concepts": [], "organizations": [], "dates": []}}"""
        
        try:
            response = self.groq.generate_response(prompt, temperature=0.3)
            return response
        except Exception as e:
            return json.dumps({"error": str(e)})
    
    def _determine_action(self, query: str, video_id: str, context: str = None) -> Dict:
        """Use LLM to determine the best action/tool to use"""
        tools_desc = "\n".join([f"- {t['name']}: {t['description']}" for t in self.tools.values()])
        
        prompt = f"""Given the user query about a YouTube video, determine the best action to take.

Available tools:
{tools_desc}

User Query: {query}
Video ID: {video_id}

Respond in JSON format with the action to take:
{{"tool": "tool_name", "reason": "why this tool", "query": "refined query for the tool"}}

If no tool is needed and you can answer directly, respond with:
{{"tool": "direct_answer", "reason": "can answer directly"}}"""
        
        try:
            response = self.groq.generate_response(prompt, temperature=0.3)
            
            # Parse JSON response
            if '```json' in response:
                response = response.split('```json')[1].split('```')[0]
            elif '```' in response:
                response = response.split('```')[1].split('```')[0]
            
            return json.loads(response.strip())
        except:
            return {"tool": "direct_answer", "reason": "fallback"}
    
    def process_query(self, video_id: str, query: str, transcript: str,
                     summary: str = None, chat_history: List[Dict] = None) -> Dict:
        """
        Process a user query about a video using agentic reasoning.
        
        This implements a ReAct (Reasoning + Acting) pattern:
        1. Reason about what information is needed
        2. Act by using appropriate tools
        3. Observe the results
        4. Generate a final response
        """
        
        # Step 1: Determine if we need to use tools
        action = self._determine_action(query, video_id)
        
        tool_result = None
        tool_used = None
        
        # Step 2: Execute the determined action
        if action.get("tool") != "direct_answer":
            tool_name = action.get("tool")
            if tool_name in self.tools:
                refined_query = action.get("query", query)
                tool_result = self.tools[tool_name]["function"](video_id, refined_query)
                tool_used = tool_name
        
        # Step 3: Generate response with context
        context_parts = []
        
        if summary:
            context_parts.append(f"Video Summary:\n{summary}")
        
        if tool_result:
            context_parts.append(f"Relevant Transcript Sections:\n{tool_result}")
        
        # Also get some relevant context from vector store
        relevant_context = self.vector_store.search_similar(query, video_id=video_id, n_results=3)
        if relevant_context:
            vector_context = "\n".join([r["content"] for r in relevant_context])
            if vector_context not in (tool_result or ""):
                context_parts.append(f"Additional Context:\n{vector_context}")
        
        full_context = "\n\n".join(context_parts) if context_parts else transcript[:3000]
        
        # Build the final prompt
        system_prompt = f"""You are an intelligent AI assistant specialized in analyzing YouTube videos. 
You have access to the video's transcript and should provide helpful, accurate responses.

When answering:
- Be specific and cite information from the transcript
- If the answer isn't in the video, say so clearly
- Use a conversational and helpful tone
- Structure your response clearly with markdown if needed

Video Content:
{full_context}"""
        
        messages = [{"role": "system", "content": system_prompt}]
        
        if chat_history:
            for msg in chat_history[-8:]:
                messages.append({"role": msg["role"], "content": msg["content"]})
        
        messages.append({"role": "user", "content": query})
        
        try:
            response = self.groq.client.chat.completions.create(
                model=self.groq.model,
                messages=messages,
                temperature=0.7,
                max_tokens=2048
            )
            
            answer = response.choices[0].message.content
            
            return {
                "response": answer,
                "tool_used": tool_used,
                "reasoning": action.get("reason", ""),
                "sources": [r["content"][:200] for r in (relevant_context or [])[:3]]
            }
            
        except Exception as e:
            return {
                "response": f"I encountered an error while processing your question: {str(e)}",
                "tool_used": None,
                "error": str(e)
            }
    
    def generate_study_guide(self, video_id: str, transcript: str, summary: str) -> Dict:
        """Generate a study guide from the video content"""
        
        # Get all relevant chunks
        chunks = self.vector_store.get_video_chunks(video_id)
        full_content = "\n".join([c["content"] for c in chunks]) if chunks else transcript
        
        prompt = f"""Based on this YouTube video content, create a comprehensive study guide.

Video Summary: {summary}

Content:
{full_content[:6000]}

Respond in JSON format:
{{
    "overview": "Brief overview of the video",
    "key_concepts": [
        {{"term": "concept", "definition": "definition"}}
    ],
    "main_points": ["point 1", "point 2", ...],
    "quiz_questions": [
        {{"question": "question", "answer": "answer"}}
    ],
    "further_reading": ["topic 1", "topic 2"]
}}"""
        
        try:
            response = self.groq.generate_response(prompt, temperature=0.5)
            
            if '```json' in response:
                response = response.split('```json')[1].split('```')[0]
            elif '```' in response:
                response = response.split('```')[1].split('```')[0]
            
            return json.loads(response.strip())
        except Exception as e:
            return {"error": str(e), "overview": "Could not generate study guide"}
    
    def compare_with_query(self, video_id: str, user_query: str, transcript: str) -> Dict:
        """Compare user's research query with video content"""
        
        relevant = self.vector_store.search_similar(user_query, video_id=video_id, n_results=5)
        relevant_text = "\n".join([r["content"] for r in relevant]) if relevant else transcript[:3000]
        
        prompt = f"""Compare the user's research query with the video content and provide analysis.

User's Query/Topic: {user_query}

Relevant Video Content:
{relevant_text}

Respond in JSON format:
{{
    "relevance_score": 0.0-1.0,
    "relevance_explanation": "why this video is/isn't relevant",
    "matching_sections": ["section 1", "section 2"],
    "gaps": ["what's missing from the video for the query"],
    "suggestions": ["suggestion 1", "suggestion 2"]
}}"""
        
        try:
            response = self.groq.generate_response(prompt, temperature=0.4)
            
            if '```json' in response:
                response = response.split('```json')[1].split('```')[0]
            
            return json.loads(response.strip())
        except Exception as e:
            return {"error": str(e), "relevance_score": 0}
