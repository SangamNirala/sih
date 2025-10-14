from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.responses import FileResponse, StreamingResponse
from typing import Optional, List, Dict, Any
from datetime import datetime
import uuid
import os
import aiofiles
from pathlib import Path
import shutil
import mimetypes

from auth_utils import (
    get_current_user,
    require_role,
    check_beneficiary_access,
    log_action
)
from database import documents_collection, beneficiaries_collection
from models import (
    User,
    UserRole,
    DocumentType,
    AIVerificationStatus,
    DocumentResponse
)

# Initialize router
documents_router = APIRouter(prefix="/documents", tags=["Documents"])

# File storage configuration
UPLOAD_DIR = Path("/app/backend/uploads")
UPLOAD_DIR.mkdir(exist_ok=True, parents=True)

ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB in bytes

DOCUMENT_TYPES = {
    "sc_certificate": "SC Certificate",
    "income_proof": "Income Proof",
    "identity_proof": "Identity Proof",
    "address_proof": "Address Proof",
    "photo": "Photo"
}

# Helper function to validate file
def validate_file(filename: str, file_size: int) -> tuple[bool, str]:
    """Validate file extension and size"""
    ext = Path(filename).suffix.lower()
    
    if ext not in ALLOWED_EXTENSIONS:
        return False, f"File type not allowed. Allowed types: {', '.join(ALLOWED_EXTENSIONS)}"
    
    if file_size > MAX_FILE_SIZE:
        return False, f"File too large. Maximum size: {MAX_FILE_SIZE / (1024 * 1024):.1f}MB"
    
    return True, "Valid"

# Helper function to generate secure filename
def generate_secure_filename(beneficiary_id: str, document_type: str, original_filename: str) -> str:
    """Generate a secure, unique filename"""
    ext = Path(original_filename).suffix.lower()
    unique_id = str(uuid.uuid4())[:8]
    return f"{beneficiary_id}_{document_type}_{unique_id}{ext}"


# =====================================================
# 1. UPLOAD DOCUMENT
# =====================================================

