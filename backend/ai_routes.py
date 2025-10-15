"""
AI Routes
AI-powered features using Gemini
"""

from fastapi import APIRouter, HTTPException, Depends, status
from typing import Dict, Any
import logging
import uuid

from ai_service import assess_eligibility, verify_document, recommend_projects_for_beneficiary, process_natural_language_query, detect_fraud_patterns
from auth_utils import get_current_user
from database import beneficiaries_collection, audit_logs_collection, documents_collection, projects_collection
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
                "log_id": str(uuid.uuid4()),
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
            "log_id": str(uuid.uuid4()),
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
            "configured_model": "gemini-2.0-flash-exp"
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "message": f"Gemini AI service error: {str(e)}"
        }


@ai_router.post("/verify-document")
async def verify_document_endpoint(
    request: Dict[str, Any],
    current_user: dict = Depends(get_current_user)
):
    """
    Verify document using AI Vision
    
    Analyzes document image/PDF and:
    - Extracts text and structured data
    - Verifies authenticity
    - Detects fraud indicators
    - Cross-checks with beneficiary data
    - Provides confidence score
    
    **Request Body:**
    ```json
    {
      "document_id": "uuid",
      "cross_validate": true  // Optional: cross-check with beneficiary data
    }
    ```
    
    **Authentication Required:** Yes
    
    **Roles Allowed:** central_admin, state_officer, district_officer, field_worker
    """
    try:
        document_id = request.get("document_id")
        cross_validate = request.get("cross_validate", True)
        
        if not document_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="document_id is required"
            )
        
        # Fetch document from database
        document_doc = await documents_collection.find_one({"document_id": document_id})
        
        if not document_doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Document not found: {document_id}"
            )
        
        # Check if file exists
        file_path = document_doc.get("file_path")
        if not file_path or not os.path.exists(file_path):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Document file not found on server"
            )
        
        # Get beneficiary data for cross-validation if requested
        expected_data = None
        if cross_validate and document_doc.get("beneficiary_id"):
            beneficiary_doc = await beneficiaries_collection.find_one({
                "beneficiary_id": document_doc["beneficiary_id"]
            })
            
            if beneficiary_doc:
                expected_data = {
                    "name": beneficiary_doc.get("personal_info", {}).get("name"),
                    "father_name": beneficiary_doc.get("personal_info", {}).get("father_name"),
                    "dob": beneficiary_doc.get("personal_info", {}).get("dob"),
                    "state": beneficiary_doc.get("state"),
                    "district": beneficiary_doc.get("district")
                }
        
        # Perform AI verification
        logger.info(f"Starting AI verification for document {document_id}")
        
        verification_result = await verify_document(
            document_data=document_doc,
            document_file_path=file_path,
            expected_beneficiary_data=expected_data
        )
        
        # Update document in database with verification results
        update_data = {
            "ai_verification_status": "verified" if verification_result["verified"] else "flagged",
            "ai_extracted_data": verification_result.get("extracted_data", {}),
            "ai_confidence_score": verification_result.get("confidence_score", 0),
            "ai_issues": verification_result.get("issues", []),
            "ai_verification_details": {
                "verified": verification_result["verified"],
                "confidence_score": verification_result["confidence_score"],
                "document_quality": verification_result.get("document_quality"),
                "authenticity_indicators": verification_result.get("authenticity_indicators", {}),
                "fraud_indicators": verification_result.get("fraud_indicators", []),
                "suggestions": verification_result.get("suggestions", ""),
                "consistency_check": verification_result.get("consistency_check", {}),
                "verified_at": verification_result["verified_at"],
                "verified_by_user": current_user["user_id"]
            }
        }
        
        await documents_collection.update_one(
            {"document_id": document_id},
            {"$set": update_data}
        )
        
        # Log action
        await audit_logs_collection.insert_one({
            "log_id": str(uuid.uuid4()),
            "user_id": current_user["user_id"],
            "action": "AI_DOCUMENT_VERIFICATION",
            "entity_type": "document",
            "entity_id": document_id,
            "timestamp": verification_result["verified_at"],
            "details": {
                "document_type": document_doc.get("document_type"),
                "verified": verification_result["verified"],
                "confidence": verification_result["confidence_score"]
            }
        })
        
        return {
            "success": True,
            "verification": verification_result,
            "message": "Document verification completed successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in document verification endpoint: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Document verification failed: {str(e)}"
        )


