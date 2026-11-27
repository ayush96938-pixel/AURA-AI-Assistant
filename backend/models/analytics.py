from sqlalchemy import Column, Integer, String, DateTime, Text, ForeignKey, Float, Boolean
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime


class Analytics(Base):
    __tablename__ = "analytics"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    date = Column(DateTime, nullable=False)
    tasks_created = Column(Integer, default=0)
    tasks_completed = Column(Integer, default=0)
    tasks_overdue = Column(Integer, default=0)
    ai_conversations = Column(Integer, default=0)
    ai_tokens_used = Column(Integer, default=0)
    documents_uploaded = Column(Integer, default=0)
    voice_interactions = Column(Integer, default=0)
    productivity_score = Column(Float, default=0.0)
    focus_minutes = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
