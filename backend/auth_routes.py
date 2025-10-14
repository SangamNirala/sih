"""
Authentication Routes
Login, Register, Token Refresh, and User Profile endpoints
"""

from fastapi import APIRouter, HTTPException, status, Depends, Body
from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime, timezone
import uuid

from auth_utils import (
    hash_password,
    verify_password,
    generate_user_token,
    get_current_user,
    create_access_token,
    log_action
)
from database import users_collection
from models import User, UserRole, UserCreate, UserResponse

# Create router
auth_router = APIRouter(prefix="/auth", tags=["Authentication"])


# =====================================================
# REQUEST/RESPONSE MODELS
# =====================================================

class LoginRequest(BaseModel):
    """Login request model"""
    email: EmailStr
    password: str = Field(..., min_length=6)
    
    model_config = {
        "json_schema_extra": {
            "examples": [{
                "email": "admin@pmajay.gov.in",
                "password": "SecurePass123"
            }]
        }
    }


class RegisterRequest(BaseModel):
    """Registration request model"""
    name: str = Field(..., min_length=2, max_length=200)
    email: EmailStr
    phone: str = Field(..., pattern=r'^\+?[1-9]\d{9,14}$')
    password: str = Field(..., min_length=6)
    role: UserRole
    state: Optional[str] = None
    district: Optional[str] = None
    
    model_config = {
        "json_schema_extra": {
            "examples": [{
                "name": "John Doe",
                "email": "john.doe@example.com",
                "phone": "+919876543210",
                "password": "SecurePass123",
                "role": "field_worker",
                "state": "Maharashtra",
                "district": "Mumbai"
            }]
        }
    }


class TokenRefreshRequest(BaseModel):
    """Token refresh request model"""
    refresh_token: Optional[str] = None
    
    model_config = {
        "json_schema_extra": {
            "examples": [{
                "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
            }]
        }
    }


class ChangePasswordRequest(BaseModel):
    """Change password request model"""
    old_password: str = Field(..., min_length=6)
    new_password: str = Field(..., min_length=6)
    
    model_config = {
        "json_schema_extra": {
            "examples": [{
                "old_password": "OldPass123",
                "new_password": "NewPass456"
            }]
        }
    }


# =====================================================
# AUTHENTICATION ENDPOINTS
# =====================================================

@auth_router.post("/register", status_code=status.HTTP_201_CREATED)
async def register_user(request: RegisterRequest):
    """
    Register a new user
    
    Creates a new user account with the provided information.
    Passwords are hashed using bcrypt before storage.
    
    **Validation:**
    - Email must be unique
    - Phone must be unique
    - State/district required for non-central_admin roles
    - Password must be at least 6 characters
    
    **Returns:**
    - User information
    - Access token
    - Token expiration time
    """
    # Check if email already exists
    existing_user = await users_collection.find_one({"email": request.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Check if phone already exists
    existing_phone = await users_collection.find_one({"phone": request.phone})
    if existing_phone:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Phone number already registered"
        )
    
    # Validate state/district requirements based on role
    if request.role != UserRole.CENTRAL_ADMIN:
        if not request.state:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"State is required for role: {request.role.value}"
            )
        
        if request.role in [UserRole.DISTRICT_OFFICER, UserRole.FIELD_WORKER] and not request.district:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"District is required for role: {request.role.value}"
            )
    
    # Hash password
    password_hash = hash_password(request.password)
    
    # Create user object
    user = User(
        user_id=str(uuid.uuid4()),
        name=request.name,
        email=request.email,
        phone=request.phone,
        role=request.role,
        state=request.state,
        district=request.district,
        password_hash=password_hash,
        created_at=datetime.now(timezone.utc),
        last_login=datetime.now(timezone.utc)
    )
    
    # Insert user into database
    try:
        await users_collection.insert_one(user.dict())
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create user: {str(e)}"
        )
    
    # Log registration action
    await log_action(
        user_id=user.user_id,
        action="USER_REGISTERED",
        entity_type="user",
        entity_id=user.user_id,
        details={"role": user.role.value, "email": user.email}
    )
    
    # Generate token
    token_response = generate_user_token(user)
    
    return {
        "message": "User registered successfully",
        **token_response
    }