@ai_router.post("/batch-verify-documents")
async def batch_verify_documents(
    request: Dict[str, Any],
    current_user: dict = Depends(get_current_user)
):
    """
    Verify multiple documents for a beneficiary
    
    **Request Body:**
    ```json
    {
      "beneficiary_id": "uuid",
      "document_types": ["sc_certificate", "income_proof"]  // Optional: specific types
    }
    ```
    """
    try:
        beneficiary_id = request.get("beneficiary_id")
        specific_types = request.get("document_types")
        
        if not beneficiary_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="beneficiary_id is required"
            )
        
        # Find all documents for beneficiary
        query = {"beneficiary_id": beneficiary_id}
        
        if specific_types:
            query["document_type"] = {"$in": specific_types}
        
        documents = await documents_collection.find(query).to_list(length=100)
        
        if not documents:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No documents found for this beneficiary"
            )
        
        # Verify each document
        results = []
        for doc in documents:
            try:
                # Call single verification endpoint logic
                verification = await verify_document_endpoint(
                    {"document_id": doc["document_id"], "cross_validate": True},
                    current_user
                )
                results.append({
                    "document_id": doc["document_id"],
                    "document_type": doc.get("document_type"),
                    "success": True,
                    "verification": verification["verification"]
                })
            except Exception as e:
                results.append({
                    "document_id": doc["document_id"],
                    "document_type": doc.get("document_type"),
                    "success": False,
                    "error": str(e)
                })
        
        # Summary
        total = len(results)
        verified = sum(1 for r in results if r.get("success") and r.get("verification", {}).get("verified"))
        flagged = sum(1 for r in results if r.get("success") and not r.get("verification", {}).get("verified"))
        errors = sum(1 for r in results if not r.get("success"))
        
        return {
            "success": True,
            "summary": {
                "total_documents": total,
                "verified": verified,
                "flagged": flagged,
                "errors": errors
            },
            "results": results,
            "message": f"Batch verification completed: {verified}/{total} verified"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in batch verification: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Batch verification failed: {str(e)}"
        )




@ai_router.post("/recommend-projects")
async def recommend_projects(
    request: Dict[str, Any],
    current_user: dict = Depends(get_current_user)
):
    """
    Get AI-powered project recommendations for a beneficiary
    
    Analyzes beneficiary profile and matches with suitable GIA projects based on:
    - Skills and education
    - Geographic location
    - Economic needs
    - Feasibility
    - Project availability
    
    **Request Body:**
    ```json
    {
      "beneficiary_id": "uuid",
      "top_n": 10  // Optional, default 10
    }
    ```
    
    **Authentication Required:** Yes
    
    **Roles Allowed:** All authenticated users
    """
    try:
        beneficiary_id = request.get("beneficiary_id")
        top_n = request.get("top_n", 10)
        
        if not beneficiary_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="beneficiary_id is required"
            )
        
        # Validate top_n
        if not isinstance(top_n, int) or top_n < 1 or top_n > 20:
            top_n = 10
        
        # Fetch beneficiary from database
        logger.info(f"Fetching beneficiary {beneficiary_id} for project recommendations")
        beneficiary_doc = await beneficiaries_collection.find_one({"beneficiary_id": beneficiary_id})
        
        if not beneficiary_doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Beneficiary not found: {beneficiary_id}"
            )
        
        # Fetch available projects (active or planned)
        logger.info("Fetching available projects for recommendations")
        projects_cursor = projects_collection.find({
            "status": {"$in": ["active", "planned"]}
        })
        available_projects = await projects_cursor.to_list(length=100)
        
        if not available_projects:
            return {
                "success": True,
                "recommendations": [],
                "analysis_summary": "No active or planned projects are currently available in the system.",
                "recommendation_strategy": "Cannot provide recommendations without available projects.",
                "risk_factors": [],
                "support_needed": [],
                "generated_at": None,
                "message": "No active projects available at this time"
            }
        
        # Get AI recommendations
        logger.info(f"Generating AI recommendations for {len(available_projects)} projects")
        recommendations = await recommend_projects_for_beneficiary(
            beneficiary_data=beneficiary_doc,
            available_projects=available_projects,
            top_n=top_n
        )
        
        # Log action
        await audit_logs_collection.insert_one({
            "log_id": str(uuid.uuid4()),
            "user_id": current_user["user_id"],
            "action": "AI_PROJECT_RECOMMENDATIONS",
            "entity_type": "beneficiary",
            "entity_id": beneficiary_id,
            "timestamp": recommendations["generated_at"],
            "details": {
                "projects_analyzed": len(available_projects),
                "recommendations_count": len(recommendations.get("recommendations", []))
            }
        })
        
        return {
            "success": True,
            "recommendations": recommendations.get("recommendations", []),
            "analysis_summary": recommendations.get("analysis_summary", ""),
            "recommendation_strategy": recommendations.get("recommendation_strategy", ""),
            "risk_factors": recommendations.get("risk_factors", []),
            "support_needed": recommendations.get("support_needed", []),
            "generated_at": recommendations["generated_at"],
            "message": f"Generated {len(recommendations.get('recommendations', []))} project recommendations"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in project recommendations endpoint: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Project recommendations failed: {str(e)}"
        )


