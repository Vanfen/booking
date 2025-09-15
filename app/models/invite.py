from sqlalchemy import Column, String, DateTime, Boolean, ForeignKey
from sqlalchemy.sql import func
import uuid
from datetime import datetime, timedelta

from ..database import Base

class Invite(Base):
    __tablename__ = "invites"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String, nullable=False)
    role = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    expires_at = Column(DateTime(timezone=True), nullable=True)
    is_used = Column(Boolean, default=False)
    created_by = Column(String, ForeignKey("users.id"), nullable=False)

    @staticmethod
    def create_invite(email: str, role: str, created_by: str, expires_in_hours: int = 24) -> "Invite":
        """Create a new invite with expiration"""
        expires_at = datetime.utcnow() + timedelta(hours=expires_in_hours)
        return Invite(
            email=email,
            role=role,
            created_by=created_by,
            expires_at=expires_at
        ) 