from sqlalchemy.orm import Session
from .database import SessionLocal, engine, Base
from .models import User, UserRole, Booking, BookingStatus, Client
from .core.security import get_password_hash
from datetime import date, time
from sqlalchemy import create_engine, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os

def init_db():
    Base.metadata.create_all(bind=engine)
    
    # Check if full_name column exists in users table, if not add it
    with engine.connect() as conn:
        try:
            # Try to select the full_name column to see if it exists
            result = conn.execute(text("SELECT full_name FROM users LIMIT 1"))
        except Exception:
            # Column doesn't exist, add it
            try:
                conn.execute(text("ALTER TABLE users ADD COLUMN full_name VARCHAR"))
                conn.commit()
                print("Added full_name column to users table")
            except Exception as e:
                print(f"Error adding full_name column: {e}")
    
    db = SessionLocal()
    
    # Check if admin user already exists
    admin_exists = db.query(User).filter(
        User.email == "admin@admin.com"
    ).first()
    
    if not admin_exists:
        # Create admin user
        admin_user = User(
            email="admin@admin.com",
            username="admin",
            hashed_password=get_password_hash("admin"),
            role=UserRole.ADMIN,
            is_active=True,
            full_name="System Administrator"
        )
        db.add(admin_user)
        db.commit()
        print("Admin user created successfully!")
    else:
        print("Admin user already exists!")

    # Create test client
    test_client = db.query(Client).filter(
        Client.email == "client@test.com"
    ).first()

    if not test_client:
        test_client = Client(
            email="client@test.com",
            username="testclient",
            hashed_password=get_password_hash("test123"),
            is_active=True
        )
        db.add(test_client)
        db.commit()
        print("Test client created successfully!")

    # Create test employee
    test_employee = db.query(User).filter(
        User.email == "employee@test.com"
    ).first()

    if not test_employee:
        test_employee = User(
            email="employee@test.com",
            username="testemployee",
            hashed_password=get_password_hash("test123"),
            role=UserRole.EMPLOYEE,
            is_active=True
        )
        db.add(test_employee)
        db.commit()
        print("Test employee created successfully!")

    # Create test bookings
    bookings_count = db.query(Booking).count()
    if bookings_count == 0:
        # Create some test bookings
        test_bookings = [
            Booking(
                client_id=test_client.id,
                employee_id=test_employee.id,
                date=date.today(),
                time=time(9, 0),  # 9:00 AM
                duration=3,
                status=BookingStatus.PENDING,
                notes="Test booking 1"
            ),
            Booking(
                client_id=test_client.id,
                employee_id=test_employee.id,
                date=date.today(),
                time=time(14, 0),  # 2:00 PM
                duration=2,
                status=BookingStatus.CONFIRMED,
                notes="Test booking 2"
            )
        ]
        db.add_all(test_bookings)
        db.commit()
        print("Test bookings created successfully!")
    
    db.close()

if __name__ == "__main__":
    print("Initializing database...")
    init_db() 