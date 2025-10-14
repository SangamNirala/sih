"""
Role-Based Access Control (RBAC) System
Defines role hierarchy, permissions, and access control for PM-AJAY GIA system
"""

from enum import Enum
from typing import List, Dict, Set, Optional
from models import UserRole

# =====================================================
# PERMISSION DEFINITIONS
# =====================================================

class Permission(str, Enum):
    """System-wide permissions"""
    
    # User Management
    CREATE_USER = "create_user"
    VIEW_USER = "view_user"
    UPDATE_USER = "update_user"
    DELETE_USER = "delete_user"
    VIEW_ALL_USERS = "view_all_users"
    
    # Beneficiary Management
    CREATE_BENEFICIARY = "create_beneficiary"
    VIEW_BENEFICIARY = "view_beneficiary"
    UPDATE_BENEFICIARY = "update_beneficiary"
    DELETE_BENEFICIARY = "delete_beneficiary"
    VERIFY_BENEFICIARY = "verify_beneficiary"
    VIEW_ALL_BENEFICIARIES = "view_all_beneficiaries"
    VIEW_STATE_BENEFICIARIES = "view_state_beneficiaries"
    VIEW_DISTRICT_BENEFICIARIES = "view_district_beneficiaries"
    
    # Project Management
    CREATE_PROJECT = "create_project"
    VIEW_PROJECT = "view_project"
    UPDATE_PROJECT = "update_project"
    DELETE_PROJECT = "delete_project"
    VIEW_ALL_PROJECTS = "view_all_projects"
    VIEW_STATE_PROJECTS = "view_state_projects"
    VIEW_DISTRICT_PROJECTS = "view_district_projects"
    
    # Application Management
    SUBMIT_APPLICATION = "submit_application"
    VIEW_APPLICATION = "view_application"
    UPDATE_APPLICATION = "update_application"
    AI_SCREEN_APPLICATION = "ai_screen_application"
    FIELD_VERIFY_APPLICATION = "field_verify_application"
    DISTRICT_APPROVE_APPLICATION = "district_approve_application"
    STATE_APPROVE_APPLICATION = "state_approve_application"
    REJECT_APPLICATION = "reject_application"
    VIEW_ALL_APPLICATIONS = "view_all_applications"
    VIEW_STATE_APPLICATIONS = "view_state_applications"
    VIEW_DISTRICT_APPLICATIONS = "view_district_applications"
    
    # Document Management
    UPLOAD_DOCUMENT = "upload_document"
    VIEW_DOCUMENT = "view_document"
    DELETE_DOCUMENT = "delete_document"
    VERIFY_DOCUMENT = "verify_document"
    AI_VERIFY_DOCUMENT = "ai_verify_document"
    
    # Progress Tracking
    CREATE_PROGRESS = "create_progress"
    VIEW_PROGRESS = "view_progress"
    UPDATE_PROGRESS = "update_progress"
    VIEW_ALL_PROGRESS = "view_all_progress"
    
    # Financial Management
    CREATE_TRANSACTION = "create_transaction"
    VIEW_TRANSACTION = "view_transaction"
    UPDATE_TRANSACTION = "update_transaction"
    APPROVE_TRANSACTION = "approve_transaction"
    VIEW_ALL_TRANSACTIONS = "view_all_transactions"
    VIEW_STATE_TRANSACTIONS = "view_state_transactions"
    
    # Reporting & Analytics
    VIEW_NATIONAL_ANALYTICS = "view_national_analytics"
    VIEW_STATE_ANALYTICS = "view_state_analytics"
    VIEW_DISTRICT_ANALYTICS = "view_district_analytics"
    GENERATE_REPORTS = "generate_reports"
    EXPORT_DATA = "export_data"
    
    # Audit Logs
    VIEW_AUDIT_LOGS = "view_audit_logs"
    VIEW_ALL_AUDIT_LOGS = "view_all_audit_logs"
    
    # AI Features
    RUN_AI_ELIGIBILITY = "run_ai_eligibility"
    RUN_AI_VERIFICATION = "run_ai_verification"
    RUN_AI_FRAUD_DETECTION = "run_ai_fraud_detection"
    RUN_AI_PREDICTION = "run_ai_prediction"
    RUN_AI_QUERY = "run_ai_query"
    
    # System Administration
    MANAGE_SYSTEM = "manage_system"
    VIEW_SYSTEM_HEALTH = "view_system_health"
    CONFIGURE_SYSTEM = "configure_system"

