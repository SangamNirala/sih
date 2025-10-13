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
    audit_logs_collection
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

# Include the router in the main app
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
