"""
Applications Routes
API endpoints for application workflow management
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
import logging

from models import (
    Application,
    ApplicationCreate,
    ApplicationUpdate,
    CommentCreate,
    ApplicationComment,
    WorkflowStatus,
    UserRole,
    StatusHistoryEntry,
    AIScreeningResult
)
from database import applications_collection, beneficiaries_collection, projects_collection
from auth_utils import get_current_user, log_action
from fastapi.encoders import jsonable_encoder

# Configure logging
logger = logging.getLogger(__name__)

# Create router
applications_router = APIRouter(prefix="/api/applications", tags=["Applications"])


# =====================================================
# HELPER FUNCTIONS
# =====================================================

async def get_beneficiary_summary(beneficiary_id: str) -> Dict[str, Any]:
    """Get beneficiary summary for application"""
    beneficiary = await beneficiaries_collection.find_one(
        {"beneficiary_id": beneficiary_id},
        {"_id": 0}
    )
    
    if not beneficiary:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Beneficiary not found"
        )
    
    personal_info = beneficiary.get("personal_info", {})
    
    return {
        "beneficiary_id": beneficiary_id,
        "name": personal_info.get("name", "Unknown"),
        "phone": personal_info.get("phone", "N/A"),
        "state": beneficiary.get("state", "N/A"),
        "district": beneficiary.get("district", "N/A"),
        "ai_eligibility_score": beneficiary.get("ai_eligibility_score", 0)
    }


async def get_project_summary(project_id: str) -> Dict[str, Any]:
    """Get project summary for application"""
    project = await projects_collection.find_one(
        {"project_id": project_id},
        {"_id": 0}
    )
    
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
    
    return {
        "project_id": project_id,
        "name": project.get("project_name", "Unknown"),
        "category": project.get("category", "Unknown")
    }


async def run_ai_screening(application: Application) -> AIScreeningResult:
    """
    Run AI screening on application
    Uses existing AI assessment from beneficiary profile
    """
    try:
        logger.info(f"Running AI screening for application {application.application_id}")
        
        # Get beneficiary with AI assessment
        beneficiary = await beneficiaries_collection.find_one(
            {"beneficiary_id": application.beneficiary_id}
        )
        
        if not beneficiary:
            raise Exception("Beneficiary not found")
        
        # Check if beneficiary has AI assessment
        ai_analysis = beneficiary.get("ai_analysis")
        
        if not ai_analysis:
            # If no assessment exists, run new assessment
            logger.info("No existing AI assessment, running new assessment")
            from ai_service import assess_eligibility
            
            ai_result = await assess_eligibility(beneficiary)
            
            # Update beneficiary with assessment
            await beneficiaries_collection.update_one(
                {"beneficiary_id": application.beneficiary_id},
                {"$set": {
                    "ai_eligibility_score": ai_result["score"],
                    "ai_analysis": ai_result
                }}
            )
            
            ai_analysis = ai_result
        
        # Create screening result
        screening_result = AIScreeningResult(
            eligible=ai_analysis.get("eligible", False),
            score=ai_analysis.get("score", 0),
            reasoning=ai_analysis.get("reasoning", "No reasoning provided"),
            flags=ai_analysis.get("flags", []),
            recommendations=ai_analysis.get("recommendations", []),
            screened_at=datetime.now(timezone.utc)
        )
        
        logger.info(f"AI Screening: Eligible={screening_result.eligible}, Score={screening_result.score}")
        
        return screening_result
        
    except Exception as e:
        logger.error(f"AI screening failed: {str(e)}")
        # Return default result on error
        return AIScreeningResult(
            eligible=False,
            score=0,
            reasoning=f"AI screening failed: {str(e)}",
            flags=["AI screening error"],
            recommendations=["Manual review required"],
            screened_at=datetime.now(timezone.utc)
        )


def can_update_status(current_user: dict, application: Application, new_status: WorkflowStatus) -> bool:
    """
    Check if user can update application to new status based on role and current status
    """
    user_role = UserRole(current_user.get("role"))
    current_status = application.workflow_status
    
    # Central admin can do anything
    if user_role == UserRole.CENTRAL_ADMIN:
        return True
    
    # Field worker can only verify
    if user_role == UserRole.FIELD_WORKER:
        return current_status == WorkflowStatus.AI_ELIGIBLE and new_status == WorkflowStatus.FIELD_VERIFICATION
    
    # District officer can review after field verification
    if user_role == UserRole.DISTRICT_OFFICER:
        return current_status == WorkflowStatus.FIELD_VERIFICATION and new_status == WorkflowStatus.DISTRICT_REVIEW
    
    # State officer can approve after district review
    if user_role == UserRole.STATE_OFFICER:
        return current_status == WorkflowStatus.DISTRICT_REVIEW and new_status in [WorkflowStatus.STATE_APPROVAL, WorkflowStatus.APPROVED]
    
    return False


def get_role_filter(current_user: dict) -> Dict[str, Any]:
    """
    Get query filter based on user role for listing applications
    """
    user_role = UserRole(current_user.get("role"))
    
    # Central admin sees all
    if user_role == UserRole.CENTRAL_ADMIN:
        return {}
    
    # State officer sees their state
    if user_role == UserRole.STATE_OFFICER:
        return {"beneficiary_state": current_user.get("state")}
    
    # District officer sees their district
    if user_role == UserRole.DISTRICT_OFFICER:
        return {
            "beneficiary_state": current_user.get("state"),
            "beneficiary_district": current_user.get("district")
        }
    
    # Field worker sees their district
    if user_role == UserRole.FIELD_WORKER:
        return {
            "beneficiary_state": current_user.get("state"),
            "beneficiary_district": current_user.get("district")
        }
    
    # Beneficiary sees only their applications
    if user_role == UserRole.BENEFICIARY:
        return {"beneficiary_id": current_user.get("user_id")}
    
    return {}


# =====================================================
# API ENDPOINTS
# =====================================================

@applications_router.post("/submit", response_model=dict, status_code=status.HTTP_201_CREATED)
async def submit_application(
    application_data: ApplicationCreate,
    current_user: dict = Depends(get_current_user)
):
    """
    Submit a new application for a project
    
    **Flow:**
    1. Validate beneficiary and project exist
    2. Check if beneficiary already has pending application for same project
    3. Create application with SUBMITTED status
    4. Automatically run AI screening
    5. Update status based on AI result (AI_ELIGIBLE or AI_REJECTED)
    
    **Authentication Required:** Yes
    
    **Roles Allowed:** field_worker, district_officer, state_officer, central_admin
    """
    # Check role
    allowed_roles = [UserRole.FIELD_WORKER, UserRole.DISTRICT_OFFICER, UserRole.STATE_OFFICER, UserRole.CENTRAL_ADMIN]
    if UserRole(current_user.get("role")) not in allowed_roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to submit applications"
        )
    
    # Get beneficiary and project details
    beneficiary_summary = await get_beneficiary_summary(application_data.beneficiary_id)
    project_summary = await get_project_summary(application_data.project_id)
    
    # Check for duplicate application
    existing_application = await applications_collection.find_one({
        "beneficiary_id": application_data.beneficiary_id,
        "project_id": application_data.project_id,
        "workflow_status": {
            "$nin": [WorkflowStatus.REJECTED.value, WorkflowStatus.WITHDRAWN.value]
        }
    })
    
    if existing_application:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Beneficiary already has an active application for this project"
        )
    
    # Create application
    application = Application(
        beneficiary_id=application_data.beneficiary_id,
        beneficiary_name=beneficiary_summary["name"],
        beneficiary_phone=beneficiary_summary["phone"],
        beneficiary_state=beneficiary_summary["state"],
        beneficiary_district=beneficiary_summary["district"],
        project_id=application_data.project_id,
        project_name=project_summary["name"],
        project_category=project_summary["category"],
        workflow_status=WorkflowStatus.SUBMITTED,
        submitted_by=current_user.get("user_id")
    )
    
    # Add initial status history
    application.status_history.append(
        StatusHistoryEntry(
            status=WorkflowStatus.SUBMITTED,
            changed_by=current_user.get("user_id"),
            changed_by_name=current_user.get("name", "Unknown"),
            changed_by_role=current_user.get("role"),
            notes=application_data.additional_notes
        )
    )
    
    # Convert to dict for database
    application_dict = jsonable_encoder(application)
    
    # Insert into database
    await applications_collection.insert_one(application_dict)
    
    logger.info(f"Application submitted: {application.application_id}")
    
    # Run AI screening automatically
    try:
        application.workflow_status = WorkflowStatus.AI_SCREENING
        screening_result = await run_ai_screening(application)
        
        application.ai_screening_result = screening_result
        application.ai_screening_completed = True
        
        # Update status based on AI result
        if screening_result.eligible:
            application.workflow_status = WorkflowStatus.AI_ELIGIBLE
            application.status_history.append(
                StatusHistoryEntry(
                    status=WorkflowStatus.AI_ELIGIBLE,
                    changed_by="AI_SYSTEM",
                    changed_by_name="AI Screening System",
                    changed_by_role="system",
                    notes=f"AI Score: {screening_result.score}/100 - {screening_result.reasoning[:100]}..."
                )
            )
        else:
            application.workflow_status = WorkflowStatus.AI_REJECTED
            application.rejection_reason = f"AI Screening: {screening_result.reasoning}"
            application.rejected_by = "AI_SYSTEM"
            application.rejected_at = datetime.now(timezone.utc)
            application.status_history.append(
                StatusHistoryEntry(
                    status=WorkflowStatus.AI_REJECTED,
                    changed_by="AI_SYSTEM",
                    changed_by_name="AI Screening System",
                    changed_by_role="system",
                    notes=f"AI Score: {screening_result.score}/100 - Not eligible for project"
                )
            )
        
        application.last_updated = datetime.now(timezone.utc)
        
        # Update in database
        await applications_collection.update_one(
            {"application_id": application.application_id},
            {"$set": jsonable_encoder(application)}
        )
        
        logger.info(f"AI screening completed: {application.workflow_status}")
        
    except Exception as e:
        logger.error(f"AI screening failed: {str(e)}")
        # Application remains in SUBMITTED status if AI fails
    
    # Log action
    await log_action(
        user_id=current_user.get("user_id"),
        action="SUBMIT_APPLICATION",
        entity_type="application",
        entity_id=application.application_id,
        details={
            "beneficiary_id": application_data.beneficiary_id,
            "project_id": application_data.project_id,
            "status": application.workflow_status.value
        }
    )
    
    return {
        "message": "Application submitted successfully",
        "application_id": application.application_id,
        "workflow_status": application.workflow_status,
        "ai_screening_result": jsonable_encoder(application.ai_screening_result) if application.ai_screening_result else None
    }


@applications_router.get("", response_model=dict)
async def list_applications(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    workflow_status: Optional[WorkflowStatus] = None,
    project_id: Optional[str] = None,
    beneficiary_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """
    List applications with filters
    
    Applications are filtered based on user role:
    - Central Admin: All applications
    - State Officer: Applications from their state
    - District Officer: Applications from their district
    - Field Worker: Applications from their district
    - Beneficiary: Only their own applications
    
    **Authentication Required:** Yes
    """
    # Build query with role-based filter
    query = get_role_filter(current_user)
    
    # Apply additional filters
    if workflow_status:
        query["workflow_status"] = workflow_status.value
    
    if project_id:
        query["project_id"] = project_id
    
    if beneficiary_id:
        query["beneficiary_id"] = beneficiary_id
    
    # Get total count
    total = await applications_collection.count_documents(query)
    
    # Get applications with pagination
    cursor = applications_collection.find(query, {"_id": 0})
    cursor = cursor.sort("submitted_at", -1).skip(skip).limit(limit)
    applications = await cursor.to_list(length=limit)
    
    return {
        "applications": applications,
        "total": total,
        "skip": skip,
        "limit": limit
    }


@applications_router.get("/{application_id}", response_model=dict)
async def get_application(
    application_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Get single application details by ID
    
    Checks access permissions based on user role and geographic location.
    
    **Authentication Required:** Yes
    """
    # Find application
    application = await applications_collection.find_one(
        {"application_id": application_id},
        {"_id": 0}
    )
    
    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )
    
    # Check access based on role
    user_role = UserRole(current_user.get("role"))
    
    if user_role == UserRole.BENEFICIARY:
        # Beneficiaries can only see their own applications
        if application["beneficiary_id"] != current_user.get("user_id"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only view your own applications"
            )
    elif user_role == UserRole.STATE_OFFICER:
        # State officers can only see applications from their state
        if application["beneficiary_state"] != current_user.get("state"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only view applications from your state"
            )
    elif user_role in [UserRole.DISTRICT_OFFICER, UserRole.FIELD_WORKER]:
        # District officers and field workers can only see applications from their district
        if (application["beneficiary_state"] != current_user.get("state") or
            application["beneficiary_district"] != current_user.get("district")):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only view applications from your district"
            )
    
    return {"application": application}


