from pydantic import BaseModel, ConfigDict, EmailStr
from datetime import date, time
from typing import Optional
from ..models.bookings import BookingStatus
from .users import User, Client

class BookingBase(BaseModel):
    model_config = ConfigDict(arbitrary_types_allowed=True)
    
    client_id: int
    employee_id: Optional[int] = None
    date: date
    time: time
    duration: int = 2
    status: BookingStatus = BookingStatus.PENDING
    notes: Optional[str] = None

class PublicBookingCreate(BookingBase):
    client_id: Optional[int] = None
    employee_id: Optional[int] = None

    client_email: EmailStr
    client_full_name: str
    client_phone_number: str
    client_address: str

class BookingCreate(BookingBase):
    pass

class BookingUpdate(BaseModel):
    model_config = ConfigDict(arbitrary_types_allowed=True)
    
    client_id: Optional[int] = None
    employee_id: Optional[int] = None
    date: date
    time: time
    duration: Optional[int] = None
    status: Optional[BookingStatus] = None
    notes: Optional[str] = None

class Booking(BookingBase):
    id: int
    client: Client
    employee: Optional[User] = None

    model_config = ConfigDict(from_attributes=True) 