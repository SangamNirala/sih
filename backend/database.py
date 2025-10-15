from motor.motor_asyncio import AsyncIOMotorClient
from typing import Optional, List, Dict, Any
import os
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'pm_ajay_gia')]

# =====================================================
# DATABASE COLLECTIONS
# =====================================================

# Collection references
users_collection = db.users
beneficiaries_collection = db.beneficiaries
projects_collection = db.projects
applications_collection = db.applications
documents_collection = db.documents
progress_tracking_collection = db.progress_tracking
financial_tracking_collection = db.financial_tracking
audit_logs_collection = db.audit_logs
reports_collection = db.reports

# =====================================================
# DATABASE HELPER FUNCTIONS
# =====================================================

async def create_indexes():
    """
    Create indexes for better query performance
    Call this function on application startup
    """
    # Users indexes
    await users_collection.create_index("email", unique=True)
    await users_collection.create_index("user_id", unique=True)
    await users_collection.create_index("role")
    await users_collection.create_index([("state", 1), ("district", 1)])
    
    # Beneficiaries indexes
    await beneficiaries_collection.create_index("beneficiary_id", unique=True)
    await beneficiaries_collection.create_index("personal_info.phone")
    await beneficiaries_collection.create_index("sc_category_details.certificate_number")
    await beneficiaries_collection.create_index("verification_status")
    await beneficiaries_collection.create_index([("state", 1), ("district", 1)])
    await beneficiaries_collection.create_index("ai_eligibility_score")
    await beneficiaries_collection.create_index("status")
    
    # Projects indexes
    await projects_collection.create_index("project_id", unique=True)
    await projects_collection.create_index("state")
    await projects_collection.create_index("district")
    await projects_collection.create_index("category")
    await projects_collection.create_index("status")
    await projects_collection.create_index("created_at")
    await projects_collection.create_index([("state", 1), ("district", 1)])
    await projects_collection.create_index("start_date")
    await projects_collection.create_index("end_date")
    
    # Applications indexes
    await applications_collection.create_index("application_id", unique=True)
    await applications_collection.create_index("beneficiary_id")
    await applications_collection.create_index("project_id")
    await applications_collection.create_index("workflow_status")
    await applications_collection.create_index("beneficiary_state")
    await applications_collection.create_index("beneficiary_district")
    await applications_collection.create_index([("submitted_at", -1)])
    
    # Documents indexes
    await documents_collection.create_index("document_id", unique=True)
    await documents_collection.create_index("beneficiary_id")
    await documents_collection.create_index("document_type")
    await documents_collection.create_index("ai_verification_status")
    
    # Progress Tracking indexes
    await progress_tracking_collection.create_index("tracking_id", unique=True)
    await progress_tracking_collection.create_index("beneficiary_id")
    await progress_tracking_collection.create_index("project_id")
    await progress_tracking_collection.create_index([("beneficiary_id", 1), ("project_id", 1)])
    
    # Financial Tracking indexes
    await financial_tracking_collection.create_index("transaction_id", unique=True)
    await financial_tracking_collection.create_index("project_id")
    await financial_tracking_collection.create_index("beneficiary_id")
    await financial_tracking_collection.create_index("transaction_type")
    await financial_tracking_collection.create_index("date")
    
    # Audit Logs indexes
    await audit_logs_collection.create_index("log_id", unique=True)
    await audit_logs_collection.create_index("user_id")
    await audit_logs_collection.create_index("entity_type")
    await audit_logs_collection.create_index("entity_id")
    await audit_logs_collection.create_index("timestamp")
    await audit_logs_collection.create_index("action")
    
    # Reports indexes
    await reports_collection.create_index("report_id", unique=True)
    await reports_collection.create_index("generated_by")
    await reports_collection.create_index("report_type")
    await reports_collection.create_index("created_at")

async def get_database():
    """Get database instance"""
    return db

async def close_database_connection():
    """Close database connection"""
    client.close()

# =====================================================
# GENERIC CRUD OPERATIONS
# =====================================================

async def insert_document(collection_name: str, document: Dict[str, Any]) -> str:
    """
    Insert a document into a collection
    Returns the document ID
    """
    collection = db[collection_name]
    result = await collection.insert_one(document)
    return str(result.inserted_id)

async def find_one(collection_name: str, query: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """
    Find one document matching the query
    """
    collection = db[collection_name]
    return await collection.find_one(query, {'_id': 0})

async def find_many(
    collection_name: str,
    query: Dict[str, Any] = {},
    limit: int = 100,
    skip: int = 0,
    sort: Optional[List[tuple]] = None
) -> List[Dict[str, Any]]:
    """
    Find multiple documents matching the query
    """
    collection = db[collection_name]
    cursor = collection.find(query, {'_id': 0})
    
    if sort:
        cursor = cursor.sort(sort)
    
    cursor = cursor.skip(skip).limit(limit)
    return await cursor.to_list(length=limit)

async def update_document(
    collection_name: str,
    query: Dict[str, Any],
    update: Dict[str, Any]
) -> bool:
    """
    Update a document
    Returns True if successful
    """
    collection = db[collection_name]
    result = await collection.update_one(query, {'$set': update})
    return result.modified_count > 0

async def delete_document(collection_name: str, query: Dict[str, Any]) -> bool:
    """
    Delete a document
    Returns True if successful
    """
    collection = db[collection_name]
    result = await collection.delete_one(query)
    return result.deleted_count > 0

async def count_documents(collection_name: str, query: Dict[str, Any] = {}) -> int:
    """
    Count documents matching the query
    """
    collection = db[collection_name]
    return await collection.count_documents(query)

async def aggregate(collection_name: str, pipeline: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Run an aggregation pipeline
    """
    collection = db[collection_name]
    cursor = collection.aggregate(pipeline)
    return await cursor.to_list(length=None)