@auth_router.post("/login")
async def login_user(request: LoginRequest):
    """
    Login user
    
    Authenticate user with email and password.
    Returns JWT access token for API authorization.
    
    **Authentication:**
    - Email must exist in the system
    - Password must match hashed password
    - Updates last_login timestamp
    
    **Returns:**
    - User information
    - Access token (valid for 24 hours)
    - Token type and expiration
    """
    # Find user by email
    user_data = await users_collection.find_one({"email": request.email})
    
    if not user_data:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Verify password
    if not verify_password(request.password, user_data.get("password_hash")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Convert to User model
    user = User(**user_data)
    
    # Update last login
    await users_collection.update_one(
        {"user_id": user.user_id},
        {"$set": {"last_login": datetime.now(timezone.utc)}}
    )
    
    # Log login action
    await log_action(
        user_id=user.user_id,
        action="USER_LOGIN",
        entity_type="user",
        entity_id=user.user_id,
        details={"email": user.email}
    )
    
    # Generate token
    token_response = generate_user_token(user)
    
    return {
        "message": "Login successful",
        **token_response
    }


@auth_router.post("/refresh")
async def refresh_token(current_user: dict = Depends(get_current_user)):
    """
    Refresh access token
    
    Get a new access token using the current valid token.
    Useful for extending session without requiring login again.
    
    **Authentication Required:**
    - Must provide valid Bearer token in Authorization header
    
    **Returns:**
    - New access token with extended expiration
    """
    # Generate new token with same user data
    from datetime import timedelta
    from auth_utils import ACCESS_TOKEN_EXPIRE_MINUTES
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    token_data = {
        "user_id": current_user["user_id"],
        "email": current_user["email"],
        "name": current_user["name"],
        "role": current_user["role"],
        "state": current_user["state"],
        "district": current_user["district"],
    }
    
    access_token = create_access_token(
        data=token_data,
        expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "message": "Token refreshed successfully"
    }


@auth_router.get("/me")
async def get_current_user_profile(current_user: dict = Depends(get_current_user)):
    """
    Get current user profile
    
    Retrieve complete profile information for the authenticated user.
    
    **Authentication Required:**
    - Must provide valid Bearer token in Authorization header
    
    **Returns:**
    - Complete user profile from database
    """
    # Get user from database
    user_data = await users_collection.find_one({"user_id": current_user["user_id"]})
    
    if not user_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Remove password hash from response
    user_data.pop("password_hash", None)
    user_data.pop("_id", None)
    
    return {
        "user": user_data,
        "authenticated": True
    }


@auth_router.post("/change-password")
async def change_password(
    request: ChangePasswordRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Change user password
    
    Allow authenticated users to change their password.
    
    **Authentication Required:**
    - Must provide valid Bearer token in Authorization header
    
    **Validation:**
    - Old password must match current password
    - New password must be at least 6 characters
    
    **Returns:**
    - Success message
    """
    # Get user from database
    user_data = await users_collection.find_one({"user_id": current_user["user_id"]})
    
    if not user_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Verify old password
    if not verify_password(request.old_password, user_data.get("password_hash")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect old password"
        )
    
    # Hash new password
    new_password_hash = hash_password(request.new_password)
    
    # Update password
    await users_collection.update_one(
        {"user_id": current_user["user_id"]},
        {"$set": {"password_hash": new_password_hash}}
    )
    
    # Log password change
    await log_action(
        user_id=current_user["user_id"],
        action="PASSWORD_CHANGED",
        entity_type="user",
        entity_id=current_user["user_id"],
        details={"email": current_user["email"]}
    )
    
    return {
        "message": "Password changed successfully"
    }


@auth_router.post("/logout")
async def logout_user(current_user: dict = Depends(get_current_user)):
    """
    Logout user
    
    Log the logout action (token invalidation handled client-side).
    
    **Authentication Required:**
    - Must provide valid Bearer token in Authorization header
    
    **Note:**
    - JWT tokens cannot be invalidated server-side
    - Client should discard the token
    - This endpoint logs the logout action for audit trail
    
    **Returns:**
    - Success message
    """
    # Log logout action
    await log_action(
        user_id=current_user["user_id"],
        action="USER_LOGOUT",
        entity_type="user",
        entity_id=current_user["user_id"],
        details={"email": current_user["email"]}
    )
    
    return {
        "message": "Logout successful. Please discard your token."
    }


# =====================================================
# USER MANAGEMENT ENDPOINTS (ADMIN)
# =====================================================

@auth_router.get("/users")
async def list_users(
    current_user: dict = Depends(get_current_user),
    role: Optional[str] = None,
    state: Optional[str] = None,
    district: Optional[str] = None,
    skip: int = 0,
    limit: int = 50
):
    """
    List users (Admin only)
    
    Get list of all users with optional filters.
    
    **Authentication Required:**
    - Role: central_admin, state_officer, or district_officer
    
    **Query Parameters:**
    - role: Filter by user role
    - state: Filter by state
    - district: Filter by district
    - skip: Number of records to skip (pagination)
    - limit: Maximum records to return (max 100)
    
    **Returns:**
    - List of users (without password hashes)
    - Total count
    """
    # Check if user has admin privileges
    user_role = UserRole(current_user["role"])
    if user_role not in [UserRole.CENTRAL_ADMIN, UserRole.STATE_OFFICER, UserRole.DISTRICT_OFFICER]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Admin privileges required."
        )
    
    # Build query filter
    query = {}
    
    if role:
        query["role"] = role
    
    # Geographic filtering based on user's access
    if user_role == UserRole.STATE_OFFICER:
        query["state"] = current_user["state"]
    elif user_role == UserRole.DISTRICT_OFFICER:
        query["state"] = current_user["state"]
        query["district"] = current_user["district"]
    
    # Apply additional filters if provided
    if state and user_role == UserRole.CENTRAL_ADMIN:
        query["state"] = state
    
    if district:
        query["district"] = district
    
    # Limit max results
    limit = min(limit, 100)
    
    # Get users
    cursor = users_collection.find(query).skip(skip).limit(limit)
    users = await cursor.to_list(length=limit)
    
    # Remove password hashes
    for user in users:
        user.pop("password_hash", None)
        user.pop("_id", None)
    
    # Get total count
    total = await users_collection.count_documents(query)
    
    return {
        "users": users,
        "total": total,
        "skip": skip,
        "limit": limit
    }


@auth_router.get("/users/{user_id}")
async def get_user_by_id(
    user_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Get user by ID (Admin only)
    
    Retrieve detailed information about a specific user.
    
    **Authentication Required:**
    - Role: central_admin, state_officer, or district_officer
    
    **Returns:**
    - User information (without password hash)
    """
    # Check if user has admin privileges
    user_role = UserRole(current_user["role"])
    if user_role not in [UserRole.CENTRAL_ADMIN, UserRole.STATE_OFFICER, UserRole.DISTRICT_OFFICER]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Admin privileges required."
        )
    
    # Get user
    user_data = await users_collection.find_one({"user_id": user_id})
    
    if not user_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Check geographic access
    if user_role == UserRole.STATE_OFFICER:
        if user_data.get("state") != current_user["state"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied to user from different state"
            )
    elif user_role == UserRole.DISTRICT_OFFICER:
        if user_data.get("state") != current_user["state"] or user_data.get("district") != current_user["district"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied to user from different district"
            )
    
    # Remove password hash
    user_data.pop("password_hash", None)
    user_data.pop("_id", None)
    
    return {
        "user": user_data
    }
