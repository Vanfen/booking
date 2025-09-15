from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, date, time, timedelta
from sqlalchemy.sql import func
from ..database import get_db
from ..models import UserRole
from ..models.bookings import Booking, BookingStatus
from ..models.users import User, Client
from ..schemas.bookings import BookingCreate, BookingUpdate, Booking as BookingSchema, PublicBookingCreate
from ..core.security import get_current_user, check_admin_role, get_password_hash
from ..schemas.calendar import CalendarEvent
from sqlalchemy.sql import and_, or_
import json
import httpx
from ..core.email import send_booking_update_notification

router = APIRouter(
    prefix="/bookings",
    tags=["bookings"]
)

# Calendar events endpoint
@router.get("/get_events", response_model=List[CalendarEvent])
async def get_booking_events(
    request: Request,
    start: Optional[str] = Query(None, description="Start date in ISO format"),
    end: Optional[str] = Query(None, description="End date in ISO format"),
    status: Optional[str] = Query(None, description="Filter by booking status"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get all bookings as calendar events"""
    query = db.query(Booking)
    
    # If user is an employee, only show their bookings
    if current_user.role == UserRole.EMPLOYEE:
        query = query.filter(Booking.employee_id == current_user.id)
    
    # Filter by status if provided
    if status:
        query = query.filter(Booking.status == status)
    
    # Parse date range if provided
    if start:
        start_date = datetime.fromisoformat(start.replace('Z', '+00:00')).date()
        query = query.filter(Booking.date >= start_date)
    if end:
        end_date = datetime.fromisoformat(end.replace('Z', '+00:00')).date()
        query = query.filter(Booking.date <= end_date)
    
    bookings = query.all()
    events = []
    
    for booking in bookings:
        client = db.query(Client).filter(Client.id == booking.client_id).first()
        employee = db.query(User).filter(User.id == booking.employee_id).first()
        
        if not client:
            continue
        if not employee:
            employee = None
            
        start_time = datetime.combine(booking.date, booking.time)
        
        events.append(CalendarEvent(
            id=booking.id,
            title=f"{client.username} - {employee.username if employee else 'No employee assigned'}",
            start=start_time.isoformat(),
            extendedProps={
                "client_id": booking.client_id,
                "employee_id": booking.employee_id,
                "status": booking.status,
                "notes": booking.notes,
                "duration": booking.duration
            }
        ))
    
    return events

# CRUD endpoints
@router.get("/list_public_bookings")
async def list_public_bookings(
    start: Optional[str] = Query(None, description="Start date in ISO format"),
    end: Optional[str] = Query(None, description="End date in ISO format"),
    db: Session = Depends(get_db),
):
    """List all bookings"""
    print(start, end)
    query = db.query(Booking)
    
    query = query.filter(Booking.date >= start)
    query = query.filter(Booking.date <= end)
    
    return query.all()

@router.post("/create_public_booking", response_model=BookingSchema)
async def create_public_booking(
    booking: PublicBookingCreate,
    db: Session = Depends(get_db),
):
    """Create a new booking"""
    # Check if client exists
    client = db.query(Client).filter(Client.email == booking.client_email).first()
    if not client:
        new_client = Client(
            username=booking.client_email,
            email=booking.client_email,
            full_name=booking.client_full_name,
            phone_number=booking.client_phone_number,
            address=booking.client_address,
            hashed_password=get_password_hash(booking.client_email)
        )
        db.add(new_client)
        db.commit()
        db.refresh(new_client)
        client = new_client
    else:
        client.full_name = booking.client_full_name
        client.phone_number = booking.client_phone_number
        client.address = booking.client_address
        db.commit()
        db.refresh(client)

    db_booking = Booking(
        client_id=client.id,
        employee_id=None,
        date=booking.date,
        time=booking.time,
        duration=booking.duration,
        status=BookingStatus.PENDING,
    )

    db.add(db_booking)
    db.commit()
    db.refresh(db_booking)
    return db_booking

@router.get("/list_bookings", response_model=List[BookingSchema])
async def list_bookings(
    skip: int = 0,
    limit: int = 100,
    status: BookingStatus = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """List all bookings"""
    query = db.query(Booking)
    
    # If user is an employee, only show their bookings
    if current_user.role == UserRole.EMPLOYEE:
        query = query.filter(Booking.employee_id == current_user.id)
    
    if status:
        query = query.filter(Booking.status == status)
    return query.offset(skip).limit(limit).all()

@router.post("/create_booking", response_model=BookingSchema)
async def create_booking(
    booking: BookingCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(check_admin_role)
):
    """Create a new booking"""
    # Check if client exists
    client = db.query(Client).filter(Client.id == booking.client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    # Check if employee exists
    employee = db.query(User).filter(User.id == booking.employee_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Check if employee is available at the specified time
    booking_start = datetime.combine(booking.date, booking.time)
    booking_end = booking_start + timedelta(hours=booking.duration)
    
    # Get all bookings for the employee on the same date
    existing_bookings = db.query(Booking).filter(
        Booking.employee_id == booking.employee_id,
        Booking.date == booking.date
    ).all()
    
    # Check for conflicts with each existing booking
    for existing in existing_bookings:
        existing_start = datetime.combine(existing.date, existing.time)
        existing_end = existing_start + timedelta(hours=existing.duration)
        
        # Check if the new booking overlaps with the existing booking
        if (booking_start < existing_end and booking_end > existing_start):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Employee is already booked from {existing.time.strftime('%H:%M')} to {(existing_start + timedelta(hours=existing.duration)).strftime('%H:%M')}"
            )
    
    db_booking = Booking(
        client_id=booking.client_id,
        employee_id=booking.employee_id,
        date=booking.date,
        time=booking.time,
        duration=booking.duration,
        status=booking.status,
        notes=booking.notes
    )
    
    db.add(db_booking)
    db.commit()
    db.refresh(db_booking)
    return db_booking

@router.get("/get_booking/{booking_id}", response_model=BookingSchema)
async def get_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get a specific booking"""
    query = db.query(Booking).filter(Booking.id == booking_id)
    
    # If user is an employee, only allow access to their bookings
    if current_user.role == UserRole.EMPLOYEE:
        query = query.filter(Booking.employee_id == current_user.id)
    
    booking = query.first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking

@router.put("/update_booking/{booking_id}", response_model=BookingSchema)
async def update_booking(
    booking_id: int,
    booking_update: BookingUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(check_admin_role)
):
    """Update an existing booking"""
    query = db.query(Booking).filter(Booking.id == booking_id)
    
    # If user is an employee, only allow access to their bookings
    if current_user.role == UserRole.EMPLOYEE:
        query = query.filter(Booking.employee_id == current_user.id)
    
    db_booking = query.first()
    if not db_booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    # Check if employee is available at the new time
    if booking_update.employee_id and booking_update.date and booking_update.time:
        new_duration = booking_update.duration if booking_update.duration is not None else db_booking.duration
        new_start = datetime.combine(booking_update.date, booking_update.time)
        new_end = new_start + timedelta(hours=new_duration)
        
        # Get all bookings for the employee on the same date (excluding current booking)
        existing_bookings = db.query(Booking).filter(
            Booking.employee_id == booking_update.employee_id,
            Booking.date == booking_update.date,
            Booking.id != booking_id
        ).all()
        
        # Check for conflicts with each existing booking
        for existing in existing_bookings:
            existing_start = datetime.combine(existing.date, existing.time)
            existing_end = existing_start + timedelta(hours=existing.duration)
            
            # Check if the updated booking overlaps with the existing booking
            if (new_start < existing_end and new_end > existing_start and existing.status != BookingStatus.CANCELLED):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Employee is already booked from {existing.time.strftime('%H:%M')} to {(existing_start + timedelta(hours=existing.duration)).strftime('%H:%M')}"
                )
    
    # Store original values for comparison
    original_status = db_booking.status
    original_date = db_booking.date
    original_time = db_booking.time
    original_employee_id = db_booking.employee_id
    
    # Update booking fields
    for field, value in booking_update.model_dump(exclude_unset=True).items():
        setattr(db_booking, field, value)
    
    db.commit()
    db.refresh(db_booking)
    
    # Check if any important fields were changed
    status_changed = original_status != db_booking.status
    time_changed = original_date != db_booking.date or original_time != db_booking.time
    employee_changed = original_employee_id != db_booking.employee_id
    
    # If any important fields were changed, send notification
    if status_changed or time_changed or employee_changed:
        # Get client information
        client = db.query(Client).filter(Client.id == db_booking.client_id).first()
        if client and client.email:
            # Get employee information if assigned
            employee_name = None
            if db_booking.employee_id:
                employee = db.query(User).filter(User.id == db_booking.employee_id).first()
                if employee:
                    employee_name = employee.username
            
            # Send notification
            send_booking_update_notification(
                client_email=client.email,
                client_name=client.full_name,
                booking_date=db_booking.date,
                booking_time=db_booking.time,
                booking_status=db_booking.status.value,
                employee_name=employee_name,
                notes=db_booking.notes
            )
    
    return db_booking

@router.delete("/delete_booking/{booking_id}")
async def delete_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(check_admin_role)
):
    """Delete a booking"""
    query = db.query(Booking).filter(Booking.id == booking_id)
    
    # If user is an employee, only allow access to their bookings
    if current_user.role == UserRole.EMPLOYEE:
        query = query.filter(Booking.employee_id == current_user.id)
    
    db_booking = query.first()
    if not db_booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    db.delete(db_booking)
    db.commit()
    return {"message": "Booking deleted successfully"}

