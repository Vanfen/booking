from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, DateTime, Enum
from sqlalchemy.orm import relationship
from ..database import Base
import enum

class UserRole(str, enum.Enum):
    ADMIN = "admin"
    EMPLOYEE = "employee"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    username = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    role = Column(Enum(UserRole))
    is_active = Column(Boolean, default=True)
    
    # Additional fields for employee profile
    full_name = Column(String, nullable=True)
    phone_number = Column(String, nullable=True)
    profile_photo = Column(String, nullable=True)  # Store the photo path
    bio = Column(String, nullable=True)
    hourly_rate = Column(Integer, nullable=True)

    # Relationships
    bookings = relationship("Booking", back_populates="employee", foreign_keys="[Booking.employee_id]")

class Client(Base):
    __tablename__ = "clients"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    username = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    is_active = Column(Boolean, default=True)
    full_name = Column(String)

    # Additional fields for client profile
    phone_number = Column(String, nullable=True)
    address = Column(String, nullable=True)

    # Relationships
    bookings = relationship("Booking", back_populates="client", foreign_keys="[Booking.client_id]", cascade="delete")