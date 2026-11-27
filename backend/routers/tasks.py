from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from core.security import get_current_user
from database import get_db
from models.user import User
from models.task import Task
from pydantic import BaseModel
from datetime import datetime, date
from typing import Optional
import json

router = APIRouter()


class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    priority: str = "medium"
    category: Optional[str] = None
    due_date: Optional[datetime] = None
    estimated_minutes: Optional[int] = None
    tags: Optional[list[str]] = None
    is_recurring: bool = False
    recurrence_pattern: Optional[str] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    category: Optional[str] = None
    due_date: Optional[datetime] = None
    estimated_minutes: Optional[int] = None
    actual_minutes: Optional[int] = None
    tags: Optional[list[str]] = None


@router.get("/")
async def list_tasks(
    status: Optional[str] = None,
    priority: Optional[str] = None,
    category: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(Task).where(Task.user_id == current_user.id)
    if status:
        query = query.where(Task.status == status)
    if priority:
        query = query.where(Task.priority == priority)
    if category:
        query = query.where(Task.category == category)
    query = query.order_by(Task.created_at.desc())

    result = await db.execute(query)
    tasks = result.scalars().all()

    return [
        {
            "id": t.id,
            "title": t.title,
            "description": t.description,
            "priority": t.priority,
            "status": t.status,
            "category": t.category,
            "due_date": t.due_date.isoformat() if t.due_date else None,
            "estimated_minutes": t.estimated_minutes,
            "actual_minutes": t.actual_minutes,
            "is_recurring": t.is_recurring,
            "recurrence_pattern": t.recurrence_pattern,
            "ai_suggested": t.ai_suggested,
            "ai_priority_score": t.ai_priority_score,
            "tags": json.loads(t.tags) if t.tags else [],
            "completed_at": t.completed_at.isoformat() if t.completed_at else None,
            "created_at": t.created_at.isoformat(),
            "updated_at": t.updated_at.isoformat(),
        }
        for t in tasks
    ]


@router.post("/")
async def create_task(
    data: TaskCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    task = Task(
        user_id=current_user.id,
        title=data.title,
        description=data.description,
        priority=data.priority,
        category=data.category,
        due_date=data.due_date,
        estimated_minutes=data.estimated_minutes,
        tags=json.dumps(data.tags or []),
        is_recurring=data.is_recurring,
        recurrence_pattern=data.recurrence_pattern,
    )
    db.add(task)
    await db.commit()
    await db.refresh(task)
    return {"id": task.id, "title": task.title, "status": task.status}


@router.put("/{task_id}")
async def update_task(
    task_id: int,
    data: TaskUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Task).where(Task.id == task_id, Task.user_id == current_user.id)
    )
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    for field, value in data.model_dump(exclude_none=True).items():
        if field == "tags" and value is not None:
            setattr(task, field, json.dumps(value))
        else:
            setattr(task, field, value)

    if data.status == "completed" and not task.completed_at:
        task.completed_at = datetime.utcnow()

    await db.commit()
    return {"message": "Updated", "id": task_id}


@router.delete("/{task_id}")
async def delete_task(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Task).where(Task.id == task_id, Task.user_id == current_user.id)
    )
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    await db.delete(task)
    await db.commit()
    return {"message": "Deleted"}


@router.get("/stats")
async def get_task_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    total_result = await db.execute(
        select(func.count(Task.id)).where(Task.user_id == current_user.id)
    )
    completed_result = await db.execute(
        select(func.count(Task.id)).where(
            Task.user_id == current_user.id, Task.status == "completed"
        )
    )
    pending_result = await db.execute(
        select(func.count(Task.id)).where(
            Task.user_id == current_user.id, Task.status == "pending"
        )
    )
    overdue_result = await db.execute(
        select(func.count(Task.id)).where(
            Task.user_id == current_user.id,
            Task.status != "completed",
            Task.due_date < datetime.utcnow(),
            Task.due_date.isnot(None),
        )
    )

    total = total_result.scalar() or 0
    completed = completed_result.scalar() or 0

    return {
        "total": total,
        "completed": completed,
        "pending": pending_result.scalar() or 0,
        "overdue": overdue_result.scalar() or 0,
        "completion_rate": round((completed / total * 100) if total > 0 else 0, 1),
    }