# =====================================================
# ROLE PERMISSIONS MAPPING
# =====================================================

ROLE_PERMISSIONS: Dict[UserRole, Set[Permission]] = {
    
    # -------------------------------------------------
    # CENTRAL ADMIN - Full System Access
    # -------------------------------------------------
    UserRole.CENTRAL_ADMIN: {
        # User Management
        Permission.CREATE_USER,
        Permission.VIEW_USER,
        Permission.UPDATE_USER,
        Permission.DELETE_USER,
        Permission.VIEW_ALL_USERS,
        
        # Beneficiary Management (All levels)
        Permission.CREATE_BENEFICIARY,
        Permission.VIEW_BENEFICIARY,
        Permission.UPDATE_BENEFICIARY,
        Permission.DELETE_BENEFICIARY,
        Permission.VERIFY_BENEFICIARY,
        Permission.VIEW_ALL_BENEFICIARIES,
        
        # Project Management (All levels)
        Permission.CREATE_PROJECT,
        Permission.VIEW_PROJECT,
        Permission.UPDATE_PROJECT,
        Permission.DELETE_PROJECT,
        Permission.VIEW_ALL_PROJECTS,
        
        # Application Management (All levels)
        Permission.SUBMIT_APPLICATION,
        Permission.VIEW_APPLICATION,
        Permission.UPDATE_APPLICATION,
        Permission.AI_SCREEN_APPLICATION,
        Permission.FIELD_VERIFY_APPLICATION,
        Permission.DISTRICT_APPROVE_APPLICATION,
        Permission.STATE_APPROVE_APPLICATION,
        Permission.REJECT_APPLICATION,
        Permission.VIEW_ALL_APPLICATIONS,
        
        # Document Management
        Permission.UPLOAD_DOCUMENT,
        Permission.VIEW_DOCUMENT,
        Permission.DELETE_DOCUMENT,
        Permission.VERIFY_DOCUMENT,
        Permission.AI_VERIFY_DOCUMENT,
        
        # Progress Tracking
        Permission.CREATE_PROGRESS,
        Permission.VIEW_PROGRESS,
        Permission.UPDATE_PROGRESS,
        Permission.VIEW_ALL_PROGRESS,
        
        # Financial Management (All levels)
        Permission.CREATE_TRANSACTION,
        Permission.VIEW_TRANSACTION,
        Permission.UPDATE_TRANSACTION,
        Permission.APPROVE_TRANSACTION,
        Permission.VIEW_ALL_TRANSACTIONS,
        
        # Reporting & Analytics (National level)
        Permission.VIEW_NATIONAL_ANALYTICS,
        Permission.VIEW_STATE_ANALYTICS,
        Permission.VIEW_DISTRICT_ANALYTICS,
        Permission.GENERATE_REPORTS,
        Permission.EXPORT_DATA,
        
        # Audit Logs
        Permission.VIEW_AUDIT_LOGS,
        Permission.VIEW_ALL_AUDIT_LOGS,
        
        # AI Features
        Permission.RUN_AI_ELIGIBILITY,
        Permission.RUN_AI_VERIFICATION,
        Permission.RUN_AI_FRAUD_DETECTION,
        Permission.RUN_AI_PREDICTION,
        Permission.RUN_AI_QUERY,
        
        # System Administration
        Permission.MANAGE_SYSTEM,
        Permission.VIEW_SYSTEM_HEALTH,
        Permission.CONFIGURE_SYSTEM,
    },
    
    # -------------------------------------------------
    # STATE OFFICER - State-level Monitoring & Approvals
    # -------------------------------------------------
    UserRole.STATE_OFFICER: {
        # User Management (Limited)
        Permission.VIEW_USER,
        
        # Beneficiary Management (State level)
        Permission.VIEW_BENEFICIARY,
        Permission.UPDATE_BENEFICIARY,
        Permission.VERIFY_BENEFICIARY,
        Permission.VIEW_STATE_BENEFICIARIES,
        
        # Project Management (State level)
        Permission.CREATE_PROJECT,
        Permission.VIEW_PROJECT,
        Permission.UPDATE_PROJECT,
        Permission.VIEW_STATE_PROJECTS,
        
        # Application Management (State level)
        Permission.VIEW_APPLICATION,
        Permission.UPDATE_APPLICATION,
        Permission.STATE_APPROVE_APPLICATION,
        Permission.REJECT_APPLICATION,
        Permission.VIEW_STATE_APPLICATIONS,
        
        # Document Management
        Permission.VIEW_DOCUMENT,
        Permission.VERIFY_DOCUMENT,
        Permission.AI_VERIFY_DOCUMENT,
        
        # Progress Tracking (State level)
        Permission.VIEW_PROGRESS,
        Permission.UPDATE_PROGRESS,
        
        # Financial Management (State level)
        Permission.VIEW_TRANSACTION,
        Permission.APPROVE_TRANSACTION,
        Permission.VIEW_STATE_TRANSACTIONS,
        
        # Reporting & Analytics (State level)
        Permission.VIEW_STATE_ANALYTICS,
        Permission.VIEW_DISTRICT_ANALYTICS,
        Permission.GENERATE_REPORTS,
        Permission.EXPORT_DATA,
        
        # Audit Logs
        Permission.VIEW_AUDIT_LOGS,
        
        # AI Features
        Permission.RUN_AI_ELIGIBILITY,
        Permission.RUN_AI_VERIFICATION,
        Permission.RUN_AI_FRAUD_DETECTION,
        Permission.RUN_AI_PREDICTION,
        Permission.RUN_AI_QUERY,
        
        # System
        Permission.VIEW_SYSTEM_HEALTH,
    },
    
    # -------------------------------------------------
    # DISTRICT OFFICER - District Management & Reviews
    # -------------------------------------------------
    UserRole.DISTRICT_OFFICER: {
        # User Management (View only)
        Permission.VIEW_USER,
        
        # Beneficiary Management (District level)
        Permission.VIEW_BENEFICIARY,
        Permission.UPDATE_BENEFICIARY,
        Permission.VERIFY_BENEFICIARY,
        Permission.VIEW_DISTRICT_BENEFICIARIES,
        
        # Project Management (District level)
        Permission.VIEW_PROJECT,
        Permission.UPDATE_PROJECT,
        Permission.VIEW_DISTRICT_PROJECTS,
        
        # Application Management (District level)
        Permission.VIEW_APPLICATION,
        Permission.UPDATE_APPLICATION,
        Permission.DISTRICT_APPROVE_APPLICATION,
        Permission.REJECT_APPLICATION,
        Permission.VIEW_DISTRICT_APPLICATIONS,
        
        # Document Management
        Permission.VIEW_DOCUMENT,
        Permission.VERIFY_DOCUMENT,
        
        # Progress Tracking (District level)
        Permission.VIEW_PROGRESS,
        Permission.UPDATE_PROGRESS,
        
        # Financial Management (View only)
        Permission.VIEW_TRANSACTION,
        
        # Reporting & Analytics (District level)
        Permission.VIEW_DISTRICT_ANALYTICS,
        Permission.GENERATE_REPORTS,
        Permission.EXPORT_DATA,
        
        # Audit Logs
        Permission.VIEW_AUDIT_LOGS,
        
        # AI Features
        Permission.RUN_AI_ELIGIBILITY,
        Permission.RUN_AI_VERIFICATION,
        Permission.RUN_AI_FRAUD_DETECTION,
        Permission.RUN_AI_QUERY,
        
        # System
        Permission.VIEW_SYSTEM_HEALTH,
    },
    
    # -------------------------------------------------
    # FIELD WORKER - Ground-level Registration & Verification
    # -------------------------------------------------
    UserRole.FIELD_WORKER: {
        # Beneficiary Management (Create & View)
        Permission.CREATE_BENEFICIARY,
        Permission.VIEW_BENEFICIARY,
        Permission.UPDATE_BENEFICIARY,
        
        # Project Management (View only)
        Permission.VIEW_PROJECT,
        
        # Application Management (Field verification)
        Permission.SUBMIT_APPLICATION,
        Permission.VIEW_APPLICATION,
        Permission.FIELD_VERIFY_APPLICATION,
        
        # Document Management
        Permission.UPLOAD_DOCUMENT,
        Permission.VIEW_DOCUMENT,
        
        # Progress Tracking (View & Update)
        Permission.VIEW_PROGRESS,
        Permission.UPDATE_PROGRESS,
        
        # AI Features (Limited)
        Permission.RUN_AI_ELIGIBILITY,
        Permission.RUN_AI_VERIFICATION,
        
        # System
        Permission.VIEW_SYSTEM_HEALTH,
    },
    
    # -------------------------------------------------
    # BENEFICIARY - Self-service Portal
    # -------------------------------------------------
    UserRole.BENEFICIARY: {
        # View own information only
        Permission.VIEW_BENEFICIARY,  # Own data only
        Permission.VIEW_PROJECT,  # Available projects
        
        # Application Management (Own applications)
        Permission.SUBMIT_APPLICATION,
        Permission.VIEW_APPLICATION,  # Own applications only
        
        # Document Management (Own documents)
        Permission.UPLOAD_DOCUMENT,
        Permission.VIEW_DOCUMENT,  # Own documents only
        
        # Progress Tracking (Own progress)
        Permission.VIEW_PROGRESS,  # Own progress only
        
        # View own transactions
        Permission.VIEW_TRANSACTION,  # Own transactions only
    },
}

