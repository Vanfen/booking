from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class InviteCreate(BaseModel):
    email: str
    role: str
    expires_at: Optional[datetime] = None

class InviteResponse(BaseModel):
    id: str
    email: str
    role: str
    created_at: datetime
    expires_at: Optional[datetime]
    is_used: bool
    created_by: str

    class Config:
        from_attributes = True

class RegistrationCredentials(BaseModel):
    username: str
    password: str
    confirm_password: str
