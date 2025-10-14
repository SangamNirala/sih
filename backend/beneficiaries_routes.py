"""
Beneficiaries Routes
API endpoints for managing beneficiaries in PM-AJAY GIA system
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.encoders import jsonable_encoder
from typing import Optional, List, Dict, Any
from datetime import datetime, date, timezone
import re
import logging
from dateutil.relativedelta import relativedelta

# Configure logging
logger = logging.getLogger(__name__)

from models import (
    Beneficiary,
    BeneficiaryCreate,
    BeneficiaryResponse,
    VerificationStatus,
    BeneficiaryStatus,
    UserRole
)
from database import beneficiaries_collection
from auth_utils import (
    get_current_user,
    require_role,
    get_geographic_filter,
    check_state_access,
    check_district_access,
    log_action
)

# Create router
beneficiaries_router = APIRouter(prefix="/beneficiaries", tags=["beneficiaries"])


# Helper function to check access
async def check_access(current_user: Dict, beneficiary: Dict) -> bool:
    """Check if user has access to beneficiary based on geographic location"""
    if current_user.get("role") == "central_admin":
        return True
    elif current_user.get("role") == "state_officer":
        return beneficiary.get("state") == current_user.get("state")
    elif current_user.get("role") in ["district_officer", "field_worker"]:
        return (
            beneficiary.get("state") == current_user.get("state") and
            beneficiary.get("district") == current_user.get("district")
        )
    return False



# =====================================================
# HELPER FUNCTIONS
# =====================================================

def convert_dates_for_mongo(data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Convert date objects to datetime for MongoDB compatibility
    MongoDB stores dates as BSON Date type which requires datetime objects
    """
    if isinstance(data, dict):
        for key, value in data.items():
            if isinstance(value, date) and not isinstance(value, datetime):
                # Convert date to datetime at midnight
                data[key] = datetime.combine(value, datetime.min.time())
            elif isinstance(value, dict):
                data[key] = convert_dates_for_mongo(value)
    return data


def calculate_age(dob: date) -> int:
    """Calculate age from date of birth"""
    today = date.today()
    age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
    return age


def validate_phone(phone: str) -> bool:
    """Validate phone number format"""
    # Pattern: +91 followed by 10 digits, or just 10 digits
    pattern = r'^(\+91)?[6-9]\d{9}$'
    return bool(re.match(pattern, phone))


def validate_sc_certificate(certificate_number: str) -> bool:
    """Validate SC certificate number format"""
    # Should be alphanumeric with possible forward slashes
    pattern = r'^[A-Z0-9/\-]+$'
    return bool(re.match(pattern, certificate_number.upper()))


async def check_certificate_uniqueness(certificate_number: str, exclude_beneficiary_id: Optional[str] = None) -> bool:
    """Check if SC certificate number is unique"""
    query = {"sc_category_details.certificate_number": certificate_number}
    if exclude_beneficiary_id:
        query["beneficiary_id"] = {"$ne": exclude_beneficiary_id}
    
    existing = await beneficiaries_collection.find_one(query)
    return existing is None


# =====================================================
# ENDPOINTS
# =====================================================