@documents_router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    beneficiary_id: str = Form(...),
    document_type: str = Form(...),
    current_user: User = Depends(get_current_user)
):
    """
    Upload a document for a beneficiary
    
    - **file**: Document file (PDF, JPG, JPEG, PNG - max 5MB)
    - **beneficiary_id**: ID of the beneficiary
    - **document_type**: Type of document (sc_certificate, income_proof, identity_proof, address_proof, photo)
    """
    try:
        # Validate document type
        if document_type not in [dt.value for dt in DocumentType]:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid document type. Allowed types: {', '.join([dt.value for dt in DocumentType])}"
            )
        
        # Check if beneficiary exists
        beneficiary = await beneficiaries_collection.find_one({"beneficiary_id": beneficiary_id})
        if not beneficiary:
            raise HTTPException(status_code=404, detail="Beneficiary not found")
        
        # Check if user has access to this beneficiary
        has_access = await check_beneficiary_access(current_user, beneficiary_id)
        if not has_access:
            raise HTTPException(status_code=403, detail="Access denied to this beneficiary")
        
        # Read file to check size
        file_content = await file.read()
        file_size = len(file_content)
        
        # Validate file
        is_valid, message = validate_file(file.filename, file_size)
        if not is_valid:
            raise HTTPException(status_code=400, detail=message)
        
        # Generate secure filename
        secure_filename = generate_secure_filename(beneficiary_id, document_type, file.filename)
        file_path = UPLOAD_DIR / secure_filename
        
        # Save file
        async with aiofiles.open(file_path, 'wb') as f:
            await f.write(file_content)
        
        # Get MIME type
        mime_type = mimetypes.guess_type(file.filename)[0] or "application/octet-stream"
        
        # Create document record
        document = {
            "document_id": str(uuid.uuid4()),
            "beneficiary_id": beneficiary_id,
            "document_type": document_type,
            "file_url": str(file_path),
            "file_path": str(file_path),  # Local file path for AI processing
            "file_name": file.filename,
            "file_size": file_size,
            "mime_type": mime_type,
            "ai_verification_status": AIVerificationStatus.PENDING.value,
            "ai_extracted_data": None,
            "ai_confidence_score": None,
            "ai_issues": [],
            "ai_verification_details": None,
            "uploaded_by": current_user["user_id"],
            "uploaded_at": datetime.utcnow(),
            "verified_by": None,
            "verified_at": None
        }
        
        # Insert document into database
        await documents_collection.insert_one(document)
        
        # Add document_id to beneficiary's documents array
        await beneficiaries_collection.update_one(
            {"beneficiary_id": beneficiary_id},
            {"$addToSet": {"documents": document["document_id"]}}
        )
        
        # Log action
        await log_action(
            user_id=current_user["user_id"],
            action="document_uploaded",
            entity_type="document",
            entity_id=document["document_id"],
            details={
                "beneficiary_id": beneficiary_id,
                "document_type": document_type,
                "file_name": file.filename
            }
        )
        
        return {
            "document_id": document["document_id"],
            "file_name": file.filename,
            "file_size": file_size,
            "document_type": document_type,
            "uploaded_at": document["uploaded_at"].isoformat(),
            "message": "Document uploaded successfully"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        # Clean up file if it was saved
        if 'file_path' in locals() and file_path.exists():
            file_path.unlink()
        raise HTTPException(status_code=500, detail=f"Error uploading document: {str(e)}")


# =====================================================
# 2. GET DOCUMENT METADATA
# =====================================================

@documents_router.get("/{document_id}")
async def get_document(
    document_id: str,
    current_user: User = Depends(get_current_user)
):
    """Get document metadata by ID"""
    document = await documents_collection.find_one({"document_id": document_id})
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check if user has access to the beneficiary
    has_access = await check_beneficiary_access(current_user, document["beneficiary_id"])
    if not has_access:
        raise HTTPException(status_code=403, detail="Access denied to this document")
    
    # Remove MongoDB _id field
    document.pop("_id", None)
    
    # Convert datetime to ISO format
    if document.get("uploaded_at"):
        document["uploaded_at"] = document["uploaded_at"].isoformat()
    if document.get("verified_at"):
        document["verified_at"] = document["verified_at"].isoformat()
    
    return document


# =====================================================
# 3. DOWNLOAD DOCUMENT
# =====================================================

@documents_router.get("/{document_id}/download")
async def download_document(
    document_id: str,
    current_user: User = Depends(get_current_user)
):
    """Download document file"""
    document = await documents_collection.find_one({"document_id": document_id})
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check if user has access
    has_access = await check_beneficiary_access(current_user, document["beneficiary_id"])
    if not has_access:
        raise HTTPException(status_code=403, detail="Access denied to this document")
    
    file_path = Path(document["file_url"])
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found on server")
    
    # Log action
    await log_action(
        user_id=current_user["user_id"],
        action="document_downloaded",
        entity_type="document",
        entity_id=document_id,
        details={"file_name": document.get("file_name")}
    )
    
    return FileResponse(
        path=file_path,
        filename=document.get("file_name", "download"),
        media_type=document.get("mime_type", "application/octet-stream"),
        headers={
            "Content-Disposition": f'attachment; filename="{document.get("file_name", "download")}"'
        }
    )


# =====================================================
# 4. PREVIEW DOCUMENT
# =====================================================

@documents_router.get("/{document_id}/preview")
async def preview_document(
    document_id: str,
    current_user: User = Depends(get_current_user)
):
    """Preview document file (inline display)"""
    document = await documents_collection.find_one({"document_id": document_id})
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check if user has access
    has_access = await check_beneficiary_access(current_user, document["beneficiary_id"])
    if not has_access:
        raise HTTPException(status_code=403, detail="Access denied to this document")
    
    file_path = Path(document["file_url"])
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found on server")
    
    return FileResponse(
        path=file_path,
        filename=document.get("file_name", "preview"),
        media_type=document.get("mime_type", "application/octet-stream"),
        headers={
            "Content-Disposition": f'inline; filename="{document.get("file_name", "preview")}"'
        }
    )


# =====================================================
# 5. DELETE DOCUMENT
# =====================================================

@documents_router.delete("/{document_id}")
async def delete_document(
    document_id: str,
    current_user: User = Depends(require_role([
        UserRole.CENTRAL_ADMIN,
        UserRole.STATE_OFFICER,
        UserRole.DISTRICT_OFFICER,
        UserRole.FIELD_WORKER
    ]))
):
    """Delete document (file + database record)"""
    document = await documents_collection.find_one({"document_id": document_id})
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check permissions
    # Only uploader or admin/officers can delete
    is_uploader = document.get("uploaded_by") == current_user["user_id"]
    is_admin_or_officer = current_user["role"] in [
        UserRole.CENTRAL_ADMIN.value,
        UserRole.STATE_OFFICER.value,
        UserRole.DISTRICT_OFFICER.value
    ]
    
    if not (is_uploader or is_admin_or_officer):
        raise HTTPException(status_code=403, detail="Access denied. Only uploader or officers can delete documents")
    
    # Check geographic access
    has_access = await check_beneficiary_access(current_user, document["beneficiary_id"])
    if not has_access:
        raise HTTPException(status_code=403, detail="Access denied to this document")
    
    try:
        # Delete physical file
        file_path = Path(document["file_url"])
        if file_path.exists():
            file_path.unlink()
        
        # Delete document record
        await documents_collection.delete_one({"document_id": document_id})
        
        # Remove document_id from beneficiary's documents array
        await beneficiaries_collection.update_one(
            {"beneficiary_id": document["beneficiary_id"]},
            {"$pull": {"documents": document_id}}
        )
        
        # Log action
        await log_action(
            user_id=current_user["user_id"],
            action="document_deleted",
            entity_type="document",
            entity_id=document_id,
            details={
                "beneficiary_id": document["beneficiary_id"],
                "document_type": document["document_type"],
                "file_name": document.get("file_name")
            }
        )
        
        return {
            "message": "Document deleted successfully",
            "document_id": document_id
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting document: {str(e)}")


# =====================================================
# 6. GET DOCUMENTS FOR BENEFICIARY
# =====================================================

@documents_router.get("/beneficiary/{beneficiary_id}/list")
async def get_beneficiary_documents(
    beneficiary_id: str,
    document_type: Optional[str] = None,
    verification_status: Optional[str] = None,
    current_user: User = Depends(get_current_user)
):
    """Get all documents for a specific beneficiary"""
    # Check if beneficiary exists
    beneficiary = await beneficiaries_collection.find_one({"beneficiary_id": beneficiary_id})
    if not beneficiary:
        raise HTTPException(status_code=404, detail="Beneficiary not found")
    
    # Check if user has access
    has_access = await check_beneficiary_access(current_user, beneficiary_id)
    if not has_access:
        raise HTTPException(status_code=403, detail="Access denied to this beneficiary")
    
    # Build query
    query = {"beneficiary_id": beneficiary_id}
    
    if document_type:
        query["document_type"] = document_type
    
    if verification_status:
        query["ai_verification_status"] = verification_status
    
    # Fetch documents
    cursor = documents_collection.find(query).sort("uploaded_at", -1)
    documents = await cursor.to_list(length=None)
    
    # Process documents
    processed_docs = []
    by_type = {}
    
    for doc in documents:
        doc.pop("_id", None)
        
        # Convert datetime to ISO format
        if doc.get("uploaded_at"):
            doc["uploaded_at"] = doc["uploaded_at"].isoformat()
        if doc.get("verified_at"):
            doc["verified_at"] = doc["verified_at"].isoformat()
        
        processed_docs.append(doc)
        
        # Count by type
        doc_type = doc["document_type"]
        by_type[doc_type] = by_type.get(doc_type, 0) + 1
    
    return {
        "beneficiary_id": beneficiary_id,
        "documents": processed_docs,
        "total": len(processed_docs),
        "by_type": by_type
    }


# =====================================================
# 7. VERIFY DOCUMENT
# =====================================================

@documents_router.post("/{document_id}/verify")
async def verify_document(
    document_id: str,
    verification_status: str = Form(...),
    verification_notes: Optional[str] = Form(None),
    extracted_data: Optional[str] = Form(None),
    current_user: User = Depends(require_role([
        UserRole.CENTRAL_ADMIN,
        UserRole.STATE_OFFICER,
        UserRole.DISTRICT_OFFICER
    ]))
):
    """Verify or flag a document (for officers)"""
    # Validate verification status
    if verification_status not in [status.value for status in AIVerificationStatus]:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid verification status. Allowed: {', '.join([s.value for s in AIVerificationStatus])}"
        )
    
    document = await documents_collection.find_one({"document_id": document_id})
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check if user has access
    has_access = await check_beneficiary_access(current_user, document["beneficiary_id"])
    if not has_access:
        raise HTTPException(status_code=403, detail="Access denied to this document")
    
    # Prepare update
    update_data = {
        "ai_verification_status": verification_status,
        "verified_by": current_user["user_id"],
        "verified_at": datetime.utcnow()
    }
    
    # Parse extracted_data if provided
    if extracted_data:
        try:
            import json
            update_data["ai_extracted_data"] = json.loads(extracted_data)
        except:
            pass
    
    # Update document
    await documents_collection.update_one(
        {"document_id": document_id},
        {"$set": update_data}
    )
    
    # Log action
    await log_action(
        user_id=current_user["user_id"],
        action="document_verified",
        entity_type="document",
        entity_id=document_id,
        details={
            "verification_status": verification_status,
            "notes": verification_notes,
            "beneficiary_id": document["beneficiary_id"]
        }
    )
    
    return {
        "message": "Document verification updated successfully",
        "document_id": document_id,
        "verification_status": verification_status,
        "verified_by": current_user["user_id"],
        "verified_at": update_data["verified_at"].isoformat()
    }


# =====================================================
# 8. GET DOCUMENT TYPES
# =====================================================

@documents_router.get("/types/list")
async def get_document_types(
    current_user: User = Depends(get_current_user)
):
    """Get all available document types with descriptions"""
    document_types = [
        {
            "value": DocumentType.SC_CERTIFICATE.value,
            "label": "SC Certificate",
            "description": "Scheduled Caste Certificate issued by competent authority",
            "required": True
        },
        {
            "value": DocumentType.INCOME_PROOF.value,
            "label": "Income Proof",
            "description": "Income certificate or salary slips to verify annual income",
            "required": True
        },
        {
            "value": DocumentType.IDENTITY_PROOF.value,
            "label": "Identity Proof",
            "description": "Aadhaar card, PAN card, or other government-issued ID",
            "required": True
        },
        {
            "value": DocumentType.ADDRESS_PROOF.value,
            "label": "Address Proof",
            "description": "Ration card, voter ID, utility bill, or other address proof",
            "required": True
        },
        {
            "value": DocumentType.PHOTO.value,
            "label": "Photo",
            "description": "Recent passport-size photograph",
            "required": True
        }
    ]
    
    return {
        "document_types": document_types,
        "allowed_extensions": list(ALLOWED_EXTENSIONS),
        "max_file_size_mb": MAX_FILE_SIZE / (1024 * 1024)
    }


# =====================================================
# 9. LIST ALL DOCUMENTS (with filters)
# =====================================================

@documents_router.get("/")
async def list_documents(
    beneficiary_id: Optional[str] = None,
    document_type: Optional[str] = None,
    verification_status: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user)
):
    """List all documents with filters"""
    # Build query
    query = {}
    
    if beneficiary_id:
        query["beneficiary_id"] = beneficiary_id
    
    if document_type:
        query["document_type"] = document_type
    
    if verification_status:
        query["ai_verification_status"] = verification_status
    
    # For non-admin users, filter by geographic access
    if current_user["role"] != UserRole.CENTRAL_ADMIN.value:
        # Get accessible beneficiaries
        beneficiary_query = {}
        
        if current_user["role"] == UserRole.STATE_OFFICER.value:
            beneficiary_query["state"] = current_user.get("state")
        elif current_user["role"] in [UserRole.DISTRICT_OFFICER.value, UserRole.FIELD_WORKER.value]:
            beneficiary_query["state"] = current_user.get("state")
            beneficiary_query["district"] = current_user.get("district")
        
        # Get beneficiary IDs
        beneficiaries = await beneficiaries_collection.find(
            beneficiary_query,
            {"beneficiary_id": 1}
        ).to_list(length=None)
        
        accessible_ids = [b["beneficiary_id"] for b in beneficiaries]
        query["beneficiary_id"] = {"$in": accessible_ids}
    
    # Get total count
    total = await documents_collection.count_documents(query)
    
    # Fetch documents
    cursor = documents_collection.find(query).sort("uploaded_at", -1).skip(skip).limit(limit)
    documents = await cursor.to_list(length=None)
    
    # Process documents
    processed_docs = []
    for doc in documents:
        doc.pop("_id", None)
        
        # Convert datetime to ISO format
        if doc.get("uploaded_at"):
            doc["uploaded_at"] = doc["uploaded_at"].isoformat()
        if doc.get("verified_at"):
            doc["verified_at"] = doc["verified_at"].isoformat()
        
        processed_docs.append(doc)
    
    return {
        "documents": processed_docs,
        "total": total,
        "skip": skip,
        "limit": limit
    }
