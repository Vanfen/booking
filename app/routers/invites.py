from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List

from ..database import get_db
from ..models.invite import Invite
from ..models.users import User, Client
from ..schemas.invite import InviteCreate, InviteResponse, RegistrationCredentials
from ..core.security import get_current_user, get_password_hash

router = APIRouter(
    prefix="/invites",
    tags=["invites"]
    )
templates = Jinja2Templates(directory="app/templates")

@router.post("/create", response_model=InviteResponse)
async def create_invite(
    invite: InviteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new invite (admin only)"""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create invites")
    
    # Check if email already registered
    if db.query(User).filter(User.email == invite.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Check if there's an active invite for this email
    existing_invite = db.query(Invite).filter(
        Invite.email == invite.email,
        Invite.is_used == False,
        Invite.expires_at > datetime.utcnow()
    ).first()
    
    if existing_invite:
        raise HTTPException(status_code=400, detail="Active invite already exists for this email")
    
    # Create new invite
    db_invite = Invite.create_invite(
        email=invite.email,
        role=invite.role,
        created_by=current_user.id,
        expires_in_hours=24
    )
    
    db.add(db_invite)
    db.commit()
    db.refresh(db_invite)
    
    return db_invite

@router.get("/list", response_model=List[InviteResponse])
async def list_invites(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all invites (admin only)"""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admins can view invites")
    
    invites = db.query(Invite).all()
    return invites

@router.get("/register/{invite_id}", response_class=HTMLResponse)
async def register_page(
    request: Request,
    invite_id: str,
    db: Session = Depends(get_db)
):
    """Show registration page for invited user"""
    invite = db.query(Invite).filter(Invite.id == invite_id).first()
    
    if not invite:
        return templates.TemplateResponse(
            "register_invite.html",
            {"request": request, "invite": None, "error": "Invalid invite link"}
        )
    
    if invite.is_used:
        return templates.TemplateResponse(
            "register_invite.html",
            {"request": request, "invite": None, "error": "This invite has already been used"}
        )
    
    if invite.expires_at and invite.expires_at < datetime.utcnow():
        return templates.TemplateResponse(
            "register_invite.html",
            {"request": request, "invite": None, "error": "This invite has expired"}
        )
    
    return templates.TemplateResponse(
        "register_invite.html",
        {"request": request, "invite": invite}
    )

@router.post("/register/{invite_id}", response_class=HTMLResponse)
async def register_user(
    request: Request,
    invite_id: str,
    credentials: RegistrationCredentials,
    db: Session = Depends(get_db)
):
    """Handle user registration with invite"""
    invite = db.query(Invite).filter(Invite.id == invite_id).first()
    
    if not invite or invite.is_used or (invite.expires_at and invite.expires_at < datetime.utcnow()):
        return templates.TemplateResponse(
            "register_invite.html",
            {"request": request, "invite": None, "error": "Invalid or expired invite"}
        )
    
    # Check if username is taken
    if db.query(Client).filter(Client.username == credentials.username).first():
        return templates.TemplateResponse(
            "register_invite.html",
            {"request": request, "invite": invite, "error": "Username already taken"}
        )
    
    # Create user
    hashed_password = get_password_hash(credentials.password)
    new_user = Client(
        username=credentials.username,
        email=invite.email,
        hashed_password=hashed_password,
    )
    
    # Mark invite as used
    invite.is_used = True
    
    db.add(new_user)
    db.commit()
    
    # Redirect to login page
    return """
        <script>
            alert('Registration successful! Please log in.');
            window.location.href = '/login';
        </script>
    """ 