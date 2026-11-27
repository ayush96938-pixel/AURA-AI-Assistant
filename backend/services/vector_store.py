import chromadb
from chromadb.config import Settings
from core.config import settings
from services.gemini import get_embeddings
import uuid
from typing import Optional

_client: Optional[chromadb.PersistentClient] = None


def get_chroma_client() -> chromadb.PersistentClient:
    global _client
    if _client is None:
        _client = chromadb.PersistentClient(
            path=settings.CHROMA_PERSIST_DIR,
        )
    return _client


def get_or_create_collection(name: str):
    client = get_chroma_client()
    return client.get_or_create_collection(
        name=name,
        metadata={"hnsw:space": "cosine"},
    )


async def add_memory_embedding(
    user_id: int,
    memory_id: int,
    content: str,
    metadata: dict = None,
) -> str:
    collection = get_or_create_collection(f"user_{user_id}_memories")
    chroma_id = str(uuid.uuid4())
    embedding = await get_embeddings(content)
    collection.add(
        ids=[chroma_id],
        embeddings=[embedding],
        documents=[content],
        metadatas=[{**(metadata or {}), "memory_id": str(memory_id), "user_id": str(user_id)}],
    )
    return chroma_id


async def search_memories(
    user_id: int,
    query: str,
    n_results: int = 5,
) -> list[dict]:
    collection = get_or_create_collection(f"user_{user_id}_memories")
    query_embedding = await get_embeddings(query)
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=min(n_results, collection.count() or 1),
    )
    memories = []
    for i, doc in enumerate(results.get("documents", [[]])[0]):
        memories.append({
            "content": doc,
            "metadata": results["metadatas"][0][i] if results.get("metadatas") else {},
            "distance": results["distances"][0][i] if results.get("distances") else 1.0,
        })
    return memories


async def add_document_chunks(
    user_id: int,
    doc_id: int,
    chunks: list[str],
    collection_name: str,
) -> None:
    collection = get_or_create_collection(collection_name)
    ids = [str(uuid.uuid4()) for _ in chunks]
    embeddings = []
    for chunk in chunks:
        emb = await get_embeddings(chunk)
        embeddings.append(emb)
    collection.add(
        ids=ids,
        embeddings=embeddings,
        documents=chunks,
        metadatas=[{"doc_id": str(doc_id), "user_id": str(user_id)} for _ in chunks],
    )


async def search_documents(
    collection_name: str,
    query: str,
    n_results: int = 5,
) -> list[str]:
    collection = get_or_create_collection(collection_name)
    if collection.count() == 0:
        return []
    query_embedding = await get_embeddings(query)
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=min(n_results, collection.count()),
    )
    return results.get("documents", [[]])[0]
