from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from typing import Optional, Tuple
from datetime import datetime

from ..schemas.demo import BookingCreate, BookingUpdate, PublicBookingCreate, NotificationRequest
from ..core.email import send_booking_update_notification
from ..core.storage import DemoStorage

router = APIRouter(
    prefix="/bookings",
    tags=["demo_bookings"]
)

# Initialize demo storage
demo_storage = DemoStorage()

# Helper functions for email notifications
def parse_booking_datetime(date_str: str, time_str: str) -> Tuple[datetime, datetime]:
    """Parse date and time strings to datetime objects"""
    try:
        # Parse date
        booking_date = datetime.strptime(date_str, "%Y-%m-%d").date()
        
        # Parse time (handle both HH:MM and HH:MM:SS formats)
        if len(time_str.split(':')) == 2:
            time_str += ':00'
        booking_time = datetime.strptime(time_str, "%H:%M:%S").time()
        
        # Combine date and time
        booking_datetime = datetime.combine(booking_date, booking_time)
        
        return booking_date, booking_datetime
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Invalid date or time format: {e}")

def get_client_info(client_id: int) -> Optional[dict]:
    """Get client information from demo storage"""
    return demo_storage.get_user_by_id(client_id)

def get_employee_info(employee_id: int) -> Optional[dict]:
    """Get employee information from demo storage"""
    return demo_storage.get_user_by_id(employee_id)

def send_booking_notification(client_id: int, employee_id: Optional[int], booking_date: str, booking_time: str, status: str, notes: Optional[str] = None):
    """Send booking notification email"""
    try:
        # Get client information
        client = get_client_info(client_id)
        if not client or not client.get('email'):
            print(f"No client found with ID {client_id} or client has no email")
            return
        
        # Get employee information
        employee = None
        employee_name = None
        if employee_id:
            employee = get_employee_info(employee_id)
            if employee:
                employee_name = employee.get('full_name', employee.get('username', 'Unknown'))
        
        # Parse datetime
        booking_date_obj, booking_datetime = parse_booking_datetime(booking_date, booking_time)
        
        # Send notification
        success = send_booking_update_notification(
            client_email=client['email'],
            client_name=client.get('full_name', client.get('username', 'Unknown')),
            booking_date=booking_date_obj,
            booking_time=booking_datetime,
            booking_status=status,
            employee_name=employee_name,
            notes=notes
        )
        
        if success:
            print(f"Email notification sent successfully to {client['email']}")
        else:
            print(f"Failed to send email notification to {client['email']}")
            
    except Exception as e:
        print(f"Error sending booking notification: {e}")

@router.get("")
async def get_bookings():
    return JSONResponse(content={"bookings": "handled_by_javascript"})

@router.get("/pending")
async def get_pending_bookings():
    return JSONResponse(content={"pending_bookings": "handled_by_javascript"})

@router.post("/create_booking")
async def create_booking(booking_data: BookingCreate):
    # Send email notification for new booking
    send_booking_notification(
        client_id=booking_data.client_id,
        employee_id=booking_data.employee_id,
        booking_date=booking_data.date,
        booking_time=booking_data.time,
        status="confirmed",  # Default status for admin-created bookings
        notes=booking_data.notes
    )
    
    return JSONResponse(content={"success": True, "message": "Booking created successfully"})

@router.put("/update_booking/{booking_id}")
async def update_booking(booking_id: int, booking_data: BookingUpdate):
    # Get the existing booking to determine what changed
    existing_booking = demo_storage.get_booking_by_id(booking_id)
    
    if existing_booking:
        # Determine client_id and employee_id from booking data or existing booking
        client_id = booking_data.client_id if booking_data.client_id else existing_booking.get('client_id')
        employee_id = booking_data.employee_id if booking_data.employee_id else existing_booking.get('employee_id')
        
        # Use updated values or fall back to existing values
        booking_date = booking_data.date if booking_data.date else existing_booking.get('date')
        booking_time = booking_data.time if booking_data.time else existing_booking.get('time')
        booking_status = booking_data.status if booking_data.status else existing_booking.get('status', 'confirmed')
        booking_notes = booking_data.notes if booking_data.notes else existing_booking.get('notes')
        
        # Send email notification for updated booking
        send_booking_notification(
            client_id=client_id,
            employee_id=employee_id,
            booking_date=booking_date,
            booking_time=booking_time,
            status=booking_status,
            notes=booking_notes
        )
    
    return JSONResponse(content={"success": True, "message": "Booking updated successfully"})

@router.delete("/delete_booking/{booking_id}")
async def delete_booking(booking_id: int):
    return JSONResponse(content={"success": True, "message": "Booking deleted successfully"})

@router.post("/public")
async def create_public_booking(booking_data: PublicBookingCreate):
    # Find or create client with this email
    client = demo_storage.get_user_by_email(booking_data.email)
    if not client:
        # Create new client
        client = demo_storage.create_user({
            "username": booking_data.email,
            "email": booking_data.email,
            "role": "client",
            "full_name": booking_data.full_name,
            "phone": booking_data.phone,
            "address": booking_data.address
        })
    
    # Get first available employee for assignment
    employees = demo_storage.get_users_by_role("employee")
    employee_id = employees[0]['id'] if employees else None
    
    # Send email notification for public booking
    send_booking_notification(
        client_id=client['id'],
        employee_id=employee_id,
        booking_date=booking_data.date,
        booking_time=booking_data.time,
        status="pending",  # Public bookings start as pending
        notes=booking_data.notes or "Public booking via website"
    )
    
    return JSONResponse(content={"success": True, "message": "Your booking has been submitted successfully! We'll contact you soon."})

@router.post("/notifications/booking")
async def send_booking_notification_endpoint(notification_data: NotificationRequest):
    """Send email notification for booking operations"""
    try:
        # Send email notification
        send_booking_notification(
            client_id=notification_data.client_id,
            employee_id=notification_data.employee_id,
            booking_date=notification_data.booking_date,
            booking_time=notification_data.booking_time,
            status=notification_data.booking_status,
            notes=notification_data.notes
        )
        
        return JSONResponse(content={"success": True, "message": "Notification sent successfully"})
    except Exception as e:
        return JSONResponse(
            content={"success": False, "message": f"Failed to send notification: {str(e)}"}, 
            status_code=500
        )
