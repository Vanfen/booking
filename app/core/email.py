import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime
from typing import Optional
from .config import settings

def send_email(to_email: str, subject: str, body: str) -> bool:
    """
    Send an email using SMTP
    
    Args:
        to_email: Recipient email address
        subject: Email subject
        body: Email body (HTML)
        
    Returns:
        bool: True if email was sent successfully, False otherwise
    """
    if not settings.SMTP_USERNAME or not settings.SMTP_PASSWORD or not settings.SENDER_EMAIL:
        print("Email configuration is missing. Please set SMTP_USERNAME, SMTP_PASSWORD, and SENDER_EMAIL environment variables.")
        return False
    
    try:
        # Create message
        message = MIMEMultipart()
        message["From"] = settings.SENDER_EMAIL
        message["To"] = to_email
        message["Subject"] = subject
        
        # Add HTML body
        message.attach(MIMEText(body, "html"))
        
        # Connect to SMTP server
        with smtplib.SMTP(settings.SMTP_SERVER, settings.SMTP_PORT) as server:
            server.starttls()
            server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            server.send_message(message)
        
        return True
    except Exception as e:
        print(f"Failed to send email: {str(e)}")
        return False

def send_booking_update_notification(
    client_email: str, 
    client_name: str, 
    booking_date: datetime, 
    booking_time: datetime, 
    booking_status: str,
    employee_name: Optional[str] = None,
    notes: Optional[str] = None
) -> bool:
    """
    Send a notification to a client about a booking update
    
    Args:
        client_email: Client's email address
        client_name: Client's name
        booking_date: Date of the booking
        booking_time: Time of the booking
        booking_status: New status of the booking
        employee_name: Name of the assigned employee (optional)
        notes: Additional notes about the booking (optional)
        
    Returns:
        bool: True if email was sent successfully, False otherwise
    """
    subject = f"Your Lawn Mowing Booking Update - {booking_date.strftime('%Y-%m-%d')}"
    
    # Format the time
    time_str = booking_time.strftime("%I:%M %p")
    
    # Create HTML body
    body = f"""
    <html>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 5px;">
            <h2 style="color: #2ecc71;">Booking Update Notification</h2>
            <p>Hello {client_name},</p>
            <p>Your lawn mowing booking has been updated with the following details:</p>
            
            <div style="background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <p><strong>Date:</strong> {booking_date.strftime('%A, %B %d, %Y')}</p>
                <p><strong>Time:</strong> {time_str}</p>
                <p><strong>Status:</strong> <span style="color: #2ecc71;">{booking_status}</span></p>
                {f'<p><strong>Assigned Employee:</strong> {employee_name}</p>' if employee_name else ''}
                {f'<p><strong>Notes:</strong> {notes}</p>' if notes else ''}
            </div>
            
            <p>If you have any questions or need to make further changes, please contact us.</p>
            
            <p>Thank you for choosing our lawn mowing service!</p>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #777;">
                <p>This is an automated message. Please do not reply to this email.</p>
            </div>
        </div>
    </body>
    </html>
    """
    
    return send_email(client_email, subject, body) 