from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.responses import JSONResponse
from pydantic import ValidationError

from .routers import (
    auth, 
    users, 
    bookings, 
    invites,
    pages,
    demo_auth,
    demo_users,
    demo_bookings,
    demo_calendar,
    demo
)

# Create FastAPI app
app = FastAPI(title="AutopalBookingDemo - Demo Version")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files
app.mount("/static", StaticFiles(directory="app/static"), name="static")

# Configure templates
templates = Jinja2Templates(directory="app/templates")

# API routes
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(bookings.router)
app.include_router(invites.router)

# Demo API routes
app.include_router(pages.router)
app.include_router(demo_auth.router)
app.include_router(demo_users.router)
app.include_router(demo_bookings.router)
app.include_router(demo_calendar.router)
app.include_router(demo.router)

# Error handling
@app.exception_handler(ValidationError)
async def validation_exception_handler(request: Request, exc: ValidationError):
    return JSONResponse(
        status_code=422,
        content={"detail": exc.errors()}
    )

@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail}
    )

# Health check
@app.get("/health")
async def health_check():
    return {"status": "healthy", "demo_mode": True}

@app.get("/api")
async def api_root():
    return {"message": "Welcome to the AutopalBookingDemo API - Demo Version"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000) 