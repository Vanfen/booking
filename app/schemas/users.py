from pydantic import BaseModel, EmailStr
from typing import Optional
from ..models.users import UserRole

class UserBase(BaseModel):
    email: EmailStr
    username: str
    role: UserRole

class UserCreate(UserBase):
    password: str
    phone_number: Optional[str] = None
    bio: Optional[str] = None
    hourly_rate: Optional[int] = None
    full_name: Optional[str] = None

class UserUpdate(UserBase):
    username: Optional[str] = None
    phone_number: Optional[str] = None
    bio: Optional[str] = None
    hourly_rate: Optional[int] = None
    profile_photo: Optional[str] = None
    full_name: Optional[str] = None

class User(UserBase):
    id: int
    is_active: bool
    phone_number: Optional[str] = None
    profile_photo: Optional[str] = None
    bio: Optional[str] = None
    hourly_rate: Optional[int] = None
    full_name: Optional[str] = None

    class Config:
        from_attributes = True

class ClientBase(BaseModel):
    email: EmailStr
    username: str

class ClientCreate(ClientBase):
    password: str
    phone_number: Optional[str] = None
    address: Optional[str] = None

class ClientUpdate(BaseModel):
    username: Optional[str] = None
    phone_number: Optional[str] = None
    address: Optional[str] = None
    full_name: Optional[str] = None

class Client(ClientBase):
    id: int
    is_active: bool
    phone_number: Optional[str] = None
    address: Optional[str] = None
    full_name: Optional[str] = None

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class UserData(BaseModel):
    id: int
    username: Optional[str] = None
    email: Optional[str] = None
    role: Optional[UserRole] = None
    profile_photo: Optional[str] = None