@beneficiaries_router.post("/register", response_model=dict, status_code=status.HTTP_201_CREATED)
async def register_beneficiary(
    beneficiary_data: BeneficiaryCreate,
    current_user: dict = Depends(get_current_user)
):
    """
    Register a new beneficiary
    
    Requires authentication and appropriate role permissions.
    Validates all fields including age, phone format, and SC certificate uniqueness.
    """
    # Check role permissions
    allowed_roles = [UserRole.CENTRAL_ADMIN, UserRole.STATE_OFFICER, UserRole.DISTRICT_OFFICER, UserRole.FIELD_WORKER]
    if current_user.get("role") not in [role.value for role in allowed_roles]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to register beneficiaries"
        )
    
    # Validate age (18-60 years)
    age = calculate_age(beneficiary_data.personal_info.dob)
    if age < 18 or age > 60:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Beneficiary age must be between 18 and 60 years. Current age: {age}"
        )
    
    # Validate phone number format
    if not validate_phone(beneficiary_data.personal_info.phone):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid phone number format. Use format: +919876543210 or 9876543210"
        )
    
    # Validate SC certificate format
    if not validate_sc_certificate(beneficiary_data.sc_category_details.certificate_number):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid SC certificate number format. Use alphanumeric characters only"
        )
    
    # Check SC certificate uniqueness
    is_unique = await check_certificate_uniqueness(beneficiary_data.sc_category_details.certificate_number)
    if not is_unique:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="SC certificate number already exists in the system"
        )
    
    # Validate certificate validity date (should be in future)
    if beneficiary_data.sc_category_details.validity < date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="SC certificate validity date must be in the future"
        )
    
    # Validate income (positive number)
    if beneficiary_data.eligibility_info.income < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Annual income must be a positive number"
        )
    
    # Validate family size
    if beneficiary_data.eligibility_info.family_size < 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Family size must be at least 1"
        )
    
    # Check geographic access
    check_state_access(current_user, beneficiary_data.state)
    check_district_access(current_user, beneficiary_data.state, beneficiary_data.district)
    
    # Create beneficiary object
    beneficiary = Beneficiary(
        personal_info=beneficiary_data.personal_info,
        sc_category_details=beneficiary_data.sc_category_details,
        eligibility_info=beneficiary_data.eligibility_info,
        state=beneficiary_data.state,
        district=beneficiary_data.district,
        created_by=current_user.get("user_id"),
        verification_status=VerificationStatus.PENDING,
        status=BeneficiaryStatus.ACTIVE
    )
    
    # Convert to dict for database
    beneficiary_dict = jsonable_encoder(beneficiary)
    # Convert date objects to datetime for MongoDB compatibility
    beneficiary_dict = convert_dates_for_mongo(beneficiary_dict)
    
    # Perform AI eligibility assessment
    try:
        logger.info(f"Running AI assessment for new beneficiary {beneficiary.beneficiary_id}")
        from ai_service import assess_eligibility
        assessment_result = await assess_eligibility(beneficiary_dict)
        
        # Update beneficiary with AI assessment
        beneficiary_dict["ai_eligibility_score"] = assessment_result["score"]
        beneficiary_dict["ai_analysis"] = {
            "eligible": assessment_result["eligible"],
            "score": assessment_result["score"],
            "priority_level": assessment_result.get("priority_level", "N/A"),
            "reasoning": assessment_result["reasoning"],
            "criteria_check": assessment_result.get("criteria_check", {}),
            "flags": assessment_result.get("flags", []),
            "recommendations": assessment_result.get("recommendations", []),
            "assessed_at": assessment_result["assessed_at"],
            "model_used": assessment_result.get("model_used", "gemini-1.5")
        }
        
        logger.info(f"AI Assessment: Score={assessment_result['score']}, Eligible={assessment_result['eligible']}")
        
    except Exception as e:
        logger.error(f"AI assessment failed for new beneficiary: {str(e)}")
        # Don't fail registration if AI assessment fails
        # Set default values
        beneficiary_dict["ai_eligibility_score"] = 0.0
        beneficiary_dict["ai_analysis"] = {
            "eligible": False,
            "score": 0.0,
            "reasoning": f"AI assessment failed: {str(e)}",
            "flags": ["AI assessment error"],
            "recommendations": ["Retry assessment manually"],
            "assessed_at": datetime.now(timezone.utc).isoformat()
        }
    
    # Insert into database
    await beneficiaries_collection.insert_one(beneficiary_dict)
    
    # Log action
    await log_action(
        user_id=current_user.get("user_id"),
        action="REGISTER_BENEFICIARY",
        entity_type="beneficiary",
        entity_id=beneficiary.beneficiary_id,
        details={
            "name": beneficiary.personal_info.name,
            "state": beneficiary.state,
            "district": beneficiary.district,
            "ai_score": beneficiary_dict.get("ai_eligibility_score", 0)
        }
    )
    
    return {
        "message": "Beneficiary registered successfully",
        "beneficiary_id": beneficiary.beneficiary_id,
        "beneficiary": BeneficiaryResponse(**beneficiary_dict).dict(),
        "ai_analysis": beneficiary_dict.get("ai_analysis")
    }


