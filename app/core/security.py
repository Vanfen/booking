from datetime import datetime, timedelta
from typing import Optional, Union
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from ..database import get_db
from ..schemas import UserData
from ..models import UserRole
from ..models.users import User

# Security configuration
SECRET_KEY = "your-secret-key-keep-it-secret"  # In production, use environment variable
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def verify_token(token: str) -> Optional[dict]:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None

async def get_token_from_cookie(request: Request) -> Optional[str]:
    token = request.cookies.get("access_token")
    if token and token.startswith("Bearer "):
        return token[7:]  # Remove "Bearer " prefix
    return None

async def get_current_user(request: Request = None, token: str = None, db: Session = Depends(get_db)) -> Union[UserData, RedirectResponse]:
    if not token and request:
        token = await get_token_from_cookie(request)
    
    if not token:
        # For API calls (non-browser requests)
        if request and request.headers.get("accept") == "application/json":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Not authenticated"
            )
        # For browser requests, redirect to login
        return RedirectResponse(url="/login", status_code=303)
    
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        role: UserRole = payload.get("role")
        if email is None:
            # For API calls
            if request and request.headers.get("accept") == "application/json":
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Could not validate credentials",
                    headers={"WWW-Authenticate": "Bearer"},
                )
            # For browser requests
            return RedirectResponse(url="/login", status_code=303)
            
        user = db.query(User).filter(User.email == email).first()
        if not user:
            # For API calls
            if request and request.headers.get("accept") == "application/json":
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Could not validate credentials",
                    headers={"WWW-Authenticate": "Bearer"},
                )
            # For browser requests
            return RedirectResponse(url="/login", status_code=303)
            
        user_data = UserData(
            id=user.id,
            username=user.username,
            email=user.email,
            role=user.role,
            profile_photo=user.profile_photo,
            )
        return user_data
    except JWTError:
        # For API calls
        if request and request.headers.get("accept") == "application/json":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Could not validate credentials",
                headers={"WWW-Authenticate": "Bearer"},
            )
        # For browser requests
        return RedirectResponse(url="/login", status_code=303)

def check_admin_role(user_data: Union[UserData, RedirectResponse] = Depends(get_current_user)):
    # If get_current_user returned a RedirectResponse, return it
    if isinstance(user_data, RedirectResponse):
        return user_data
        
    if user_data.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admin users can perform this action"
        )
    return user_data

def check_employee_role(user_data: Union[UserData, RedirectResponse] = Depends(get_current_user)):
    # If get_current_user returned a RedirectResponse, return it
    if isinstance(user_data, RedirectResponse):
        return user_data
        
    if user_data.role != UserRole.EMPLOYEE and user_data.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only employee users can perform this action"
        )
    return user_data 