@applications_router.put("/{application_id}/status", response_model=dict)
async def update_application_status(
    application_id: str,
    update_data: ApplicationUpdate,
    current_user: dict = Depends(get_current_user)
):
    """
    Update application workflow status
    
    **Status Transitions:**
    - SUBMITTED → AI_SCREENING (automatic)
    - AI_SCREENING → AI_ELIGIBLE or AI_REJECTED (automatic)
    - AI_ELIGIBLE → FIELD_VERIFICATION (field_worker)
    - FIELD_VERIFICATION → DISTRICT_REVIEW (district_officer)
    - DISTRICT_REVIEW → STATE_APPROVAL (state_officer)
    - STATE_APPROVAL → APPROVED (state_officer)
    - Any status → REJECTED (officers, admin)
    
    **Authentication Required:** Yes
    
    **Roles Allowed:** Based on transition
    """
    # Get application
    application_doc = await applications_collection.find_one({"application_id": application_id})
    
    if not application_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )
    
    application = Application(**application_doc)
    
    # Check if user can update status
    if not can_update_status(current_user, application, update_data.workflow_status):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"You don't have permission to change status from {application.workflow_status} to {update_data.workflow_status}"
        )
    
    # Update status
    old_status = application.workflow_status
    application.workflow_status = update_data.workflow_status
    application.last_updated = datetime.now(timezone.utc)
    
    # Add status history
    application.status_history.append(
        StatusHistoryEntry(
            status=update_data.workflow_status,
            changed_by=current_user.get("user_id"),
            changed_by_name=current_user.get("name", "Unknown"),
            changed_by_role=current_user.get("role"),
            notes=update_data.notes
        )
    )
    
    # Update specific fields based on new status
    if update_data.workflow_status == WorkflowStatus.FIELD_VERIFICATION:
        application.field_verified_by = current_user.get("user_id")
        application.field_verified_at = datetime.now(timezone.utc)
        application.field_verification_notes = update_data.notes
    
    elif update_data.workflow_status == WorkflowStatus.DISTRICT_REVIEW:
        application.district_reviewed_by = current_user.get("user_id")
        application.district_reviewed_at = datetime.now(timezone.utc)
        application.district_review_notes = update_data.notes
    
    elif update_data.workflow_status in [WorkflowStatus.STATE_APPROVAL, WorkflowStatus.APPROVED]:
        application.state_approved_by = current_user.get("user_id")
        application.state_approved_at = datetime.now(timezone.utc)
        application.state_approval_notes = update_data.notes
        
        if update_data.workflow_status == WorkflowStatus.APPROVED:
            application.enrolled_at = datetime.now(timezone.utc)
    
    elif update_data.workflow_status == WorkflowStatus.REJECTED:
        application.rejected_by = current_user.get("user_id")
        application.rejected_at = datetime.now(timezone.utc)
        application.rejection_reason = update_data.notes
    
    # Update in database
    await applications_collection.update_one(
        {"application_id": application_id},
        {"$set": jsonable_encoder(application)}
    )
    
    # Log action
    await log_action(
        user_id=current_user.get("user_id"),
        action="UPDATE_APPLICATION_STATUS",
        entity_type="application",
        entity_id=application_id,
        details={
            "old_status": old_status.value,
            "new_status": update_data.workflow_status.value,
            "notes": update_data.notes
        }
    )
    
    return {
        "message": "Application status updated successfully",
        "application_id": application_id,
        "old_status": old_status,
        "new_status": update_data.workflow_status
    }