@ai_router.post("/query")
async def natural_language_query(
    request: Dict[str, Any],
    current_user: dict = Depends(get_current_user)
):
    """
    Process natural language query and return results
    
    Allows officers to ask questions about system data in plain English.
    AI will understand the query, generate MongoDB queries, and return
    results with human-readable answers and visualization suggestions.
    
    **Request Body:**
    ```json
    {
      "query": "How many beneficiaries are in Maharashtra?"
    }
    ```
    
    **Response:**
    ```json
    {
      "success": true,
      "answer": "There are 1,245 beneficiaries in Maharashtra.",
      "data": [...],
      "visualization_suggestion": {
        "type": "card",
        "title": "Beneficiaries in Maharashtra"
      }
    }
    ```
    
    **Authentication Required:** Yes
    
    **Roles Allowed:** central_admin, state_officer, district_officer, field_worker
    """
    try:
        query = request.get("query", "").strip()
        
        if not query:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Query is required"
            )
        
        # Validate user role
        allowed_roles = [UserRole.CENTRAL_ADMIN, UserRole.STATE_OFFICER, UserRole.DISTRICT_OFFICER, UserRole.FIELD_WORKER]
        if UserRole(current_user["role"]) not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to use query system"
            )
        
        # Prepare user context for role-based filtering
        user_context = {
            "user_id": current_user["user_id"],
            "role": current_user["role"],
            "state": current_user.get("state"),
            "district": current_user.get("district")
        }
        
        # Process query
        logger.info(f"Processing NLQ from user {current_user['user_id']}: {query}")
        result = await process_natural_language_query(query, user_context)
        
        # Log action
        await audit_logs_collection.insert_one({
            "log_id": str(uuid.uuid4()),
            "user_id": current_user["user_id"],
            "action": "NATURAL_LANGUAGE_QUERY",
            "entity_type": "system",
            "entity_id": "nlq",
            "timestamp": result["processed_at"],
            "details": {
                "query": query,
                "collection": result.get("collection"),
                "query_type": result.get("query_type"),
                "result_count": result.get("data_count", 0)
            }
        })
        
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in natural language query endpoint: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Query processing failed: {str(e)}"
        )