# =====================================================
# ROLE HIERARCHY
# =====================================================

ROLE_HIERARCHY: Dict[UserRole, int] = {
    UserRole.CENTRAL_ADMIN: 5,      # Highest authority
    UserRole.STATE_OFFICER: 4,
    UserRole.DISTRICT_OFFICER: 3,
    UserRole.FIELD_WORKER: 2,
    UserRole.BENEFICIARY: 1,        # Lowest authority
}

# =====================================================
# ROLE DESCRIPTIONS
# =====================================================

ROLE_DESCRIPTIONS: Dict[UserRole, Dict[str, str]] = {
    UserRole.CENTRAL_ADMIN: {
        "title": "Central Administrator",
        "description": "Full system access with national-level oversight",
        "scope": "National",
        "responsibilities": [
            "System configuration and administration",
            "User management across all levels",
            "National-level analytics and reporting",
            "Final oversight and audit",
            "AI system management",
            "Budget allocation and monitoring"
        ],
        "access_level": "All states, districts, and data"
    },
    
    UserRole.STATE_OFFICER: {
        "title": "State Officer",
        "description": "State-level monitoring, approvals, and reporting",
        "scope": "State-level",
        "responsibilities": [
            "State-level project creation and management",
            "Final application approvals for state",
            "State budget management",
            "State-level analytics and reports",
            "Monitor district performance",
            "AI-powered decision support"
        ],
        "access_level": "Assigned state and all its districts"
    },
    
    UserRole.DISTRICT_OFFICER: {
        "title": "District Officer",
        "description": "District management and application reviews",
        "scope": "District-level",
        "responsibilities": [
            "Review and approve applications",
            "District project management",
            "Monitor field workers",
            "Verify beneficiary information",
            "District-level reporting",
            "Coordinate with state officers"
        ],
        "access_level": "Assigned district only"
    },
    
    UserRole.FIELD_WORKER: {
        "title": "Field Worker",
        "description": "Ground-level beneficiary registration and verification",
        "scope": "Field-level",
        "responsibilities": [
            "Register new beneficiaries",
            "Upload beneficiary documents",
            "Field verification of applications",
            "Update beneficiary progress",
            "Ground-level data collection",
            "Mobile app usage"
        ],
        "access_level": "Own registered beneficiaries and assigned area"
    },
    
    UserRole.BENEFICIARY: {
        "title": "Beneficiary",
        "description": "Self-service portal for SC beneficiaries",
        "scope": "Personal",
        "responsibilities": [
            "View application status",
            "Upload required documents",
            "Track project enrollment",
            "View progress and outcomes",
            "Update personal information",
            "Receive notifications"
        ],
        "access_level": "Own data only"
    }
}