@applications_router.post("/{application_id}/comment", response_model=dict)
async def add_comment(
    application_id: str,
    comment_data: CommentCreate,
    current_user: dict = Depends(get_current_user)
):
    """
    Add comment to application
    
    **Authentication Required:** Yes
    
    **Roles Allowed:** All authenticated users (if they have access to the application)
    """
    # Get application
    application_doc = await applications_collection.find_one({"application_id": application_id})
    
    if not application_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )
    
    # Check access (reuse get_application logic)
    application = Application(**application_doc)
    user_role = UserRole(current_user.get("role"))
    
    # Check geographic access for non-admins
    if user_role != UserRole.CENTRAL_ADMIN:
        if user_role == UserRole.STATE_OFFICER:
            if application.beneficiary_state != current_user.get("state"):
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        elif user_role in [UserRole.DISTRICT_OFFICER, UserRole.FIELD_WORKER]:
            if (application.beneficiary_state != current_user.get("state") or
                application.beneficiary_district != current_user.get("district")):
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    # Create comment
    comment = ApplicationComment(
        user_id=current_user.get("user_id"),
        user_name=current_user.get("name", "Unknown"),
        user_role=current_user.get("role"),
        comment=comment_data.comment
    )
    
    # Add to application
    await applications_collection.update_one(
        {"application_id": application_id},
        {
            "$push": {"comments": jsonable_encoder(comment)},
            "$set": {"last_updated": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    # Log action
    await log_action(
        user_id=current_user.get("user_id"),
        action="ADD_APPLICATION_COMMENT",
        entity_type="application",
        entity_id=application_id,
        details={"comment_length": len(comment_data.comment)}
    )
    
    return {
        "message": "Comment added successfully",
        "comment": jsonable_encoder(comment)
    }


@applications_router.post("/{application_id}/approve", response_model=dict)
async def approve_application(
    application_id: str,
    notes: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """
    Approve application (shortcut endpoint)
    
    Moves application to APPROVED status and enrolls beneficiary in project.
    
    **Authentication Required:** Yes
    
    **Roles Allowed:** state_officer, central_admin
    """
    # Check role
    allowed_roles = [UserRole.STATE_OFFICER, UserRole.CENTRAL_ADMIN]
    if UserRole(current_user.get("role")) not in allowed_roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only state officers and central admins can approve applications"
        )
    
    # Update status to APPROVED
    update_data = ApplicationUpdate(
        workflow_status=WorkflowStatus.APPROVED,
        notes=notes or "Application approved"
    )
    
    return await update_application_status(application_id, update_data, current_user)


@applications_router.post("/{application_id}/reject", response_model=dict)
async def reject_application(
    application_id: str,
    reason: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Reject application (shortcut endpoint)
    
    **Authentication Required:** Yes
    
    **Roles Allowed:** district_officer, state_officer, central_admin
    """
    # Check role
    allowed_roles = [UserRole.DISTRICT_OFFICER, UserRole.STATE_OFFICER, UserRole.CENTRAL_ADMIN]
    if UserRole(current_user.get("role")) not in allowed_roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to reject applications"
        )
    
    if not reason:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Rejection reason is required"
        )
    
    # Update status to REJECTED
    update_data = ApplicationUpdate(
        workflow_status=WorkflowStatus.REJECTED,
        notes=reason
    )
    
    return await update_application_status(application_id, update_data, current_user)


@applications_router.get("/stats/summary", response_model=dict)
async def get_applications_stats(
    current_user: dict = Depends(get_current_user)
):
    """
    Get application statistics summary
    
    Returns counts by workflow status, filtered by user role.
    
    **Authentication Required:** Yes
    """
    # Build query with role filter
    query = get_role_filter(current_user)
    
    # Get counts by status
    pipeline = [
        {"$match": query},
        {"$group": {
            "_id": "$workflow_status",
            "count": {"$sum": 1}
        }}
    ]
    
    results = await applications_collection.aggregate(pipeline).to_list(length=100)
    
    # Format results
    stats = {
        "total": await applications_collection.count_documents(query),
        "by_status": {item["_id"]: item["count"] for item in results}
    }
    
    return stats
