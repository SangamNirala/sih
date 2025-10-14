"""
Authentication and Authorization Utilities
JWT token handling, password hashing, and permission decorators
"""

from fastapi import Depends, HTTPException, status, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional, Callable
from passlib.context import CryptContext
from jose import JWTError, jwt
from datetime import datetime, timedelta, timezone
from functools import wraps
import os

from models import User, UserRole
from roles_permissions import has_permission, Permission, can_access_state, can_access_district

# =====================================================
# CONFIGURATION
# =====================================================

# JWT Configuration
SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "your-secret-key-change-this-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Security scheme
security = HTTPBearer()

# =====================================================
# PASSWORD UTILITIES
# =====================================================

def hash_password(password: str) -> str:
    """
    Hash a password using bcrypt
    
    Args:
        password: Plain text password
    
    Returns:
        str: Hashed password
    """
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verify a password against its hash
    
    Args:
        plain_password: Plain text password
        hashed_password: Hashed password from database
    
    Returns:
        bool: True if password matches, False otherwise
    """
    return pwd_context.verify(plain_password, hashed_password)

# =====================================================
# JWT TOKEN UTILITIES
# =====================================================

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """
    Create a JWT access token
    
    Args:
        data: Data to encode in token (user_id, role, etc.)
        expires_delta: Optional expiration time delta
    
    Returns:
        str: Encoded JWT token
    """
    to_encode = data.copy()
    
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str) -> dict:
    """
    Decode and verify a JWT token
    
    Args:
        token: JWT token string
    
    Returns:
        dict: Decoded token payload
    
    Raises:
        JWTError: If token is invalid or expired
    """
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

# =====================================================
# CURRENT USER DEPENDENCY
# =====================================================

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> dict:
    """
    Get current user from JWT token
    
    Args:
        credentials: HTTP authorization credentials with Bearer token
    
    Returns:
        dict: User information from token
    
    Raises:
        HTTPException: If token is invalid or missing
    """
    token = credentials.credentials
    
    try:
        payload = decode_access_token(token)
        user_id: str = payload.get("user_id")
        
        if user_id is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication credentials",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        return {
            "user_id": user_id,
            "email": payload.get("email"),
            "name": payload.get("name"),
            "role": payload.get("role"),
            "state": payload.get("state"),
            "district": payload.get("district"),
        }
    
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

# =====================================================
# ROLE-BASED ACCESS CONTROL DECORATORS
# =====================================================

def require_role(allowed_roles: list[UserRole]):
    """
    Decorator to require specific roles for an endpoint
    
    Args:
        allowed_roles: List of roles allowed to access the endpoint
    
    Usage:
        @app.get("/admin")
        @require_role([UserRole.CENTRAL_ADMIN])
        async def admin_endpoint(current_user: dict = Depends(get_current_user)):
            ...
    """
    def decorator(func: Callable):
        @wraps(func)
        async def wrapper(*args, current_user: dict = Depends(get_current_user), **kwargs):
            user_role = current_user.get("role")
            
            if user_role not in [role.value for role in allowed_roles]:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Access denied. Required roles: {[r.value for r in allowed_roles]}"
                )
            
            return await func(*args, current_user=current_user, **kwargs)
        
        return wrapper
    return decorator

def require_permission(required_permission: Permission):
    """
    Decorator to require specific permission for an endpoint
    
    Args:
        required_permission: Permission required to access the endpoint
    
    Usage:
        @app.post("/beneficiaries")
        @require_permission(Permission.CREATE_BENEFICIARY)
        async def create_beneficiary(current_user: dict = Depends(get_current_user)):
            ...
    """
    def decorator(func: Callable):
        @wraps(func)
        async def wrapper(*args, current_user: dict = Depends(get_current_user), **kwargs):
            user_role_str = current_user.get("role")
            
            try:
                user_role = UserRole(user_role_str)
            except ValueError:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Invalid user role"
                )
            
            if not has_permission(user_role, required_permission):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Access denied. Required permission: {required_permission.value}"
                )
            
            return await func(*args, current_user=current_user, **kwargs)
        
        return wrapper
    return decorator

# =====================================================
# GEOGRAPHIC ACCESS CONTROL
# =====================================================

def check_state_access(user: dict, target_state: str) -> bool:
    """
    Check if user has access to target state
    
    Args:
        user: Current user dict
        target_state: State to access
    
    Returns:
        bool: True if user has access
    
    Raises:
        HTTPException: If access is denied
    """
    user_role = UserRole(user.get("role"))
    user_state = user.get("state")
    
    if not can_access_state(user_role, user_state, target_state):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Access denied to state: {target_state}"
        )
    
    return True

def check_district_access(user: dict, target_state: str, target_district: str) -> bool:
    """
    Check if user has access to target district
    
    Args:
        user: Current user dict
        target_state: State to access
        target_district: District to access
    
    Returns:
        bool: True if user has access
    
    Raises:
        HTTPException: If access is denied
    """
    user_role = UserRole(user.get("role"))
    user_state = user.get("state")
    user_district = user.get("district")
    
    if not can_access_district(user_role, user_state, user_district, target_state, target_district):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Access denied to district: {target_district}, {target_state}"
        )
    
    return True

def check_beneficiary_access(user: dict, beneficiary_id: str, beneficiary_created_by: str) -> bool:
    """
    Check if user has access to specific beneficiary
    
    Args:
        user: Current user dict
        beneficiary_id: Beneficiary ID to access
        beneficiary_created_by: User ID who created the beneficiary
    
    Returns:
        bool: True if user has access
    
    Raises:
        HTTPException: If access is denied
    """
    user_role = UserRole(user.get("role"))
    user_id = user.get("user_id")
    
    # Central admin and state/district officers have full access
    if user_role in [UserRole.CENTRAL_ADMIN, UserRole.STATE_OFFICER, UserRole.DISTRICT_OFFICER]:
        return True
    
    # Field workers can only access beneficiaries they created
    if user_role == UserRole.FIELD_WORKER:
        if user_id != beneficiary_created_by:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Field workers can only access beneficiaries they registered"
            )
        return True
    
    # Beneficiaries can only access their own data
    if user_role == UserRole.BENEFICIARY:
        if user_id != beneficiary_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Beneficiaries can only access their own data"
            )
        return True
    
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Access denied to beneficiary data"
    )

# =====================================================
# QUERY FILTER HELPERS
# =====================================================

def get_geographic_filter(user: dict) -> dict:
    """
    Get MongoDB query filter based on user's geographic access
    
    Args:
        user: Current user dict
    
    Returns:
        dict: MongoDB query filter
    
    Usage:
        filter_query = get_geographic_filter(current_user)
        beneficiaries = await db.beneficiaries.find(filter_query).to_list()
    """
    user_role = UserRole(user.get("role"))
    
    # Central admin sees everything
    if user_role == UserRole.CENTRAL_ADMIN:
        return {}
    
    # State officer sees their state
    if user_role == UserRole.STATE_OFFICER:
        return {"state": user.get("state")}
    
    # District officer sees their district
    if user_role == UserRole.DISTRICT_OFFICER:
        return {
            "state": user.get("state"),
            "district": user.get("district")
        }
    
    # Field worker sees their own registrations
    if user_role == UserRole.FIELD_WORKER:
        return {
            "state": user.get("state"),
            "district": user.get("district"),
            "created_by": user.get("user_id")
        }
    
    # Beneficiary sees only their own data
    if user_role == UserRole.BENEFICIARY:
        return {"beneficiary_id": user.get("user_id")}
    
    # Default: return filter that matches nothing
    return {"_id": None}

# =====================================================
# AUDIT LOG HELPER
# =====================================================

async def log_action(
    user_id: str,
    action: str,
    entity_type: str,
    entity_id: str,
    ip_address: Optional[str] = None,
    details: Optional[dict] = None
):
    """
    Create an audit log entry
    
    Args:
        user_id: User performing the action
        action: Action performed (e.g., "CREATE_BENEFICIARY")
        entity_type: Type of entity (e.g., "beneficiary")
        entity_id: ID of the entity
        ip_address: User's IP address
        details: Additional details about the action
    """
    from database import audit_logs_collection
    from models import AuditLog
    
    log_entry = AuditLog(
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        ip_address=ip_address,
        details=details
    )
    
    await audit_logs_collection.insert_one(log_entry.dict())

# =====================================================
# HELPER FUNCTIONS FOR TOKEN GENERATION
# =====================================================

def generate_user_token(user: User) -> dict:
    """
    Generate access token and user info for response
    
    Args:
        user: User object from database
    
    Returns:
        dict: Token and user information
    """
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    token_data = {
        "user_id": user.user_id,
        "email": user.email,
        "name": user.name,
        "role": user.role.value,
        "state": user.state,
        "district": user.district,
    }
    
    access_token = create_access_token(
        data=token_data,
        expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,  # seconds
        "user": {
            "user_id": user.user_id,
            "name": user.name,
            "email": user.email,
            "role": user.role.value,
            "state": user.state,
            "district": user.district,
        }
    }