# =====================================================
# PERMISSION CHECKER FUNCTIONS
# =====================================================

def has_permission(user_role: UserRole, permission: Permission) -> bool:
    """
    Check if a role has a specific permission
    
    Args:
        user_role: User's role
        permission: Permission to check
    
    Returns:
        bool: True if role has permission, False otherwise
    """
    return permission in ROLE_PERMISSIONS.get(user_role, set())

def has_any_permission(user_role: UserRole, permissions: List[Permission]) -> bool:
    """
    Check if a role has any of the specified permissions
    
    Args:
        user_role: User's role
        permissions: List of permissions to check
    
    Returns:
        bool: True if role has at least one permission, False otherwise
    """
    user_permissions = ROLE_PERMISSIONS.get(user_role, set())
    return any(perm in user_permissions for perm in permissions)

def has_all_permissions(user_role: UserRole, permissions: List[Permission]) -> bool:
    """
    Check if a role has all of the specified permissions
    
    Args:
        user_role: User's role
        permissions: List of permissions to check
    
    Returns:
        bool: True if role has all permissions, False otherwise
    """
    user_permissions = ROLE_PERMISSIONS.get(user_role, set())
    return all(perm in user_permissions for perm in permissions)

def get_role_permissions(user_role: UserRole) -> List[str]:
    """
    Get all permissions for a role
    
    Args:
        user_role: User's role
    
    Returns:
        List[str]: List of permission names
    """
    return [perm.value for perm in ROLE_PERMISSIONS.get(user_role, set())]

