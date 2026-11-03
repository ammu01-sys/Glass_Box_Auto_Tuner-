import uuid
from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from typing import Optional

from app.db.init_db import get_db
from app.db.models import UserModel
from app.services.auth_service import hash_password, verify_password, create_access_token, verify_token

router = APIRouter(prefix="/api/auth", tags=["auth"])

class RegisterRequest(BaseModel):
    email: str
    password: str
    full_name: Optional[str] = None

class LoginRequest(BaseModel):
    email: str
    password: str

class GoogleAuthRequest(BaseModel):
    email: Optional[str] = "b-28168@student.usa.edu.pk"
    full_name: Optional[str] = "Amna Ahmad"

@router.post("/register")
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    clean_email = req.email.strip().lower()
    if not clean_email or "@" not in clean_email:
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    if len(req.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")
        
    existing = db.query(UserModel).filter(UserModel.email == clean_email).first()
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")
        
    user = UserModel(
        id=str(uuid.uuid4()),
        email=clean_email,
        password_hash=hash_password(req.password),
        full_name=req.full_name.strip() if req.full_name else clean_email.split("@")[0]
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    
    token = create_access_token(user.id, user.email, user.full_name)
    return {
        "status": "ok",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name
        }
    }

@router.post("/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    clean_email = req.email.strip().lower()
    user = db.query(UserModel).filter(UserModel.email == clean_email).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
        
    token = create_access_token(user.id, user.email, user.full_name)
    return {
        "status": "ok",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name
        }
    }

@router.post("/google")
def google_auth(req: GoogleAuthRequest, db: Session = Depends(get_db)):
    clean_email = (req.email or "b-28168@student.usa.edu.pk").strip().lower()
    full_name = req.full_name.strip() if req.full_name else clean_email.split("@")[0]
    
    user = db.query(UserModel).filter(UserModel.email == clean_email).first()
    if not user:
        user = UserModel(
            id=str(uuid.uuid4()),
            email=clean_email,
            password_hash=hash_password("google_oauth_verified"),
            full_name=full_name
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        
    token = create_access_token(user.id, user.email, user.full_name)
    return {
        "status": "ok",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name
        }
    }

@router.get("/me")
def get_current_user(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authentication token.")
        
    token = authorization.split(" ")[1]
    payload = verify_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Token expired or invalid.")
        
    user = db.query(UserModel).filter(UserModel.id == payload["sub"]).first()
    if not user:
        raise HTTPException(status_code=404, detail="User account not found.")
        
    return {
        "status": "ok",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name
        }
    }
