from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path
from typing import List

# Import our database and models
from database import (
    db, 
    create_indexes,
    users_collection,
    beneficiaries_collection,
    projects_collection,
    applications_collection,
    documents_collection,
    progress_tracking_collection,
    financial_tracking_collection,
    audit_logs_collection,
    reports_collection
)
from models import (
    UserRole,
    ProjectCategory,
    ProjectStatus,
    VerificationStatus,
    WorkflowStatus,
    BeneficiaryStatus
)


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Create the main app without a prefix
app = FastAPI(
    title="PM-AJAY GIA Beneficiary Management System",
    description="AI-Powered system for managing PM-AJAY GIA beneficiaries, projects, and applications",
    version="1.0.0"
)

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Root endpoint
@api_router.get("/")
async def root():
    return {
        "message": "PM-AJAY GIA Beneficiary Management System API",
        "version": "1.0.0",
        "status": "active"
    }

# Health check endpoint
@api_router.get("/health")
async def health_check():
    """Check system health and database connectivity"""
    try:
        # Test database connection
        await db.command("ping")
        return {
            "status": "healthy",
            "database": "connected",
            "message": "System is operational"
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "database": "disconnected",
            "error": str(e)
        }

# Database schema info endpoint
@api_router.get("/schema-info")
async def get_schema_info():
    """Get information about database collections"""
    try:
        collections = await db.list_collection_names()
        
        stats = {}
        for collection_name in collections:
            count = await db[collection_name].count_documents({})
            stats[collection_name] = {
                "count": count
            }
        
        return {
            "database": os.environ.get('DB_NAME', 'pm_ajay_gia'),
            "collections": collections,
            "statistics": stats,
            "schema_version": "1.0.0"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching schema info: {str(e)}")

# Enums info endpoint (for frontend)
@api_router.get("/enums")
async def get_enums():
    """Get all enum values for dropdowns and validations"""
    return {
        "user_roles": [role.value for role in UserRole],
        "project_categories": [cat.value for cat in ProjectCategory],
        "project_statuses": [status.value for status in ProjectStatus],
        "verification_statuses": [status.value for status in VerificationStatus],
        "workflow_statuses": [status.value for status in WorkflowStatus],
        "beneficiary_statuses": [status.value for status in BeneficiaryStatus]
    }

# Roles and Permissions endpoints
@api_router.get("/roles")
async def get_all_roles():
    """Get all user roles with descriptions"""
    from roles_permissions import ROLE_DESCRIPTIONS, ROLE_HIERARCHY
    
    roles_info = []
    for role in UserRole:
        role_desc = ROLE_DESCRIPTIONS.get(role, {})
        roles_info.append({
            "role": role.value,
            "title": role_desc.get("title", ""),
            "description": role_desc.get("description", ""),
            "scope": role_desc.get("scope", ""),
            "hierarchy_level": ROLE_HIERARCHY.get(role, 0),
            "responsibilities": role_desc.get("responsibilities", []),
            "access_level": role_desc.get("access_level", "")
        })
    
    # Sort by hierarchy level (highest first)
    roles_info.sort(key=lambda x: x["hierarchy_level"], reverse=True)
    
    return {
        "roles": roles_info,
        "total_roles": len(roles_info)
    }

@api_router.get("/roles/{role}/permissions")
async def get_role_permissions(role: str):
    """Get all permissions for a specific role"""
    from roles_permissions import get_role_permissions, ROLE_DESCRIPTIONS
    
    try:
        user_role = UserRole(role)
    except ValueError:
        raise HTTPException(status_code=404, detail=f"Role '{role}' not found")
    
    permissions = get_role_permissions(user_role)
    role_desc = ROLE_DESCRIPTIONS.get(user_role, {})
    
    return {
        "role": role,
        "title": role_desc.get("title", ""),
        "permissions": permissions,
        "total_permissions": len(permissions),
        "scope": role_desc.get("scope", ""),
        "access_level": role_desc.get("access_level", "")
    }

@api_router.get("/permissions")
async def get_all_permissions():
    """Get all system permissions"""
    from roles_permissions import Permission, PERMISSION_GROUPS
    
    all_permissions = [perm.value for perm in Permission]
    
    return {
        "permissions": all_permissions,
        "total_permissions": len(all_permissions),
        "permission_groups": {
            group: [perm.value for perm in perms]
            for group, perms in PERMISSION_GROUPS.items()
        }
    }

@api_router.get("/role-hierarchy")
async def get_role_hierarchy():
    """Get role hierarchy information"""
    from roles_permissions import ROLE_HIERARCHY
    
    hierarchy = [
        {
            "role": role.value,
            "level": level,
            "rank": len(ROLE_HIERARCHY) - level + 1
        }
        for role, level in sorted(ROLE_HIERARCHY.items(), key=lambda x: x[1], reverse=True)
    ]
    
    return {
        "hierarchy": hierarchy,
        "description": "Higher level means more authority"
    }

# Import auth routes
from auth_routes import auth_router

# Import beneficiaries routes
from beneficiaries_routes import beneficiaries_router

# Import documents routes
from documents_routes import documents_router

# Import AI routes
from ai_routes import ai_router

# Import projects routes
from projects_routes import projects_router

# Import applications routes
from applications_routes import applications_router

# Import analytics routes
from analytics_routes import analytics_router

# Import reports routes
from reports_routes import reports_router

# Include auth router in api_router FIRST
api_router.include_router(auth_router)

# Include beneficiaries router
api_router.include_router(beneficiaries_router)

# Include documents router
api_router.include_router(documents_router)

# Include AI router
api_router.include_router(ai_router)

# Include projects router
api_router.include_router(projects_router)

# Include applications router
api_router.include_router(applications_router)

# Include analytics router
api_router.include_router(analytics_router)

# Include reports router
api_router.include_router(reports_router)

# Then include api_router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_db_client():
    """Initialize database indexes on startup"""
    try:
        logger.info("Creating database indexes...")
        await create_indexes()
        logger.info("Database indexes created successfully")
    except Exception as e:
        logger.error(f"Error creating indexes: {str(e)}")

@app.on_event("shutdown")
async def shutdown_db_client():
    """Close database connection on shutdown"""
    from database import client
    client.close()
    logger.info("Database connection closed")