def is_higher_role(role1: UserRole, role2: UserRole) -> bool:
    """
    Check if role1 has higher authority than role2
    
    Args:
        role1: First role
        role2: Second role
    
    Returns:
        bool: True if role1 is higher than role2
    """
    return ROLE_HIERARCHY.get(role1, 0) > ROLE_HIERARCHY.get(role2, 0)

def can_access_state(user_role: UserRole, user_state: Optional[str], target_state: str) -> bool:
    """
    Check if user can access data from target state
    
    Args:
        user_role: User's role
        user_state: User's assigned state
        target_state: Target state to access
    
    Returns:
        bool: True if user can access the state
    """
    # Central admin can access all states
    if user_role == UserRole.CENTRAL_ADMIN:
        return True
    
    # State and district officers can only access their own state
    if user_role in [UserRole.STATE_OFFICER, UserRole.DISTRICT_OFFICER]:
        return user_state == target_state
    
    # Field workers and beneficiaries are state-restricted
    if user_role in [UserRole.FIELD_WORKER, UserRole.BENEFICIARY]:
        return user_state == target_state
    
    return False

def can_access_district(
    user_role: UserRole, 
    user_state: Optional[str], 
    user_district: Optional[str],
    target_state: str, 
    target_district: str
) -> bool:
    """
    Check if user can access data from target district
    
    Args:
        user_role: User's role
        user_state: User's assigned state
        user_district: User's assigned district
        target_state: Target state to access
        target_district: Target district to access
    
    Returns:
        bool: True if user can access the district
    """
    # Central admin can access all districts
    if user_role == UserRole.CENTRAL_ADMIN:
        return True
    
    # State officer can access all districts in their state
    if user_role == UserRole.STATE_OFFICER:
        return user_state == target_state
    
    # District officer can only access their own district
    if user_role == UserRole.DISTRICT_OFFICER:
        return user_state == target_state and user_district == target_district
    
    # Field workers and beneficiaries are district-restricted
    if user_role in [UserRole.FIELD_WORKER, UserRole.BENEFICIARY]:
        return user_state == target_state and user_district == target_district
    
    return False

