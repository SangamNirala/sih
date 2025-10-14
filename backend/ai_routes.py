"""
AI Routes
AI-powered features using Gemini
"""

from fastapi import APIRouter, HTTPException, Depends, status
from typing import Dict, Any
import logging

from ai_service import assess_eligibility, verify_document
from auth_utils import get_current_user
from database import beneficiaries_collection, audit_logs_collection, documents_collection
from models import UserRole
import os

# Configure logging
logger = logging.getLogger(__name__)

# Create router
ai_router = APIRouter(prefix="/ai", tags=["AI Features"])


@ai_router.post("/assess-eligibility")
async def assess_beneficiary_eligibility(
    request: Dict[str, Any],
    current_user: dict = Depends(get_current_user)
):
    """
    Assess beneficiary eligibility using AI
    
    Analyzes beneficiary profile against PM-AJAY GIA criteria and provides:
    - Eligibility score (0-100)
    - Eligibility status (eligible/not eligible)
    - Detailed reasoning
    - Red flags
    - Recommendations
    
    **Request Body:**
    ```json
    {
      "beneficiary_data": {
        "personal_info": {...},
        "sc_category_details": {...},
        "eligibility_info": {...},
        "state": "string",
        "district": "string"
      }
    }
    ```
    
    **Or:**
    ```json
    {
      "beneficiary_id": "uuid"
    }
    ```
    
    **Authentication Required:** Yes
    
    **Roles Allowed:** All authenticated users
    """
    try:
        # Get beneficiary data
        beneficiary_data = None
        beneficiary_id = request.get("beneficiary_id")
        
        if beneficiary_id:
            # Fetch from database
            logger.info(f"Fetching beneficiary {beneficiary_id} for assessment")
            beneficiary_doc = await beneficiaries_collection.find_one({"beneficiary_id": beneficiary_id})
            
            if not beneficiary_doc:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Beneficiary not found: {beneficiary_id}"
                )
            
            beneficiary_data = beneficiary_doc
        else:
            # Use provided data
            beneficiary_data = request.get("beneficiary_data")
            
            if not beneficiary_data:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Either beneficiary_id or beneficiary_data is required"
                )
        
        # Perform AI assessment
        logger.info("Performing AI eligibility assessment")
        assessment_result = await assess_eligibility(beneficiary_data)
        
        # If beneficiary_id was provided, update the database
        if beneficiary_id:
            logger.info(f"Updating beneficiary {beneficiary_id} with AI assessment")
            
            update_data = {
                "ai_eligibility_score": assessment_result["score"],
                "ai_analysis": {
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
            }
            
            await beneficiaries_collection.update_one(
                {"beneficiary_id": beneficiary_id},
                {"$set": update_data}
            )
            
            # Log action
            await audit_logs_collection.insert_one({
                "user_id": current_user["user_id"],
                "action": "AI_ASSESSMENT_PERFORMED",
                "entity_type": "beneficiary",
                "entity_id": beneficiary_id,
                "timestamp": assessment_result["assessed_at"],
                "details": {
                    "score": assessment_result["score"],
                    "eligible": assessment_result["eligible"]
                }
            })
        
        return {
            "success": True,
            "assessment": assessment_result,
            "message": "Eligibility assessment completed successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in eligibility assessment endpoint: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI assessment failed: {str(e)}"
        )


@ai_router.post("/reassess/{beneficiary_id}")
async def reassess_beneficiary(
    beneficiary_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Re-run AI assessment for an existing beneficiary
    
    Useful when beneficiary data has been updated and needs fresh assessment.
    
    **Path Parameters:**
    - beneficiary_id: UUID of the beneficiary
    
    **Authentication Required:** Yes
    
    **Roles Allowed:** central_admin, state_officer, district_officer, field_worker
    """
    # Check role
    allowed_roles = [UserRole.CENTRAL_ADMIN, UserRole.STATE_OFFICER, UserRole.DISTRICT_OFFICER, UserRole.FIELD_WORKER]
    if UserRole(current_user["role"]) not in allowed_roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to reassess beneficiaries"
        )
    
    try:
        # Fetch beneficiary
        beneficiary_doc = await beneficiaries_collection.find_one({"beneficiary_id": beneficiary_id})
        
        if not beneficiary_doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Beneficiary not found: {beneficiary_id}"
            )
        
        # Perform assessment
        assessment_result = await assess_eligibility(beneficiary_doc)
        
        # Update database
        update_data = {
            "ai_eligibility_score": assessment_result["score"],
            "ai_analysis": {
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
        }
        
        await beneficiaries_collection.update_one(
            {"beneficiary_id": beneficiary_id},
            {"$set": update_data}
        )
        
        # Log action
        await audit_logs_collection.insert_one({
            "user_id": current_user["user_id"],
            "action": "AI_REASSESSMENT_PERFORMED",
            "entity_type": "beneficiary",
            "entity_id": beneficiary_id,
            "timestamp": assessment_result["assessed_at"],
            "details": {
                "score": assessment_result["score"],
                "eligible": assessment_result["eligible"],
                "triggered_by": "manual_reassessment"
            }
        })
        
        return {
            "success": True,
            "assessment": assessment_result,
            "message": "Beneficiary reassessed successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in reassessment endpoint: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Reassessment failed: {str(e)}"
        )


@ai_router.get("/health")
async def ai_health_check():
    """
    Check AI service health
    
    Verifies that Gemini API is configured and accessible.
    """
    try:
        import google.generativeai as genai
        import os
        
        api_key = os.environ.get("GEMINI_API_KEY")
        if not api_key:
            return {
                "status": "unhealthy",
                "message": "GEMINI_API_KEY not configured"
            }
        
        # Try to list models (lightweight check)
        genai.configure(api_key=api_key)
        models = list(genai.list_models())
        
        return {
            "status": "healthy",
            "message": "Gemini AI service is operational",
            "models_available": len(models),
            "configured_model": "gemini-1.5-pro-latest"
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "message": f"Gemini AI service error: {str(e)}"
        }