@beneficiaries_router.get("", response_model=dict)
async def list_beneficiaries(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    state: Optional[str] = None,
    district: Optional[str] = None,
    status: Optional[BeneficiaryStatus] = None,
    verification_status: Optional[VerificationStatus] = None,
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """
    List all beneficiaries with pagination and filters
    
    Applies geographic filtering based on user role.
    Supports search by name, phone, email.
    """
    # Build query with geographic filter
    query = get_geographic_filter(current_user)
    
    # Apply additional filters
    if state:
        query["state"] = state
    
    if district:
        query["district"] = district
    
    if status:
        query["status"] = status.value
    
    if verification_status:
        query["verification_status"] = verification_status.value
    
    # Apply search filter
    if search:
        search_pattern = {"$regex": search, "$options": "i"}
        query["$or"] = [
            {"personal_info.name": search_pattern},
            {"personal_info.phone": search_pattern},
            {"personal_info.email": search_pattern}
        ]
    
    # Get total count
    total = await beneficiaries_collection.count_documents(query)
    
    # Get beneficiaries with pagination
    cursor = beneficiaries_collection.find(query, {"_id": 0})
    cursor = cursor.sort("created_at", -1).skip(skip).limit(limit)
    beneficiaries = await cursor.to_list(length=limit)
    
    return {
        "beneficiaries": beneficiaries,
        "total": total,
        "skip": skip,
        "limit": limit
    }


@beneficiaries_router.get("/{beneficiary_id}", response_model=dict)
async def get_beneficiary(
    beneficiary_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Get single beneficiary details by ID
    
    Checks access permissions based on user role and geographic location.
    """
    # Find beneficiary
    beneficiary = await beneficiaries_collection.find_one(
        {"beneficiary_id": beneficiary_id},
        {"_id": 0}
    )
    
    if not beneficiary:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Beneficiary not found"
        )
    
    # Check geographic access
    user_role = UserRole(current_user.get("role"))
    
    # Central admin has full access
    if user_role == UserRole.CENTRAL_ADMIN:
        pass
    
    # State officer can only access their state
    elif user_role == UserRole.STATE_OFFICER:
        if beneficiary["state"] != current_user.get("state"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied to this beneficiary"
            )
    
    # District officer can only access their district
    elif user_role == UserRole.DISTRICT_OFFICER:
        if beneficiary["state"] != current_user.get("state") or beneficiary["district"] != current_user.get("district"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied to this beneficiary"
            )
    
    # Field worker can only access beneficiaries they created
    elif user_role == UserRole.FIELD_WORKER:
        if beneficiary["created_by"] != current_user.get("user_id"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Field workers can only access beneficiaries they registered"
            )
    
    return {
        "beneficiary": beneficiary
    }


@beneficiaries_router.put("/{beneficiary_id}", response_model=dict)
async def update_beneficiary(
    beneficiary_id: str,
    update_data: dict,
    current_user: dict = Depends(get_current_user)
):
    """
    Update beneficiary information
    
    Only allows updating specific fields.
    Validates all changes and maintains audit trail.
    """
    # Check role permissions
    allowed_roles = [UserRole.CENTRAL_ADMIN, UserRole.STATE_OFFICER, UserRole.DISTRICT_OFFICER, UserRole.FIELD_WORKER]
    if current_user.get("role") not in [role.value for role in allowed_roles]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to update beneficiaries"
        )
    
    # Find existing beneficiary
    beneficiary = await beneficiaries_collection.find_one(
        {"beneficiary_id": beneficiary_id},
        {"_id": 0}
    )
    
    if not beneficiary:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Beneficiary not found"
        )
    
    # Check geographic access
    check_state_access(current_user, beneficiary["state"])
    check_district_access(current_user, beneficiary["state"], beneficiary["district"])
    
    # Field workers can only update beneficiaries they created
    if current_user.get("role") == UserRole.FIELD_WORKER.value:
        if beneficiary["created_by"] != current_user.get("user_id"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Field workers can only update beneficiaries they registered"
            )
    
    # Validate updates
    if "personal_info" in update_data:
        if "dob" in update_data["personal_info"]:
            # Validate age if DOB is being updated
            dob_str = update_data["personal_info"]["dob"]
            dob = date.fromisoformat(dob_str) if isinstance(dob_str, str) else dob_str
            age = calculate_age(dob)
            if age < 18 or age > 60:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Beneficiary age must be between 18 and 60 years. Current age: {age}"
                )
        
        if "phone" in update_data["personal_info"]:
            if not validate_phone(update_data["personal_info"]["phone"]):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid phone number format"
                )
    
    if "sc_category_details" in update_data:
        if "certificate_number" in update_data["sc_category_details"]:
            # Check uniqueness if certificate number is being updated
            is_unique = await check_certificate_uniqueness(
                update_data["sc_category_details"]["certificate_number"],
                exclude_beneficiary_id=beneficiary_id
            )
            if not is_unique:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="SC certificate number already exists"
                )
    
    if "eligibility_info" in update_data:
        if "income" in update_data["eligibility_info"]:
            if update_data["eligibility_info"]["income"] < 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Income must be positive"
                )
        
        if "family_size" in update_data["eligibility_info"]:
            if update_data["eligibility_info"]["family_size"] < 1:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Family size must be at least 1"
                )
    
    # Convert date objects to datetime for MongoDB compatibility
    update_data = convert_dates_for_mongo(update_data)
    
    # Update beneficiary
    result = await beneficiaries_collection.update_one(
        {"beneficiary_id": beneficiary_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No changes were made"
        )
    
    # Log action
    await log_action(
        user_id=current_user.get("user_id"),
        action="UPDATE_BENEFICIARY",
        entity_type="beneficiary",
        entity_id=beneficiary_id,
        details={"updated_fields": list(update_data.keys())}
    )
    
    # Get updated beneficiary
    updated_beneficiary = await beneficiaries_collection.find_one(
        {"beneficiary_id": beneficiary_id},
        {"_id": 0}
    )
    
    return {
        "message": "Beneficiary updated successfully",
        "beneficiary": updated_beneficiary
    }


@beneficiaries_router.delete("/{beneficiary_id}", response_model=dict)
async def delete_beneficiary(
    beneficiary_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Soft delete beneficiary (set status to inactive)
    
    Only administrators and officers can delete beneficiaries.
    """
    # Check role permissions
    allowed_roles = [UserRole.CENTRAL_ADMIN, UserRole.STATE_OFFICER, UserRole.DISTRICT_OFFICER]
    if current_user.get("role") not in [role.value for role in allowed_roles]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to delete beneficiaries"
        )
    
    # Find beneficiary
    beneficiary = await beneficiaries_collection.find_one(
        {"beneficiary_id": beneficiary_id},
        {"_id": 0}
    )
    
    if not beneficiary:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Beneficiary not found"
        )
    
    # Check geographic access
    check_state_access(current_user, beneficiary["state"])
    check_district_access(current_user, beneficiary["state"], beneficiary["district"])
    
    # Soft delete (set status to inactive)
    result = await beneficiaries_collection.update_one(
        {"beneficiary_id": beneficiary_id},
        {"$set": {"status": BeneficiaryStatus.INACTIVE.value}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Beneficiary is already inactive"
        )
    
    # Log action
    await log_action(
        user_id=current_user.get("user_id"),
        action="DELETE_BENEFICIARY",
        entity_type="beneficiary",
        entity_id=beneficiary_id,
        details={"name": beneficiary["personal_info"]["name"]}
    )
    
    return {
        "message": "Beneficiary deleted successfully (set to inactive)",
        "beneficiary_id": beneficiary_id
    }


@beneficiaries_router.get("/search/advanced", response_model=dict)
async def search_beneficiaries(
    q: str = Query(..., min_length=2),
    fields: Optional[str] = Query("name,phone,email,certificate_number"),
    min_score: Optional[float] = None,
    max_score: Optional[float] = None,
    current_user: dict = Depends(get_current_user)
):
    """
    Advanced search with multiple criteria
    
    Searches across specified fields with optional AI eligibility score filtering.
    """
    # Build query with geographic filter
    query = get_geographic_filter(current_user)
    
    # Parse fields to search
    search_fields = [f.strip() for f in fields.split(",")]
    
    # Build search conditions
    search_conditions = []
    search_pattern = {"$regex": q, "$options": "i"}
    
    if "name" in search_fields:
        search_conditions.append({"personal_info.name": search_pattern})
    
    if "phone" in search_fields:
        search_conditions.append({"personal_info.phone": search_pattern})
    
    if "email" in search_fields:
        search_conditions.append({"personal_info.email": search_pattern})
    
    if "certificate_number" in search_fields:
        search_conditions.append({"sc_category_details.certificate_number": search_pattern})
    
    if search_conditions:
        query["$or"] = search_conditions
    
    # Apply AI score filters
    if min_score is not None or max_score is not None:
        query["ai_eligibility_score"] = {}
        if min_score is not None:
            query["ai_eligibility_score"]["$gte"] = min_score
        if max_score is not None:
            query["ai_eligibility_score"]["$lte"] = max_score
    
    # Execute search
    cursor = beneficiaries_collection.find(query, {"_id": 0})
    cursor = cursor.sort("created_at", -1).limit(50)
    results = await cursor.to_list(length=50)
    
    return {
        "results": results,
        "total": len(results),
        "search_query": q,
        "fields_searched": search_fields
    }


@beneficiaries_router.post("/{beneficiary_id}/verify", response_model=dict)
async def verify_beneficiary(
    beneficiary_id: str,
    verification_data: dict,
    current_user: dict = Depends(get_current_user)
):
    """
    Verify or reject beneficiary
    
    Only officers and administrators can verify beneficiaries.
    """
    # Check role permissions
    allowed_roles = [UserRole.CENTRAL_ADMIN, UserRole.STATE_OFFICER, UserRole.DISTRICT_OFFICER]
    if current_user.get("role") not in [role.value for role in allowed_roles]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to verify beneficiaries"
        )
    
    # Validate verification data
    if "verification_status" not in verification_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="verification_status is required"
        )
    
    verification_status = verification_data["verification_status"]
    if verification_status not in [VerificationStatus.VERIFIED.value, VerificationStatus.REJECTED.value]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="verification_status must be 'verified' or 'rejected'"
        )
    
    # Find beneficiary
    beneficiary = await beneficiaries_collection.find_one(
        {"beneficiary_id": beneficiary_id},
        {"_id": 0}
    )
    
    if not beneficiary:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Beneficiary not found"
        )
    
    # Check geographic access
    check_state_access(current_user, beneficiary["state"])
    check_district_access(current_user, beneficiary["state"], beneficiary["district"])
    
    # Update verification status
    update_data = {
        "verification_status": verification_status
    }
    
    if "verification_notes" in verification_data:
        update_data["verification_notes"] = verification_data["verification_notes"]
    
    result = await beneficiaries_collection.update_one(
        {"beneficiary_id": beneficiary_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No changes were made"
        )
    
    # Log action
    await log_action(
        user_id=current_user.get("user_id"),
        action=f"VERIFY_BENEFICIARY_{verification_status.upper()}",
        entity_type="beneficiary",
        entity_id=beneficiary_id,
        details={
            "verification_status": verification_status,
            "notes": verification_data.get("verification_notes", "")
        }
    )
    
    return {
        "message": f"Beneficiary {verification_status} successfully",
        "beneficiary_id": beneficiary_id,
        "verification_status": verification_status
    }



# =====================================================
# 8. EXPORT BENEFICIARIES (Excel/CSV)
# =====================================================

@beneficiaries_router.get("/export/file", response_class=FileResponse)
async def export_beneficiaries(
    format: str = "excel",  # "excel" or "csv"
    state: Optional[str] = None,
    district: Optional[str] = None,
    status: Optional[str] = None,
    verification_status: Optional[str] = None,
    search: Optional[str] = None,
    min_score: Optional[float] = None,
    max_score: Optional[float] = None,
    current_user: dict = Depends(get_current_user)
):
    """
    Export beneficiaries to Excel or CSV file
    
    - **format**: "excel" or "csv"
    - Supports all existing filter parameters
    """
    import pandas as pd
    from io import BytesIO
    from datetime import datetime
    
    # Validate format
    if format not in ["excel", "csv"]:
        raise HTTPException(status_code=400, detail="Invalid format. Use 'excel' or 'csv'")
    
    try:
        # Build query
        query = {}
        
        # Apply geographic filter
        if current_user.get("role") == "state_officer":
            query["state"] = current_user.get("state")
        elif current_user.get("role") in ["district_officer", "field_worker"]:
            query["state"] = current_user.get("state")
            query["district"] = current_user.get("district")
        
        # Apply filters
        if state:
            query["state"] = state
        if district:
            query["district"] = district
        if status:
            query["status"] = status
        if verification_status:
            query["verification_status"] = verification_status
        if min_score is not None:
            query["ai_eligibility_score"] = {"$gte": min_score}
        if max_score is not None:
            query.setdefault("ai_eligibility_score", {})["$lte"] = max_score
        
        # Search
        if search:
            query["$or"] = [
                {"personal_info.name": {"$regex": search, "$options": "i"}},
                {"personal_info.phone": {"$regex": search, "$options": "i"}},
                {"personal_info.email": {"$regex": search, "$options": "i"}},
                {"sc_category_details.certificate_number": {"$regex": search, "$options": "i"}}
            ]
        
        # Fetch beneficiaries (limit to 10000 for export)
        cursor = beneficiaries_collection.find(query).limit(10000)
        beneficiaries = await cursor.to_list(length=None)
        
        # Prepare data for export
        export_data = []
        for b in beneficiaries:
            export_data.append({
                "Beneficiary ID": b.get("beneficiary_id", ""),
                "Name": b.get("personal_info", {}).get("name", ""),
                "Father Name": b.get("personal_info", {}).get("father_name", ""),
                "Date of Birth": str(b.get("personal_info", {}).get("date_of_birth", "")),
                "Age": b.get("personal_info", {}).get("age", ""),
                "Gender": b.get("personal_info", {}).get("gender", ""),
                "Phone": b.get("personal_info", {}).get("phone", ""),
                "Email": b.get("personal_info", {}).get("email", ""),
                "Address": b.get("personal_info", {}).get("address", ""),
                "State": b.get("state", ""),
                "District": b.get("district", ""),
                "SC Certificate Number": b.get("sc_category_details", {}).get("certificate_number", ""),
                "Issuing Authority": b.get("sc_category_details", {}).get("issuing_authority", ""),
                "Certificate Valid Until": str(b.get("sc_category_details", {}).get("validity", "")),
                "Annual Income": b.get("eligibility_info", {}).get("annual_income", ""),
                "Education": b.get("eligibility_info", {}).get("education_level", ""),
                "Occupation": b.get("eligibility_info", {}).get("current_occupation", ""),
                "Family Size": b.get("eligibility_info", {}).get("family_size", ""),
                "AI Eligibility Score": b.get("ai_eligibility_score", ""),
                "Verification Status": b.get("verification_status", ""),
                "Status": b.get("status", ""),
                "Registered Date": str(b.get("created_at", "")),
            })
        
        # Create DataFrame
        df = pd.DataFrame(export_data)
        
        # Generate file
        timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        
        if format == "excel":
            # Create Excel file
            output = BytesIO()
            with pd.ExcelWriter(output, engine='openpyxl') as writer:
                df.to_excel(writer, index=False, sheet_name='Beneficiaries')
            output.seek(0)
            
            filename = f"beneficiaries_export_{timestamp}.xlsx"
            media_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        else:
            # Create CSV file
            output = BytesIO()
            df.to_csv(output, index=False)
            output.seek(0)
            
            filename = f"beneficiaries_export_{timestamp}.csv"
            media_type = "text/csv"
        
        # Log action
        await log_action(
            user_id=current_user.get("user_id"),
            action="EXPORT_BENEFICIARIES",
            entity_type="beneficiary",
            entity_id=None,
            details={
                "format": format,
                "count": len(export_data),
                "filters": query
            }
        )
        
        # Return file
        return StreamingResponse(
            output,
            media_type=media_type,
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"'
            }
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error exporting beneficiaries: {str(e)}")


# =====================================================
# 9. BULK ACTIONS
# =====================================================

@beneficiaries_router.post("/bulk-action", response_model=dict)
async def bulk_action_beneficiaries(
    beneficiary_ids: List[str],
    action: str,
    data: Optional[Dict[str, Any]] = None,
    current_user: dict = Depends(require_role([
        UserRole.CENTRAL_ADMIN,
        UserRole.STATE_OFFICER,
        UserRole.DISTRICT_OFFICER
    ]))
):
    """
    Perform bulk operations on beneficiaries
    
    - **beneficiary_ids**: List of beneficiary IDs (max 100)
    - **action**: "verify", "reject", "delete", "update_status"
    - **data**: Action-specific data (status, verification_status, notes)
    """
    # Validate
    if len(beneficiary_ids) > 100:
        raise HTTPException(status_code=400, detail="Maximum 100 beneficiaries per bulk action")
    
    if action not in ["verify", "reject", "delete", "update_status"]:
        raise HTTPException(status_code=400, detail="Invalid action")
    
    success_count = 0
    failed_count = 0
    failures = []
    
    for beneficiary_id in beneficiary_ids:
        try:
            # Check if beneficiary exists
            beneficiary = await beneficiaries_collection.find_one({"beneficiary_id": beneficiary_id})
            if not beneficiary:
                failures.append({
                    "beneficiary_id": beneficiary_id,
                    "error": "Beneficiary not found"
                })
                failed_count += 1
                continue
            
            # Check access
            has_access = await check_access(current_user, beneficiary)
            if not has_access:
                failures.append({
                    "beneficiary_id": beneficiary_id,
                    "error": "Access denied"
                })
                failed_count += 1
                continue
            
            # Perform action
            if action == "verify":
                await beneficiaries_collection.update_one(
                    {"beneficiary_id": beneficiary_id},
                    {
                        "$set": {
                            "verification_status": "verified",
                            "updated_at": datetime.utcnow()
                        }
                    }
                )
            elif action == "reject":
                await beneficiaries_collection.update_one(
                    {"beneficiary_id": beneficiary_id},
                    {
                        "$set": {
                            "verification_status": "rejected",
                            "updated_at": datetime.utcnow()
                        }
                    }
                )
            elif action == "delete":
                await beneficiaries_collection.update_one(
                    {"beneficiary_id": beneficiary_id},
                    {
                        "$set": {
                            "status": "inactive",
                            "updated_at": datetime.utcnow()
                        }
                    }
                )
            elif action == "update_status":
                if not data or "status" not in data:
                    failures.append({
                        "beneficiary_id": beneficiary_id,
                        "error": "Status not provided"
                    })
                    failed_count += 1
                    continue
                
                await beneficiaries_collection.update_one(
                    {"beneficiary_id": beneficiary_id},
                    {
                        "$set": {
                            "status": data["status"],
                            "updated_at": datetime.utcnow()
                        }
                    }
                )
            
            success_count += 1
            
        except Exception as e:
            failures.append({
                "beneficiary_id": beneficiary_id,
                "error": str(e)
            })
            failed_count += 1
    
    # Log action
    await log_action(
        user_id=current_user.get("user_id"),
        action=f"BULK_{action.upper()}",
        entity_type="beneficiary",
        entity_id=None,
        details={
            "action": action,
            "total_count": len(beneficiary_ids),
            "success_count": success_count,
            "failed_count": failed_count
        }
    )
    
    return {
        "success_count": success_count,
        "failed_count": failed_count,
        "failures": failures
    }


# =====================================================
# 10. STATISTICS
# =====================================================

@beneficiaries_router.get("/stats/summary", response_model=dict)
async def get_beneficiaries_stats(
    state: Optional[str] = None,
    district: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """
    Get statistics and aggregations for beneficiaries
    
    - **state**: Filter by state
    - **district**: Filter by district
    - **date_from**: Start date for registration (YYYY-MM-DD)
    - **date_to**: End date for registration (YYYY-MM-DD)
    """
    from datetime import datetime
    
    try:
        # Build query
        query = {}
        
        # Apply geographic filter
        if current_user.get("role") == "state_officer":
            query["state"] = current_user.get("state")
        elif current_user.get("role") in ["district_officer", "field_worker"]:
            query["state"] = current_user.get("state")
            query["district"] = current_user.get("district")
        
        # Apply filters
        if state:
            query["state"] = state
        if district:
            query["district"] = district
        
        # Date range
        if date_from or date_to:
            date_query = {}
            if date_from:
                date_query["$gte"] = datetime.fromisoformat(date_from)
            if date_to:
                date_query["$lte"] = datetime.fromisoformat(date_to)
            query["created_at"] = date_query
        
        # Get total count
        total_count = await beneficiaries_collection.count_documents(query)
        
        # Get all beneficiaries for aggregation
        cursor = beneficiaries_collection.find(query)
        beneficiaries = await cursor.to_list(length=None)
        
        # Aggregate stats
        by_status = {}
        by_verification = {}
        by_gender = {}
        by_state = {}
        age_distribution = {"18-25": 0, "26-35": 0, "36-45": 0, "46-60": 0, "60+": 0}
        total_score = 0
        score_count = 0
        
        for b in beneficiaries:
            # By status
            status = b.get("status", "active")
            by_status[status] = by_status.get(status, 0) + 1
            
            # By verification
            verification = b.get("verification_status", "pending")
            by_verification[verification] = by_verification.get(verification, 0) + 1
            
            # By gender
            gender = b.get("personal_info", {}).get("gender", "other")
            by_gender[gender] = by_gender.get(gender, 0) + 1
            
            # By state
            state_name = b.get("state", "Unknown")
            by_state[state_name] = by_state.get(state_name, 0) + 1
            
            # Age distribution
            age = b.get("personal_info", {}).get("age", 0)
            if 18 <= age <= 25:
                age_distribution["18-25"] += 1
            elif 26 <= age <= 35:
                age_distribution["26-35"] += 1
            elif 36 <= age <= 45:
                age_distribution["36-45"] += 1
            elif 46 <= age <= 60:
                age_distribution["46-60"] += 1
            elif age > 60:
                age_distribution["60+"] += 1
            
            # Eligibility score
            if b.get("ai_eligibility_score") is not None:
                total_score += b.get("ai_eligibility_score", 0)
                score_count += 1
        
        avg_score = round(total_score / score_count, 2) if score_count > 0 else 0
        
        return {
            "total_count": total_count,
            "by_status": by_status,
            "by_verification": by_verification,
            "by_gender": by_gender,
            "by_state": by_state,
            "avg_eligibility_score": avg_score,
            "age_distribution": age_distribution
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching statistics: {str(e)}")

