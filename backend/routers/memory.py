from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from core.security import get_current_user
from database import get_db
from models.user import User
from models.memory import Memory
from services.vector_store import add_memory_embedding, search_memories
from pydantic import BaseModel
from datetime import datetime
from typing import Optional
import json

router = APIRouter()


class MemoryCreate(BaseModel):
    content: str
    category: str = "general"
    importance: float = 0.5
    tags: Optional[list[str]] = None


class MemoryUpdate(BaseModel):
    content: Optional[str] = None
    category: Optional[str] = None
    importance: Optional[float] = None
    tags: Optional[list[str]] = None


@router.get("/")
async def list_memories(
    category: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(Memory).where(
        Memory.user_id == current_user.id,
        Memory.is_active == True,
    )
    if category:
        query = query.where(Memory.category == category)
    query = query.order_by(Memory.importance.desc(), Memory.created_at.desc())

    result = await db.execute(query)
    memories = result.scalars().all()
    return [
        {
            "id": m.id,
            "content": m.content,
            "category": m.category,
            "importance": m.importance,
            "tags": json.loads(m.tags) if m.tags else [],
            "source": m.source,
            "access_count": m.access_count,
            "created_at": m.created_at.isoformat(),
        }
        for m in memories
    ]


@router.post("/")
async def create_memory(
    data: MemoryCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    memory = Memory(
        user_id=current_user.id,
        content=data.content,
        category=data.category,
        importance=data.importance,
        tags=json.dumps(data.tags or []),
        source="manual",
    )
    db.add(memory)
    await db.flush()

    # Add to vector store
    try:
        chroma_id = await add_memory_embedding(
            user_id=current_user.id,
            memory_id=memory.id,
            content=data.content,
            metadata={"category": data.category},
        )
        memory.chroma_id = chroma_id
    except Exception as e:
        pass  # Vector store optional

    await db.commit()
    await db.refresh(memory)
    return {"id": memory.id, "content": memory.content}


@router.post("/search")
async def semantic_search(
    query: str,
    current_user: User = Depends(get_current_user),
):
    results = await search_memories(current_user.id, query, n_results=5)
    return {"results": results}


@router.put("/{memory_id}")
async def update_memory(
    memory_id: int,
    data: MemoryUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Memory).where(Memory.id == memory_id, Memory.user_id == current_user.id)
    )
    memory = result.scalar_one_or_none()
    if not memory:
        raise HTTPException(status_code=404, detail="Memory not found")

    if data.content:
        memory.content = data.content
    if data.category:
        memory.category = data.category
    if data.importance is not None:
        memory.importance = data.importance
    if data.tags is not None:
        memory.tags = json.dumps(data.tags)

    await db.commit()
    return {"message": "Updated"}


@router.delete("/{memory_id}")
async def delete_memory(
    memory_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Memory).where(Memory.id == memory_id, Memory.user_id == current_user.id)
    )
    memory = result.scalar_one_or_none()
    if not memory:
        raise HTTPException(status_code=404, detail="Memory not found")
    memory.is_active = False
    await db.commit()
    return {"message": "Deleted"}
