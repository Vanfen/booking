from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
import shutil
import os
from pathlib import Path
from ..database import get_db
from ..models.users import User, Client, UserRole
from ..schemas.users import (
    UserCreate, UserUpdate, User as UserSchema,
    ClientCreate, ClientUpdate, Client as ClientSchema
)
from ..core.security import get_password_hash, get_current_user, check_admin_role, verify_password

router = APIRouter(
    prefix="/users",
    tags=["users"]
)

# Create uploads directory if it doesn't exist
UPLOAD_DIR = Path("app/static/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

@router.get("/read_current_user", response_model=UserSchema)
async def read_current_user(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.email == current_user.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.post("/create_user", response_model=UserSchema)
async def create_user(
    user: UserCreate,
    db: Session = Depends(get_db),
    _: dict = Depends(check_admin_role)
):
    db_user = db.query(User).filter(User.email == user.email).first()
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    hashed_password = get_password_hash(user.password)
    db_user = User(
        email=user.email,
        username=user.username,
        hashed_password=hashed_password,
        role=user.role,
        phone_number=user.phone_number,
        bio=user.bio,
        hourly_rate=user.hourly_rate,
        full_name=user.full_name
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

@router.post("/create_client", response_model=ClientSchema)
async def create_client(
    client: ClientCreate,
    db: Session = Depends(get_db),
    _: dict = Depends(check_admin_role)
):
    db_client = db.query(Client).filter(Client.email == client.email).first()
    if db_client:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    hashed_password = get_password_hash(client.password)
    db_client = Client(
        email=client.email,
        username=client.username,
        hashed_password=hashed_password,
        phone_number=client.phone_number,
        address=client.address,
    )
    db.add(db_client)
    db.commit()
    db.refresh(db_client)
    return db_client

@router.put("/update_user/{user_id}", response_model=UserSchema)
async def update_user(
    user_id: int,
    user_update: UserUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    db_user = db.query(User).filter(User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Only admin or the user themselves can update their profile
    if current_user.role != UserRole.ADMIN and current_user.email != db_user.email:
        raise HTTPException(status_code=403, detail="Not authorized to update this user")
    
    for field, value in user_update.dict(exclude_unset=True).items():
        setattr(db_user, field, value)
    
    db.commit()
    db.refresh(db_user)
    return db_user

@router.put("/update_client/{client_id}", response_model=ClientSchema)
async def update_client(
    client_id: int,
    client_update: ClientUpdate,
    db: Session = Depends(get_db),
    _: dict = Depends(check_admin_role)
):
    db_client = db.query(Client).filter(Client.id == client_id).first()
    if not db_client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    for field, value in client_update.dict(exclude_unset=True).items():
        setattr(db_client, field, value)
    
    db.commit()
    db.refresh(db_client)
    return db_client

@router.delete("/delete_user/{user_id}")
async def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    _: dict = Depends(check_admin_role)
):
    db_user = db.query(User).filter(User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Delete profile photo if exists
    if db_user.profile_photo:
        photo_path = UPLOAD_DIR / db_user.profile_photo
        if photo_path.exists():
            photo_path.unlink()
    
    db.delete(db_user)
    db.commit()
    return {"message": "User deleted successfully"}

@router.delete("/delete_client/{client_id}")
async def delete_client(
    client_id: int,
    db: Session = Depends(get_db),
    _: dict = Depends(check_admin_role)
):
    db_client = db.query(Client).filter(Client.id == client_id).first()
    if not db_client:
        raise HTTPException(status_code=404, detail="Client not found")

    db.delete(db_client)
    db.commit()
    return {"message": "Client deleted successfully"}

@router.post("/upload_profile_photo/{user_id}")
async def upload_profile_photo(
    user_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    db_user = db.query(User).filter(User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Only admin or the user themselves can update their photo
    if current_user.role != UserRole.ADMIN and current_user.email != db_user.email:
        raise HTTPException(status_code=403, detail="Not authorized to update this user's photo")
    
    # Delete old photo if exists
    if db_user.profile_photo:
        old_photo_path = UPLOAD_DIR / db_user.profile_photo
        if old_photo_path.exists():
            old_photo_path.unlink()
    
    # Save new photo
    file_extension = file.filename.split(".")[-1]
    new_filename = f"profile_{user_id}.{file_extension}"
    file_path = UPLOAD_DIR / new_filename
    print(file_path)
    
    with file_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Store only the filename in the database, not the full path
    db_user.profile_photo = new_filename
    db.commit()
    
    return {"filename": new_filename}

@router.post("/upload_client_photo/{client_id}")
async def upload_client_photo(
    client_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _: dict = Depends(check_admin_role)
):
    db_client = db.query(Client).filter(Client.id == client_id).first()
    if not db_client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    # Delete old photo if exists
    if db_client.profile_photo:
        old_photo_path = UPLOAD_DIR / db_client.profile_photo
        if old_photo_path.exists():
            old_photo_path.unlink()
    
    # Save new photo
    file_extension = file.filename.split(".")[-1]
    new_filename = f"client_{client_id}.{file_extension}"
    file_path = UPLOAD_DIR / new_filename
    
    with file_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    db_client.profile_photo = new_filename
    db.commit()
    
    return {"filename": new_filename}

@router.get("/read_users", response_model=List[UserSchema])
async def read_users(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    _: dict = Depends(check_admin_role)
):
    users = db.query(User).offset(skip).limit(limit).all()
    return users

@router.get("/read_employees", response_model=List[UserSchema])
async def read_employees(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    employees = db.query(User).filter(User.role == UserRole.EMPLOYEE).offset(skip).limit(limit).all()
    return employees

@router.get("/read_clients", response_model=List[ClientSchema])
async def read_clients(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    _: dict = Depends(get_current_user)
):
    clients = db.query(Client).offset(skip).limit(limit).all()
    return clients

@router.get("/read_user/{user_id}", response_model=UserSchema)
async def read_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    db_user = db.query(User).filter(User.id == user_id).first()
    if db_user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return db_user

@router.get("/read_client/{client_id}", response_model=ClientSchema)
async def read_client(
    client_id: int,
    db: Session = Depends(get_db),
    _: dict = Depends(check_admin_role)
):
    db_client = db.query(Client).filter(Client.id == client_id).first()
    if db_client is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return db_client

@router.post("/update_profile")
async def update_profile(
    username: Optional[str] = Form(None),
    email: Optional[str] = Form(None),
    current_password: Optional[str] = Form(None),
    new_password: Optional[str] = Form(None),
    profile_photo: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Update current user's profile"""
    # Get the user from the database
    user = db.query(User).filter(User.id == current_user.id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Only admin can update username and email
    if current_user.role == UserRole.ADMIN:
        if username:
            user.username = username
        if email:
            user.email = email
    elif username or email:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admin can update username and email"
        )

    # Verify current password if changing password
    if new_password:
        if not current_password:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is required to change password"
            )
        if not verify_password(current_password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect"
            )
        user.hashed_password = get_password_hash(new_password)

    # Handle profile photo upload
    if profile_photo:
        # Create uploads directory if it doesn't exist
        upload_dir = "app/static/uploads"
        os.makedirs(upload_dir, exist_ok=True)

        # Generate unique filename
        file_extension = os.path.splitext(profile_photo.filename)[1]
        filename = f"profile_{user.id}{file_extension}"
        file_path = os.path.join(upload_dir, filename)

        # Save the file
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(profile_photo.file, buffer)

        # Update user's profile photo path
        user.profile_photo = f"/static/uploads/{filename}"

    db.commit()
    db.refresh(user)
    return {"message": "Profile updated successfully"} 