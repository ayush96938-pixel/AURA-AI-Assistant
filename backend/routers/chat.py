from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from core.security import get_current_user
from database import get_db
from models.user import User
from models.memory import Conversation
from agents.orchestrator import orchestrate
from services.gemini import get_response
import json
from datetime import datetime
from pydantic import BaseModel

router = APIRouter()


class ChatRequest(BaseModel):
    message: str
    conversation_id: int | None = None
    stream: bool = False


class BriefingRequest(BaseModel):
    tasks_count: int = 0
    events_count: int = 0


@router.post("/send")
async def send_message(
    request: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Load or create conversation
    conversation = None
    history = []

    if request.conversation_id:
        result = await db.execute(
            select(Conversation).where(
                Conversation.id == request.conversation_id,
                Conversation.user_id == current_user.id,
            )
        )
        conversation = result.scalar_one_or_none()
        if conversation:
            msgs = json.loads(conversation.messages)
            history = [
                {"role": m["role"], "parts": [m["content"]]}
                for m in msgs[-20:]  # Last 20 messages for context
            ]

    # Get AI response
    response = await orchestrate(
        message=request.message,
        user_id=current_user.id,
        history=history,
        stream=False,
    )

    # Save conversation
    if not conversation:
        # Auto-generate title from first message
        title = request.message[:60] + ("..." if len(request.message) > 60 else "")
        conversation = Conversation(
            user_id=current_user.id,
            title=title,
            messages="[]",
        )
        db.add(conversation)
        await db.flush()

    msgs = json.loads(conversation.messages)
    msgs.append({"role": "user", "content": request.message, "timestamp": datetime.utcnow().isoformat()})
    msgs.append({"role": "model", "content": response, "timestamp": datetime.utcnow().isoformat()})
    conversation.messages = json.dumps(msgs)
    conversation.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(conversation)

    return {
        "response": response,
        "conversation_id": conversation.id,
    }


@router.get("/stream")
async def stream_message(
    message: str,
    conversation_id: int | None = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    history = []
    if conversation_id:
        result = await db.execute(
            select(Conversation).where(
                Conversation.id == conversation_id,
                Conversation.user_id == current_user.id,
            )
        )
        conv = result.scalar_one_or_none()
        if conv:
            msgs = json.loads(conv.messages)
            history = [
                {"role": m["role"], "parts": [m["content"]]}
                for m in msgs[-10:]
            ]

    async def generate():
        async_gen = await orchestrate(
            message=message,
            user_id=current_user.id,
            history=history,
            stream=True,
        )
        async for chunk in async_gen:
            yield f"data: {json.dumps({'text': chunk})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")


@router.get("/conversations")
async def list_conversations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Conversation)
        .where(Conversation.user_id == current_user.id)
        .order_by(Conversation.updated_at.desc())
        .limit(50)
    )
    convs = result.scalars().all()
    return [
        {
            "id": c.id,
            "title": c.title,
            "agent_type": c.agent_type,
            "message_count": len(json.loads(c.messages)),
            "updated_at": c.updated_at.isoformat(),
            "created_at": c.created_at.isoformat(),
            "preview": json.loads(c.messages)[-1]["content"][:100] if json.loads(c.messages) else "",
        }
        for c in convs
    ]


@router.get("/conversations/{conv_id}")
async def get_conversation(
    conv_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conv_id,
            Conversation.user_id == current_user.id,
        )
    )
    conv = result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {
        "id": conv.id,
        "title": conv.title,
        "messages": json.loads(conv.messages),
        "created_at": conv.created_at.isoformat(),
    }


@router.delete("/conversations/{conv_id}")
async def delete_conversation(
    conv_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conv_id,
            Conversation.user_id == current_user.id,
        )
    )
    conv = result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    await db.delete(conv)
    await db.commit()
    return {"message": "Deleted"}


@router.post("/briefing")
async def get_daily_briefing(
    data: BriefingRequest,
    current_user: User = Depends(get_current_user),
):
    hour = datetime.utcnow().hour
    greeting = "Good morning" if 5 <= hour < 12 else "Good afternoon" if 12 <= hour < 17 else "Good evening"

    prompt = f"""Generate a brief, motivating daily briefing for {current_user.name}.
{greeting}! They have {data.tasks_count} tasks and {data.events_count} calendar events today.
Keep it to 2-3 sentences, upbeat and actionable. No markdown formatting."""

    response = await get_response(prompt)
    return {"briefing": response, "greeting": greeting}
