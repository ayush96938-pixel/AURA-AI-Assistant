from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from core.security import get_current_user, get_admin_user
from database import get_db
from models.user import User
from models.task import Task
from models.memory import Conversation
from models.document import Document
from models.analytics import Analytics
from datetime import datetime, timedelta

router = APIRouter()


@router.get("/dashboard")
async def get_analytics(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get personal analytics for the current user."""
    # Task stats by day (last 7 days)
    seven_days_ago = datetime.utcnow() - timedelta(days=7)

    tasks_result = await db.execute(
        select(Task).where(Task.user_id == current_user.id)
    )
    all_tasks = tasks_result.scalars().all()

    total_tasks = len(all_tasks)
    completed_tasks = len([t for t in all_tasks if t.status == "completed"])
    pending_tasks = len([t for t in all_tasks if t.status == "pending"])
    overdue_tasks = len([
        t for t in all_tasks
        if t.status != "completed" and t.due_date and t.due_date < datetime.utcnow()
    ])

    # Daily completion for last 7 days
    daily_data = []
    for i in range(6, -1, -1):
        day = datetime.utcnow().date() - timedelta(days=i)
        day_tasks = [
            t for t in all_tasks
            if t.completed_at and t.completed_at.date() == day
        ]
        daily_data.append({
            "date": day.strftime("%b %d"),
            "completed": len(day_tasks),
        })

    # Priority distribution
    priority_dist = {"urgent": 0, "high": 0, "medium": 0, "low": 0}
    for t in all_tasks:
        if t.priority in priority_dist:
            priority_dist[t.priority] += 1

    # Category distribution
    category_dist = {}
    for t in all_tasks:
        cat = t.category or "uncategorized"
        category_dist[cat] = category_dist.get(cat, 0) + 1

    # Conversation count
    conv_result = await db.execute(
        select(func.count(Conversation.id)).where(Conversation.user_id == current_user.id)
    )
    conv_count = conv_result.scalar() or 0

    # Productivity score (0-100)
    score = 0
    if total_tasks > 0:
        completion_rate = completed_tasks / total_tasks
        score = min(100, int(completion_rate * 80 + min(conv_count, 10) * 2))

    return {
        "summary": {
            "total_tasks": total_tasks,
            "completed_tasks": completed_tasks,
            "pending_tasks": pending_tasks,
            "overdue_tasks": overdue_tasks,
            "completion_rate": round(completed_tasks / total_tasks * 100 if total_tasks else 0, 1),
            "ai_conversations": conv_count,
            "productivity_score": score,
        },
        "daily_completion": daily_data,
        "priority_distribution": [
            {"name": k, "value": v} for k, v in priority_dist.items()
        ],
        "category_distribution": [
            {"name": k, "value": v} for k, v in category_dist.items()
        ],
    }


@router.get("/admin")
async def get_admin_analytics(
    admin: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db),
):
    """Admin-only master analytics dashboard with user logins, task performance & system metrics."""
    from models.task import Task
    from models.calendar_event import CalendarEvent
    from models.memory import Memory, Conversation
    from models.document import Document
    from datetime import datetime, timedelta

    # Total users
    users_result = await db.execute(select(func.count(User.id)))
    total_users = users_result.scalar() or 0

    # Active users (logged in last 30 days)
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    active_result = await db.execute(
        select(func.count(User.id)).where(User.last_login >= thirty_days_ago)
    )
    active_users = active_result.scalar() or 0

    # Total tasks & completed tasks
    tasks_result = await db.execute(select(func.count(Task.id)))
    total_tasks = tasks_result.scalar() or 0

    completed_tasks_result = await db.execute(
        select(func.count(Task.id)).where(Task.status == "done")
    )
    total_completed = completed_tasks_result.scalar() or 0

    # Total conversations
    conv_result = await db.execute(select(func.count(Conversation.id)))
    total_convs = conv_result.scalar() or 0

    # Total documents
    docs_result = await db.execute(select(func.count(Document.id)))
    total_docs = docs_result.scalar() or 0

    # Total memories
    mem_result = await db.execute(select(func.count(Memory.id)))
    total_memories = mem_result.scalar() or 0

    # Fetch all users with detailed task performance metrics
    all_users_result = await db.execute(
        select(User).order_by(User.created_at.desc())
    )
    all_users = all_users_result.scalars().all()

    user_details = []
    for u in all_users:
        # User tasks summary
        user_tasks_res = await db.execute(
            select(Task).where(Task.user_id == u.id)
        )
        u_tasks = user_tasks_res.scalars().all()
        u_total = len(u_tasks)
        u_done = sum(1 for t in u_tasks if t.status == "done")
        u_urgent = sum(1 for t in u_tasks if t.priority == "urgent")
        u_rate = round((u_done / u_total * 100) if u_total > 0 else 0, 1)

        # User conversations
        u_conv_res = await db.execute(
            select(func.count(Conversation.id)).where(Conversation.user_id == u.id)
        )
        u_convs = u_conv_res.scalar() or 0

        # User docs & memories
        u_doc_res = await db.execute(
            select(func.count(Document.id)).where(Document.user_id == u.id)
        )
        u_docs = u_doc_res.scalar() or 0

        # Aura score calculation
        aura_score = int(u_rate * 100 + u_done * 250 + u_convs * 150 + (1000 if u.is_admin else 500))

        user_details.append({
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "is_admin": u.is_admin,
            "is_active": u.is_active,
            "created_at": u.created_at.isoformat() if u.created_at else None,
            "last_login": u.last_login.isoformat() if u.last_login else None,
            "auth_provider": "google" if u.google_id else "email",
            "task_stats": {
                "total": u_total,
                "completed": u_done,
                "pending": u_total - u_done,
                "urgent": u_urgent,
                "completion_rate": u_rate,
            },
            "activity": {
                "ai_conversations": u_convs,
                "documents_uploaded": u_docs,
                "aura_score": aura_score,
            }
        })

    return {
        "stats": {
            "total_users": total_users,
            "active_users": active_users,
            "total_tasks": total_tasks,
            "total_completed_tasks": total_completed,
            "overall_completion_rate": round((total_completed / total_tasks * 100) if total_tasks > 0 else 0, 1),
            "total_conversations": total_convs,
            "total_documents": total_docs,
            "total_memories": total_memories,
        },
        "recent_users": user_details,
    }
