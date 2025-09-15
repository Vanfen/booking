"""
localStorage-based storage system for demo purposes
This replaces the database with browser localStorage for isolated demo experiences
"""

from typing import List, Dict, Optional, Any
from datetime import datetime, date, time
import json
from enum import Enum

# Define user roles
class UserRole(str, Enum):
    ADMIN = "admin"
    EMPLOYEE = "employee"
    CLIENT = "client"

# Define booking status
class BookingStatus(str, Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    COMPLETED = "completed"
    CANCELLED = "cancelled"

# Default demo data
DEFAULT_DEMO_DATA = {
    "users": [
        {
            "id": 1,
            "username": "admin",
            "email": "admin@demo.com",
            "password_hash": "$2b$12$example_hash",  # password: "admin123"
            "role": "admin",
            "full_name": "Demo Admin",
            "phone": "+1234567890",
            "address": "123 Admin St",
            "profile_photo": "/static/uploads/profile_1.jpg",
            "created_at": "2024-01-01T00:00:00"
        },
        {
            "id": 2,
            "username": "employee1",
            "email": "employee1@demo.com",
            "password_hash": "$2b$12$example_hash",
            "role": "employee",
            "full_name": "John Smith",
            "phone": "+1234567891",
            "address": "456 Employee Ave",
            "profile_photo": "/static/uploads/profile_2.png",
            "created_at": "2024-01-01T00:00:00"
        },
        {
            "id": 3,
            "username": "employee2",
            "email": "employee2@demo.com",
            "password_hash": "$2b$12$example_hash",
            "role": "employee",
            "full_name": "Jane Doe",
            "phone": "+1234567892",
            "address": "789 Employee Blvd",
            "profile_photo": "/static/uploads/profile_3.png",
            "created_at": "2024-01-01T00:00:00"
        },
        {
            "id": 4,
            "username": "client1",
            "email": "client1@demo.com",
            "password_hash": "$2b$12$example_hash",
            "role": "client",
            "full_name": "Bob Johnson",
            "phone": "+1234567893",
            "address": "321 Client Court",
            "profile_photo": "/static/uploads/profile_1.png",
            "created_at": "2024-01-01T00:00:00"
        }
    ],
    "bookings": [
        {
            "id": 1,
            "client_id": 4,
            "employee_id": 2,
            "date": "2024-01-15",
            "time": "09:00",
            "duration": 2,
            "status": "confirmed",
            "notes": "Regular lawn maintenance",
            "created_at": "2024-01-01T00:00:00"
        },
        {
            "id": 2,
            "client_id": 4,
            "employee_id": 3,
            "date": "2024-01-22",
            "time": "10:00",
            "duration": 3,
            "status": "pending",
            "notes": "Hedge trimming required",
            "created_at": "2024-01-01T00:00:00"
        }
    ],
    "settings": {
        "next_user_id": 5,
        "next_booking_id": 3
    }
}

class DemoStorage:
    """
    Storage class that manages localStorage operations
    This simulates database operations using browser localStorage
    """
    
    def __init__(self):
        self.storage_key = "demo_app_data"
    
    def get_data(self) -> Dict[str, Any]:
        """Get all data from localStorage or return default demo data"""
        return DEFAULT_DEMO_DATA.copy()
    
    def save_data(self, data: Dict[str, Any]) -> None:
        """Save data to localStorage (this is a no-op since we're server-side)"""
        # In the actual implementation, this would be handled by JavaScript
        pass
    
    def get_users(self) -> List[Dict]:
        """Get all users"""
        data = self.get_data()
        return data.get("users", [])
    
    def get_user_by_id(self, user_id: int) -> Optional[Dict]:
        """Get user by ID"""
        users = self.get_users()
        return next((user for user in users if user["id"] == user_id), None)
    
    def get_user_by_email(self, email: str) -> Optional[Dict]:
        """Get user by email"""
        users = self.get_users()
        return next((user for user in users if user["email"] == email), None)
    
    def get_users_by_role(self, role: UserRole) -> List[Dict]:
        """Get users by role"""
        users = self.get_users()
        return [user for user in users if user["role"] == role.value]
    
    def create_user(self, user_data: Dict) -> Dict:
        """Create a new user"""
        data = self.get_data()
        user_id = data["settings"]["next_user_id"]
        
        new_user = {
            "id": user_id,
            "created_at": datetime.now().isoformat(),
            **user_data
        }
        
        data["users"].append(new_user)
        data["settings"]["next_user_id"] = user_id + 1
        self.save_data(data)
        
        return new_user
    
    def update_user(self, user_id: int, user_data: Dict) -> Optional[Dict]:
        """Update an existing user"""
        data = self.get_data()
        users = data["users"]
        
        for i, user in enumerate(users):
            if user["id"] == user_id:
                users[i].update(user_data)
                self.save_data(data)
                return users[i]
        
        return None
    
    def delete_user(self, user_id: int) -> bool:
        """Delete a user"""
        data = self.get_data()
        users = data["users"]
        
        for i, user in enumerate(users):
            if user["id"] == user_id:
                del users[i]
                self.save_data(data)
                return True
        
        return False
    
    def get_bookings(self) -> List[Dict]:
        """Get all bookings"""
        data = self.get_data()
        return data.get("bookings", [])
    
    def get_booking_by_id(self, booking_id: int) -> Optional[Dict]:
        """Get booking by ID"""
        bookings = self.get_bookings()
        return next((booking for booking in bookings if booking["id"] == booking_id), None)
    
    def get_bookings_by_client(self, client_id: int) -> List[Dict]:
        """Get bookings by client ID"""
        bookings = self.get_bookings()
        return [booking for booking in bookings if booking["client_id"] == client_id]
    
    def get_bookings_by_employee(self, employee_id: int) -> List[Dict]:
        """Get bookings by employee ID"""
        bookings = self.get_bookings()
        return [booking for booking in bookings if booking["employee_id"] == employee_id]
    
    def get_bookings_by_status(self, status: BookingStatus) -> List[Dict]:
        """Get bookings by status"""
        bookings = self.get_bookings()
        return [booking for booking in bookings if booking["status"] == status.value]
    
    def create_booking(self, booking_data: Dict) -> Dict:
        """Create a new booking"""
        data = self.get_data()
        booking_id = data["settings"]["next_booking_id"]
        
        new_booking = {
            "id": booking_id,
            "created_at": datetime.now().isoformat(),
            **booking_data
        }
        
        data["bookings"].append(new_booking)
        data["settings"]["next_booking_id"] = booking_id + 1
        self.save_data(data)
        
        return new_booking
    
    def update_booking(self, booking_id: int, booking_data: Dict) -> Optional[Dict]:
        """Update an existing booking"""
        data = self.get_data()
        bookings = data["bookings"]
        
        for i, booking in enumerate(bookings):
            if booking["id"] == booking_id:
                bookings[i].update(booking_data)
                self.save_data(data)
                return bookings[i]
        
        return None
    
    def delete_booking(self, booking_id: int) -> bool:
        """Delete a booking"""
        data = self.get_data()
        bookings = data["bookings"]
        
        for i, booking in enumerate(bookings):
            if booking["id"] == booking_id:
                del bookings[i]
                self.save_data(data)
                return True
        
        return False
    
    def get_availability(self, date: str, employee_id: Optional[int] = None) -> Dict:
        """Get availability for a specific date"""
        bookings = self.get_bookings()
        
        # Filter bookings for the specific date
        date_bookings = [b for b in bookings if b["date"] == date]
        
        if employee_id:
            date_bookings = [b for b in date_bookings if b["employee_id"] == employee_id]
        
        # Calculate availability (simplified - assumes 8 hour workday)
        total_hours = 8
        booked_hours = sum(b.get("duration", 0) for b in date_bookings)
        available_hours = total_hours - booked_hours
        
        return {
            "date": date,
            "total_hours": total_hours,
            "booked_hours": booked_hours,
            "available_hours": max(0, available_hours),
            "bookings": date_bookings
        }

# Create global storage instance
storage = DemoStorage() 