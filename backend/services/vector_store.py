import chromadb
from chromadb.config import Settings
from typing import List, Dict, Optional
import hashlib

class VectorStoreService:
    """Service for managing vector embeddings using ChromaDB"""
    
    def __init__(self, persist_dir: str = "./chroma_db", collection_name: str = "youtube_videos"):
        self.client = chromadb.PersistentClient(
            path=persist_dir,
            settings=Settings(anonymized_telemetry=False)
        )
        self.collection = self.client.get_or_create_collection(
            name=collection_name,
            metadata={"hnsw:space": "cosine"}
        )
    
    def _chunk_text(self, text: str, chunk_size: int = 1000, overlap: int = 200) -> List[str]:
        """Split text into overlapping chunks"""
        chunks = []
        start = 0
        text_len = len(text)
        
        while start < text_len:
            end = min(start + chunk_size, text_len)
            
            # Try to break at sentence boundary
            if end < text_len:
                # Look for sentence end
                for sep in ['. ', '.\n', '! ', '? ', '\n']:
                    last_sep = text[start:end].rfind(sep)
                    if last_sep > chunk_size * 0.5:
                        end = start + last_sep + len(sep)
                        break
            
            chunk = text[start:end].strip()
            if chunk:
                chunks.append(chunk)
            
            start = end - overlap if end < text_len else text_len
        
        return chunks
    
    def add_video_transcript(self, video_id: str, title: str, transcript: str, 
                            metadata: Dict = None) -> bool:
        """Add a video transcript to the vector store"""
        try:
            # Chunk the transcript
            chunks = self._chunk_text(transcript)
            
            if not chunks:
                return False
            
            # Prepare documents, metadatas, and ids
            documents = []
            metadatas = []
            ids = []
            
            for i, chunk in enumerate(chunks):
                doc_id = f"{video_id}_chunk_{i}"
                
                ids.append(doc_id)
                documents.append(chunk)
                metadatas.append({
                    "video_id": video_id,
                    "title": title,
                    "chunk_index": i,
                    "total_chunks": len(chunks),
                    **(metadata or {})
                })
            
            # Upsert to collection (will update if exists)
            self.collection.upsert(
                ids=ids,
                documents=documents,
                metadatas=metadatas
            )
            
            return True
            
        except Exception as e:
            print(f"Error adding to vector store: {str(e)}")
            return False
    
    def search_similar(self, query: str, video_id: str = None, 
                      n_results: int = 5) -> List[Dict]:
        """Search for similar content in the vector store"""
        try:
            where_filter = {"video_id": video_id} if video_id else None
            
            results = self.collection.query(
                query_texts=[query],
                n_results=n_results,
                where=where_filter,
                include=["documents", "metadatas", "distances"]
            )
            
            if not results or not results['documents'][0]:
                return []
            
            search_results = []
            for i in range(len(results['documents'][0])):
                search_results.append({
                    "content": results['documents'][0][i],
                    "metadata": results['metadatas'][0][i],
                    "similarity": 1 - results['distances'][0][i]  # Convert distance to similarity
                })
            
            return search_results
            
        except Exception as e:
            print(f"Error searching vector store: {str(e)}")
            return []
    
    def get_video_chunks(self, video_id: str) -> List[Dict]:
        """Get all chunks for a specific video"""
        try:
            results = self.collection.get(
                where={"video_id": video_id},
                include=["documents", "metadatas"]
            )
            
            if not results or not results['documents']:
                return []
            
            chunks = []
            for i in range(len(results['documents'])):
                chunks.append({
                    "id": results['ids'][i],
                    "content": results['documents'][i],
                    "metadata": results['metadatas'][i]
                })
            
            # Sort by chunk index
            chunks.sort(key=lambda x: x['metadata'].get('chunk_index', 0))
            return chunks
            
        except Exception as e:
            print(f"Error getting video chunks: {str(e)}")
            return []
    
    def delete_video(self, video_id: str) -> bool:
        """Delete all chunks for a specific video"""
        try:
            # Get all chunk IDs for this video
            results = self.collection.get(
                where={"video_id": video_id},
                include=[]
            )
            
            if results and results['ids']:
                self.collection.delete(ids=results['ids'])
            
            return True
            
        except Exception as e:
            print(f"Error deleting video from vector store: {str(e)}")
            return False
    
    def get_collection_stats(self) -> Dict:
        """Get statistics about the vector store collection"""
        try:
            count = self.collection.count()
            return {
                "total_documents": count,
                "collection_name": self.collection.name
            }
        except Exception as e:
            return {"error": str(e)}