@router.get("/address_suggestions")
async def get_address_suggestions(query: str):
    """
    Get address suggestions for Latvian addresses, specifically Riga.
    
    This endpoint calls Nominatim OpenStreetMap API to get suggestions
    for addresses in Riga, Latvia based on user input.
    """
    if len(query) < 3:
        return {"suggestions": []}
    
    try:
        # Using Nominatim API (OpenStreetMap)
        url = "https://nominatim.openstreetmap.org/search"
        
        params = {
            "format": "json",
            "country": "latvia",
            "street": query,
            "addressdetails": 1,
            "limit": 10
        }
        
        # Timeout to ensure the request doesn't hang
        async with httpx.AsyncClient(timeout=5.0) as client:
            # Add a User-Agent header to comply with Nominatim usage policy
            headers = {"User-Agent": "LawnMaster-App/1.0"}
            response = await client.get(url, params=params, headers=headers)
        
        if response.status_code == 200:
            data = response.json()
            
            # Extract and format the address suggestions from Nominatim response
            suggestions = []
            for place in data:
                # Extract address details
                address = place.get("address", {})
                road = address.get("road", "")
                house_number = address.get("house_number", "")
                
                if road:
                    full_address = f"{road} {house_number}, Rīga, Latvia".strip()
                    suggestions.append({
                        "id": place.get("place_id", ""),
                        "address": full_address
                    })
            print(suggestions)
            return {"suggestions": suggestions}
        else:
            # Fallback to dummy data
            return {"suggestions": []}
            
    except Exception as e:
        # Log the error and return fallback data
        print(f"Error fetching address suggestions: {str(e)}")