@ai_router.post("/detect-fraud")
async def detect_fraud(
    request: Dict[str, Any],
    current_user: dict = Depends(get_current_user)
):
    """
    Detect fraud patterns for a beneficiary
    
    Performs comprehensive fraud analysis including:
    - Duplicate registration detection
    - Document fraud indicators
    - Suspicious data patterns
    - Similar records identification
    - AI-powered risk assessment
    
    **Request Body:**
    ```json
    {
      "beneficiary_id": "uuid"
    }
    ```
    
    **Response:**
    ```json
    {
      "success": true,
      "fraud_risk_score": 75,
      "alert_level": "HIGH",
      "flags": [...],
      "similar_records": [...],
      "recommendation": {...}
    }
    ```
    
    **Authentication Required:** Yes
    
    **Roles Allowed:** central_admin, state_officer, district_officer
    """
    try:
        beneficiary_id = request.get("beneficiary_id")
        
        if not beneficiary_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="beneficiary_id is required"
            )
        
        # Only admins and officers can run fraud detection
        allowed_roles = [UserRole.CENTRAL_ADMIN, UserRole.STATE_OFFICER, UserRole.DISTRICT_OFFICER]
        if UserRole(current_user["role"]) not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to run fraud detection"
            )
        
        # Fetch beneficiary
        logger.info(f"Fetching beneficiary {beneficiary_id} for fraud detection")
        beneficiary_doc = await beneficiaries_collection.find_one({"beneficiary_id": beneficiary_id})
        
        if not beneficiary_doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Beneficiary not found: {beneficiary_id}"
            )
        
        # Perform fraud detection
        logger.info(f"Running fraud detection for beneficiary {beneficiary_id}")
        fraud_result = await detect_fraud_patterns(beneficiary_id, beneficiary_doc)
        
        # Store fraud check result in beneficiary record
        await beneficiaries_collection.update_one(
            {"beneficiary_id": beneficiary_id},
            {
                "$set": {
                    "fraud_check": {
                        "last_checked": fraud_result["checked_at"],
                        "risk_score": fraud_result["fraud_risk_score"],
                        "alert_level": fraud_result["alert_level"],
                        "flags_count": len(fraud_result["flags"]),
                        "checked_by": current_user["user_id"]
                    }
                }
            }
        )
        
        # Log action
        await audit_logs_collection.insert_one({
            "log_id": str(uuid.uuid4()),
            "user_id": current_user["user_id"],
            "action": "FRAUD_DETECTION_RUN",
            "entity_type": "beneficiary",
            "entity_id": beneficiary_id,
            "timestamp": fraud_result["checked_at"],
            "details": {
                "risk_score": fraud_result["fraud_risk_score"],
                "alert_level": fraud_result["alert_level"],
                "flags_count": len(fraud_result["flags"]),
                "similar_records_found": len(fraud_result["similar_records"])
            }
        })
        
        # If CRITICAL alert, notify admins (future enhancement: send notifications)
        if fraud_result["alert_level"] == "CRITICAL":
            logger.warning(f"CRITICAL FRAUD ALERT for beneficiary {beneficiary_id}: Score {fraud_result['fraud_risk_score']}")
            # TODO: Send notifications to admins
        
        return {
            "success": True,
            **fraud_result,
            "message": f"Fraud detection completed. Risk Level: {fraud_result['alert_level']}"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in fraud detection endpoint: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Fraud detection failed: {str(e)}"
        )


@ai_router.get("/fraud-alerts")
async def get_fraud_alerts(
    alert_level: str = None,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    """
    Get list of beneficiaries with fraud alerts
    
    **Query Parameters:**
    - alert_level: Filter by alert level (LOW/MEDIUM/HIGH/CRITICAL)
    - limit: Maximum results (default 50)
    
    **Authentication Required:** Yes
    
    **Roles Allowed:** central_admin, state_officer, district_officer
    """
    try:
        # Only admins and officers can view fraud alerts
        allowed_roles = [UserRole.CENTRAL_ADMIN, UserRole.STATE_OFFICER, UserRole.DISTRICT_OFFICER]
        if UserRole(current_user["role"]) not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to view fraud alerts"
            )
        
        # Build query
        query = {"fraud_check": {"$exists": True}}
        
        if alert_level:
            query["fraud_check.alert_level"] = alert_level.upper()
        
        # Apply role-based filtering
        user_role = current_user["role"]
        if user_role == "state_officer" and current_user.get("state"):
            query["state"] = current_user["state"]
        elif user_role == "district_officer" and current_user.get("district"):
            query["district"] = current_user["district"]
        
        # Fetch beneficiaries with fraud alerts
        cursor = beneficiaries_collection.find(query).sort("fraud_check.risk_score", -1).limit(limit)
        fraud_alerts = await cursor.to_list(length=limit)
        
        # Format response
        results = []
        for beneficiary in fraud_alerts:
            fraud_check = beneficiary.get("fraud_check", {})
            results.append({
                "beneficiary_id": beneficiary.get("beneficiary_id"),
                "name": beneficiary.get("personal_info", {}).get("name"),
                "district": beneficiary.get("district"),
                "state": beneficiary.get("state"),
                "risk_score": fraud_check.get("risk_score", 0),
                "alert_level": fraud_check.get("alert_level", "UNKNOWN"),
                "flags_count": fraud_check.get("flags_count", 0),
                "last_checked": fraud_check.get("last_checked"),
                "verification_status": beneficiary.get("verification_status")
            })
        
        return {
            "success": True,
            "alerts": results,
            "count": len(results),
            "message": f"Found {len(results)} beneficiaries with fraud alerts"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching fraud alerts: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch fraud alerts: {str(e)}"
        )