def get_accessible_scopes(user_role: UserRole, user_state: Optional[str], user_district: Optional[str]) -> Dict:
    """
    Get the geographic scope accessible to a user
    
    Args:
        user_role: User's role
        user_state: User's assigned state
        user_district: User's assigned district
    
    Returns:
        Dict with scope information
    """
    if user_role == UserRole.CENTRAL_ADMIN:
        return {
            "level": "national",
            "states": "all",
            "districts": "all",
            "description": "Full national access"
        }
    
    if user_role == UserRole.STATE_OFFICER:
        return {
            "level": "state",
            "states": [user_state] if user_state else [],
            "districts": "all_in_state",
            "description": f"All districts in {user_state}"
        }
    
    if user_role == UserRole.DISTRICT_OFFICER:
        return {
            "level": "district",
            "states": [user_state] if user_state else [],
            "districts": [user_district] if user_district else [],
            "description": f"{user_district}, {user_state}"
        }
    
    if user_role == UserRole.FIELD_WORKER:
        return {
            "level": "field",
            "states": [user_state] if user_state else [],
            "districts": [user_district] if user_district else [],
            "description": f"Field area in {user_district}, {user_state}",
            "note": "Can only access own registered beneficiaries"
        }
    
    if user_role == UserRole.BENEFICIARY:
        return {
            "level": "personal",
            "states": [],
            "districts": [],
            "description": "Own data only"
        }
    
    return {
        "level": "none",
        "states": [],
        "districts": [],
        "description": "No access"
    }

# =====================================================
# PERMISSION GROUPS (for easier management)
# =====================================================

PERMISSION_GROUPS = {
    "user_management": [
        Permission.CREATE_USER,
        Permission.VIEW_USER,
        Permission.UPDATE_USER,
        Permission.DELETE_USER,
    ],
    
    "beneficiary_management": [
        Permission.CREATE_BENEFICIARY,
        Permission.VIEW_BENEFICIARY,
        Permission.UPDATE_BENEFICIARY,
        Permission.DELETE_BENEFICIARY,
        Permission.VERIFY_BENEFICIARY,
    ],
    
    "project_management": [
        Permission.CREATE_PROJECT,
        Permission.VIEW_PROJECT,
        Permission.UPDATE_PROJECT,
        Permission.DELETE_PROJECT,
    ],
    
    "application_workflow": [
        Permission.SUBMIT_APPLICATION,
        Permission.AI_SCREEN_APPLICATION,
        Permission.FIELD_VERIFY_APPLICATION,
        Permission.DISTRICT_APPROVE_APPLICATION,
        Permission.STATE_APPROVE_APPLICATION,
        Permission.REJECT_APPLICATION,
    ],
    
    "document_management": [
        Permission.UPLOAD_DOCUMENT,
        Permission.VIEW_DOCUMENT,
        Permission.DELETE_DOCUMENT,
        Permission.VERIFY_DOCUMENT,
    ],
    
    "ai_features": [
        Permission.RUN_AI_ELIGIBILITY,
        Permission.RUN_AI_VERIFICATION,
        Permission.RUN_AI_FRAUD_DETECTION,
        Permission.RUN_AI_PREDICTION,
        Permission.RUN_AI_QUERY,
    ],
    
    "analytics": [
        Permission.VIEW_NATIONAL_ANALYTICS,
        Permission.VIEW_STATE_ANALYTICS,
        Permission.VIEW_DISTRICT_ANALYTICS,
    ],
    
    "financial": [
        Permission.CREATE_TRANSACTION,
        Permission.VIEW_TRANSACTION,
        Permission.APPROVE_TRANSACTION,
    ],
}

def has_permission_group(user_role: UserRole, group_name: str) -> bool:
    """
    Check if role has all permissions in a group
    
    Args:
        user_role: User's role
        group_name: Name of permission group
    
    Returns:
        bool: True if role has all permissions in group
    """
    permissions = PERMISSION_GROUPS.get(group_name, [])
    return has_all_permissions(user_role, permissions)
