from pydantic import BaseModel
from typing import Optional

class UserCreate(BaseModel):
    username: str
    email: str
    role: str
    full_name: str
    phone: str
    address: str
    password: Optional[str] = None

class UserUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[str] = None
    full_name: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None

class BookingCreate(BaseModel):
    client_id: int
    employee_id: int
    date: str
    time: str
    duration: int
    notes: Optional[str] = None

class BookingUpdate(BaseModel):
    client_id: Optional[int] = None
    employee_id: Optional[int] = None
    date: Optional[str] = None
    time: Optional[str] = None
    duration: Optional[int] = None
    status: Optional[str] = None
    notes: Optional[str] = None

class PublicBookingCreate(BaseModel):
    full_name: str
    email: str
    phone: str
    address: str
    date: str
    time: str
    duration: Optional[int] = 3
    notes: Optional[str] = None

class NotificationRequest(BaseModel):
    client_id: int
    employee_id: Optional[int] = None
    booking_date: str
    booking_time: str
    booking_status: str
    notes: Optional[str] = None
