from fastapi import APIRouter, Request
from fastapi.responses import RedirectResponse
from fastapi.templating import Jinja2Templates

router = APIRouter()

# Configure templates
templates = Jinja2Templates(directory="app/templates")

# Demo user data for templates
demo_user = {
    "id": 1,
    "username": "admin",
    "email": "admin@demo.com",
    "role": "admin",
    "full_name": "Demo Admin",
    "phone": "+1234567890",
    "address": "123 Admin St",
    "profile_photo": "/static/uploads/profile_1.jpg"
}

@router.get("/")
async def root(request: Request):
    return templates.TemplateResponse(
        "public_booking.html", 
        {"request": request}
    )

@router.get("/dashboard")
async def dashboard(request: Request):
    return templates.TemplateResponse(
        "dashboard.html", 
        {"request": request, "current_user": demo_user}
    )

@router.get("/login")
async def login_page(request: Request):
    # For demo, redirect to dashboard
    return RedirectResponse(url="/dashboard", status_code=302)

@router.get("/clients")
async def clients_page(request: Request):
    return templates.TemplateResponse(
        "clients.html", 
        {"request": request, "current_user": demo_user}
    )

@router.get("/employees")
async def employees_page(request: Request):
    return templates.TemplateResponse(
        "employees.html",
        {"request": request, "current_user": demo_user}
    )

@router.get("/bookings")
async def bookings_page(request: Request):
    return templates.TemplateResponse(
        "bookings.html", 
        {"request": request, "current_user": demo_user}
    )

@router.get("/profile")
async def profile_page(request: Request):
    return templates.TemplateResponse(
        "profile.html", 
        {"request": request, "current_user": demo_user}
    )
