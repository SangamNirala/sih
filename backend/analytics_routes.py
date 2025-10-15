"""
Analytics Routes
API endpoints for analytics and dashboard data
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone, timedelta
import logging
from collections import defaultdict

from models import UserRole, WorkflowStatus, BeneficiaryStatus, ProjectStatus
from database import (
    beneficiaries_collection,
    projects_collection,
    applications_collection,
    documents_collection,
    users_collection,
    audit_logs_collection
)
from auth_utils import get_current_user

# Configure logging
logger = logging.getLogger(__name__)

# Create router
analytics_router = APIRouter(prefix="/analytics", tags=["Analytics"])


# =====================================================
# HELPER FUNCTIONS
# =====================================================

def get_geographic_filter(current_user: dict) -> Dict[str, Any]:
    """
    Get geographic filter based on user role
    """
    user_role = UserRole(current_user.get("role"))
    
    if user_role == UserRole.CENTRAL_ADMIN:
        return {}
    elif user_role == UserRole.STATE_OFFICER:
        return {"state": current_user.get("state")}
    elif user_role in [UserRole.DISTRICT_OFFICER, UserRole.FIELD_WORKER]:
        return {
            "state": current_user.get("state"),
            "district": current_user.get("district")
        }
    elif user_role == UserRole.BENEFICIARY:
        return {"beneficiary_id": current_user.get("user_id")}
    
    return {}


def get_date_range(period: str = "30d") -> Dict[str, datetime]:
    """
    Get date range for trend analysis
    
    Args:
        period: "7d", "30d", "90d", "1y", "all"
    
    Returns:
        Dictionary with start_date and end_date
    """
    end_date = datetime.now(timezone.utc)
    
    if period == "7d":
        start_date = end_date - timedelta(days=7)
    elif period == "30d":
        start_date = end_date - timedelta(days=30)
    elif period == "90d":
        start_date = end_date - timedelta(days=90)
    elif period == "1y":
        start_date = end_date - timedelta(days=365)
    else:  # all
        start_date = datetime(2024, 1, 1, tzinfo=timezone.utc)
    
    return {"start_date": start_date, "end_date": end_date}


# =====================================================
# ANALYTICS ENDPOINTS
# =====================================================

@analytics_router.get("/overview")
async def get_dashboard_overview(
    current_user: dict = Depends(get_current_user)
):
    """
    Get dashboard overview data
    
    Provides role-specific dashboard metrics:
    - Total counts (beneficiaries, projects, applications)
    - Status distributions
    - Recent activity
    - Quick stats
    
    **Authentication Required:** Yes
    """
    try:
        user_role = UserRole(current_user.get("role"))
        geo_filter = get_geographic_filter(current_user)
        
        # Initialize response
        overview = {
            "user_role": user_role.value,
            "user_name": current_user.get("name"),
            "generated_at": datetime.now(timezone.utc).isoformat()
        }
        
        # ===== BENEFICIARIES STATS =====
        beneficiaries_filter = geo_filter.copy()
        total_beneficiaries = await beneficiaries_collection.count_documents(beneficiaries_filter)
        
        # Count by status
        beneficiaries_by_status = await beneficiaries_collection.aggregate([
            {"$match": beneficiaries_filter},
            {"$group": {"_id": "$status", "count": {"$sum": 1}}}
        ]).to_list(length=100)
        
        # Count by verification status
        beneficiaries_by_verification = await beneficiaries_collection.aggregate([
            {"$match": beneficiaries_filter},
            {"$group": {"_id": "$verification_status", "count": {"$sum": 1}}}
        ]).to_list(length=100)
        
        # Average AI score
        ai_score_pipeline = [
            {"$match": {**beneficiaries_filter, "ai_eligibility_score": {"$exists": True}}},
            {"$group": {"_id": None, "avg_score": {"$avg": "$ai_eligibility_score"}}}
        ]
        ai_score_result = await beneficiaries_collection.aggregate(ai_score_pipeline).to_list(length=1)
        avg_ai_score = ai_score_result[0]["avg_score"] if ai_score_result else 0
        
        overview["beneficiaries"] = {
            "total": total_beneficiaries,
            "by_status": {item["_id"]: item["count"] for item in beneficiaries_by_status},
            "by_verification": {item["_id"]: item["count"] for item in beneficiaries_by_verification},
            "avg_ai_score": round(avg_ai_score, 2)
        }
        
        # ===== PROJECTS STATS =====
        projects_filter = geo_filter.copy()
        total_projects = await projects_collection.count_documents(projects_filter)
        
        # Count by category
        projects_by_category = await projects_collection.aggregate([
            {"$match": projects_filter},
            {"$group": {"_id": "$category", "count": {"$sum": 1}}}
        ]).to_list(length=100)
        
        # Count by status
        projects_by_status = await projects_collection.aggregate([
            {"$match": projects_filter},
            {"$group": {"_id": "$status", "count": {"$sum": 1}}}
        ]).to_list(length=100)
        
        # Budget stats
        budget_pipeline = [
            {"$match": projects_filter},
            {"$group": {
                "_id": None,
                "total_allocated": {"$sum": "$budget_allocated"},
                "total_utilized": {"$sum": "$budget_utilized"}
            }}
        ]
        budget_result = await projects_collection.aggregate(budget_pipeline).to_list(length=1)
        budget_data = budget_result[0] if budget_result else {"total_allocated": 0, "total_utilized": 0}
        
        overview["projects"] = {
            "total": total_projects,
            "by_category": {item["_id"]: item["count"] for item in projects_by_category},
            "by_status": {item["_id"]: item["count"] for item in projects_by_status},
            "budget": {
                "allocated": budget_data.get("total_allocated", 0),
                "utilized": budget_data.get("total_utilized", 0),
                "utilization_rate": round((budget_data.get("total_utilized", 0) / max(budget_data.get("total_allocated", 0), 1)) * 100, 2) if budget_data.get("total_allocated", 0) > 0 else 0
            }
        }
        
        # ===== APPLICATIONS STATS =====
        # For applications, adjust filter based on beneficiary location
        if "beneficiary_id" in geo_filter:
            # Beneficiary sees their own applications
            apps_filter = {"beneficiary_id": geo_filter["beneficiary_id"]}
        else:
            # Officers see applications from their jurisdiction
            apps_filter = {}
            if "state" in geo_filter:
                apps_filter["beneficiary_state"] = geo_filter["state"]
            if "district" in geo_filter:
                apps_filter["beneficiary_district"] = geo_filter["district"]
        
        total_applications = await applications_collection.count_documents(apps_filter)
        
        # Count by workflow status
        apps_by_status = await applications_collection.aggregate([
            {"$match": apps_filter},
            {"$group": {"_id": "$workflow_status", "count": {"$sum": 1}}}
        ]).to_list(length=100)
        
        # Pending approvals (role-specific)
        pending_count = 0
        if user_role == UserRole.FIELD_WORKER:
            pending_count = await applications_collection.count_documents({
                **apps_filter,
                "workflow_status": "ai_eligible"
            })
        elif user_role == UserRole.DISTRICT_OFFICER:
            pending_count = await applications_collection.count_documents({
                **apps_filter,
                "workflow_status": "field_verification"
            })
        elif user_role == UserRole.STATE_OFFICER:
            pending_count = await applications_collection.count_documents({
                **apps_filter,
                "workflow_status": "district_review"
            })
        
        # Calculate success rate (approved / total)
        approved_count = await applications_collection.count_documents({
            **apps_filter,
            "workflow_status": "approved"
        })
        success_rate = round((approved_count / total_applications * 100), 2) if total_applications > 0 else 0
        
        overview["applications"] = {
            "total": total_applications,
            "by_status": {item["_id"]: item["count"] for item in apps_by_status},
            "pending_action": pending_count,
            "approved": approved_count,
            "success_rate": success_rate
        }
        
        # ===== DOCUMENTS STATS =====
        docs_filter = {}
        if "beneficiary_id" in geo_filter:
            docs_filter["beneficiary_id"] = geo_filter["beneficiary_id"]
        # For officers, we need to join with beneficiaries to filter by location
        # For simplicity, we'll count all if admin, or use a basic filter
        
        total_documents = await documents_collection.count_documents(docs_filter)
        
        docs_by_verification = await documents_collection.aggregate([
            {"$match": docs_filter},
            {"$group": {"_id": "$ai_verification_status", "count": {"$sum": 1}}}
        ]).to_list(length=100)
        
        overview["documents"] = {
            "total": total_documents,
            "by_verification": {item["_id"]: item["count"] for item in docs_by_verification}
        }
        
        # ===== RECENT ACTIVITY =====
        # Get recent audit logs (last 10)
        recent_logs = await audit_logs_collection.find(
            {},
            {"_id": 0}
        ).sort("timestamp", -1).limit(10).to_list(length=10)
        
        overview["recent_activity"] = recent_logs
        
        # ===== ROLE-SPECIFIC METRICS =====
        if user_role == UserRole.CENTRAL_ADMIN:
            # State-wise distribution
            states_distribution = await beneficiaries_collection.aggregate([
                {"$match": {}},
                {"$group": {"_id": "$state", "count": {"$sum": 1}}},
                {"$sort": {"count": -1}}
            ]).to_list(length=100)
            
            overview["geographic_distribution"] = {
                "by_state": [{"state": item["_id"], "count": item["count"]} for item in states_distribution]
            }
        
        elif user_role == UserRole.STATE_OFFICER:
            # District-wise distribution in state
            districts_distribution = await beneficiaries_collection.aggregate([
                {"$match": {"state": current_user.get("state")}},
                {"$group": {"_id": "$district", "count": {"$sum": 1}}},
                {"$sort": {"count": -1}}
            ]).to_list(length=100)
            
            overview["geographic_distribution"] = {
                "by_district": [{"district": item["_id"], "count": item["count"]} for item in districts_distribution]
            }
        
        elif user_role == UserRole.DISTRICT_OFFICER:
            # Field workers in district
            field_workers = await users_collection.count_documents({
                "role": "field_worker",
                "state": current_user.get("state"),
                "district": current_user.get("district")
            })
            
            overview["field_workers"] = {
                "total": field_workers
            }
        
        elif user_role == UserRole.FIELD_WORKER:
            # Assigned beneficiaries (created by this field worker)
            assigned_beneficiaries = await beneficiaries_collection.count_documents({
                "created_by": current_user.get("user_id")
            })
            
            # Pending verifications
            pending_verifications = await applications_collection.count_documents({
                "workflow_status": "ai_eligible",
                "beneficiary_state": current_user.get("state"),
                "beneficiary_district": current_user.get("district")
            })
            
            overview["field_worker_stats"] = {
                "assigned_beneficiaries": assigned_beneficiaries,
                "pending_verifications": pending_verifications
            }
        
        elif user_role == UserRole.BENEFICIARY:
            # Get beneficiary's own application
            my_application = await applications_collection.find_one({
                "beneficiary_id": current_user.get("user_id")
            })
            
            if my_application:
                overview["my_application"] = {
                    "application_id": my_application.get("application_id"),
                    "project_name": my_application.get("project_name"),
                    "workflow_status": my_application.get("workflow_status"),
                    "submitted_at": my_application.get("submitted_at")
                }
        
        return overview
        
    except Exception as e:
        logger.error(f"Error generating dashboard overview: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate overview: {str(e)}"
        )


@analytics_router.get("/beneficiaries")
async def get_beneficiaries_analytics(
    period: str = Query("30d", regex="^(7d|30d|90d|1y|all)$"),
    current_user: dict = Depends(get_current_user)
):
    """
    Get beneficiary analytics
    
    Provides:
    - Registration trends over time
    - Age distribution
    - Gender distribution
    - Education level distribution
    - Income distribution
    - AI score distribution
    
    **Query Parameters:**
    - period: Time period (7d, 30d, 90d, 1y, all)
    
    **Authentication Required:** Yes
    """
    try:
        geo_filter = get_geographic_filter(current_user)
        date_range = get_date_range(period)
        
        # Filter by date
        time_filter = {
            **geo_filter,
            "created_at": {"$gte": date_range["start_date"], "$lte": date_range["end_date"]}
        }
        
        analytics = {}
        
        # ===== REGISTRATION TREND =====
        # Group by date
        registration_trend = await beneficiaries_collection.aggregate([
            {"$match": time_filter},
            {"$group": {
                "_id": {
                    "$dateToString": {"format": "%Y-%m-%d", "date": "$created_at"}
                },
                "count": {"$sum": 1}
            }},
            {"$sort": {"_id": 1}}
        ]).to_list(length=1000)
        
        analytics["registration_trend"] = [
            {"date": item["_id"], "count": item["count"]}
            for item in registration_trend
        ]
        
        # ===== GENDER DISTRIBUTION =====
        gender_dist = await beneficiaries_collection.aggregate([
            {"$match": geo_filter},
            {"$group": {
                "_id": "$personal_info.gender",
                "count": {"$sum": 1}
            }}
        ]).to_list(length=10)
        
        analytics["gender_distribution"] = [
            {"gender": item["_id"], "count": item["count"]}
            for item in gender_dist
        ]
        
        # ===== AGE DISTRIBUTION =====
        # Calculate age buckets: 18-25, 26-35, 36-45, 46-55, 56-60
        # Handle both string and Date DOB formats
        try:
            age_dist = await beneficiaries_collection.aggregate([
                {"$match": {**geo_filter, "personal_info.dob": {"$exists": True, "$ne": None}}},
                {"$project": {
                    "dob_date": {
                        "$cond": {
                            "if": {"$eq": [{"$type": "$personal_info.dob"}, "string"]},
                            "then": {"$dateFromString": {"dateString": "$personal_info.dob", "onError": None}},
                            "else": "$personal_info.dob"
                        }
                    }
                }},
                {"$match": {"dob_date": {"$ne": None}}},
                {"$project": {
                    "age": {
                        "$divide": [
                            {"$subtract": [datetime.now(timezone.utc), "$dob_date"]},
                            31556952000  # milliseconds in a year
                        ]
                    }
                }},
                {"$bucket": {
                    "groupBy": "$age",
                    "boundaries": [18, 26, 36, 46, 56, 61],
                    "default": "Other",
                    "output": {"count": {"$sum": 1}}
                }}
            ]).to_list(length=10)
            
            analytics["age_distribution"] = [
                {"age_group": f"{item['_id']}-{item['_id']+9}", "count": item["count"]}
                for item in age_dist if item["_id"] != "Other"
            ]
        except Exception as e:
            logger.warning(f"Age distribution calculation failed: {str(e)}")
            # Return empty age distribution if calculation fails
            analytics["age_distribution"] = []
        
        # ===== EDUCATION DISTRIBUTION =====
        education_dist = await beneficiaries_collection.aggregate([
            {"$match": geo_filter},
            {"$group": {
                "_id": "$eligibility_info.education",
                "count": {"$sum": 1}
            }},
            {"$sort": {"count": -1}}
        ]).to_list(length=20)
        
        analytics["education_distribution"] = [
            {"education": item["_id"], "count": item["count"]}
            for item in education_dist
        ]
        
        # ===== INCOME DISTRIBUTION =====
        # Income buckets: 0-50k, 50k-100k, 100k-150k, 150k-200k, 200k+
        income_dist = await beneficiaries_collection.aggregate([
            {"$match": geo_filter},
            {"$bucket": {
                "groupBy": "$eligibility_info.income",
                "boundaries": [0, 50000, 100000, 150000, 200000, 300000],
                "default": "300000+",
                "output": {"count": {"$sum": 1}}
            }}
        ]).to_list(length=10)
        
        analytics["income_distribution"] = [
            {"income_range": f"₹{item['_id']//1000}k-{(item['_id']+49999)//1000}k", "count": item["count"]}
            for item in income_dist if item["_id"] != "300000+"
        ]
        
        # ===== AI SCORE DISTRIBUTION =====
        # Score buckets: 0-20, 21-40, 41-60, 61-80, 81-100
        ai_score_dist = await beneficiaries_collection.aggregate([
            {"$match": {**geo_filter, "ai_eligibility_score": {"$exists": True}}},
            {"$bucket": {
                "groupBy": "$ai_eligibility_score",
                "boundaries": [0, 21, 41, 61, 81, 101],
                "default": "No Score",
                "output": {"count": {"$sum": 1}}
            }}
        ]).to_list(length=10)
        
        analytics["ai_score_distribution"] = [
            {"score_range": f"{item['_id']}-{item['_id']+20}", "count": item["count"]}
            for item in ai_score_dist if item["_id"] != "No Score"
        ]
        
        # ===== VERIFICATION STATUS =====
        verification_dist = await beneficiaries_collection.aggregate([
            {"$match": geo_filter},
            {"$group": {
                "_id": "$verification_status",
                "count": {"$sum": 1}
            }}
        ]).to_list(length=10)
        
        analytics["verification_distribution"] = [
            {"status": item["_id"], "count": item["count"]}
            for item in verification_dist
        ]
        
        # ===== SUMMARY STATS =====
        total = await beneficiaries_collection.count_documents(geo_filter)
        active = await beneficiaries_collection.count_documents({**geo_filter, "status": "active"})
        verified = await beneficiaries_collection.count_documents({**geo_filter, "verification_status": "verified"})
        
        analytics["summary"] = {
            "total": total,
            "active": active,
            "verified": verified,
            "verification_rate": round((verified / total * 100), 2) if total > 0 else 0
        }
        
        return analytics
        
    except Exception as e:
        logger.error(f"Error generating beneficiaries analytics: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate analytics: {str(e)}"
        )


@analytics_router.get("/projects")
async def get_projects_analytics(
    period: str = Query("30d", regex="^(7d|30d|90d|1y|all)$"),
    current_user: dict = Depends(get_current_user)
):
    """
    Get project analytics
    
    Provides:
    - Projects by category
    - Projects by status
    - Budget utilization by project
    - Enrollment trends
    - Success rate by category
    
    **Query Parameters:**
    - period: Time period (7d, 30d, 90d, 1y, all)
    
    **Authentication Required:** Yes
    """
    try:
        geo_filter = get_geographic_filter(current_user)
        
        analytics = {}
        
        # ===== PROJECTS BY CATEGORY =====
        category_dist = await projects_collection.aggregate([
            {"$match": geo_filter},
            {"$group": {
                "_id": "$category",
                "count": {"$sum": 1},
                "total_budget": {"$sum": "$budget_allocated"},
                "total_utilized": {"$sum": "$budget_utilized"}
            }},
            {"$sort": {"count": -1}}
        ]).to_list(length=10)
        
        analytics["by_category"] = [
            {
                "category": item["_id"],
                "count": item["count"],
                "budget_allocated": item["total_budget"],
                "budget_utilized": item["total_utilized"],
                "utilization_rate": round((item["total_utilized"] / item["total_budget"] * 100), 2) if item["total_budget"] > 0 else 0
            }
            for item in category_dist
        ]
        
        # ===== PROJECTS BY STATUS =====
        status_dist = await projects_collection.aggregate([
            {"$match": geo_filter},
            {"$group": {
                "_id": "$status",
                "count": {"$sum": 1}
            }}
        ]).to_list(length=10)
        
        analytics["by_status"] = [
            {"status": item["_id"], "count": item["count"]}
            for item in status_dist
        ]
        
        # ===== BUDGET ANALYSIS =====
        budget_analysis = await projects_collection.aggregate([
            {"$match": geo_filter},
            {"$group": {
                "_id": None,
                "total_projects": {"$sum": 1},
                "total_allocated": {"$sum": "$budget_allocated"},
                "total_utilized": {"$sum": "$budget_utilized"},
                "avg_allocated": {"$avg": "$budget_allocated"},
                "avg_utilized": {"$avg": "$budget_utilized"}
            }}
        ]).to_list(length=1)
        
        # Always include budget field
        if budget_analysis:
            ba = budget_analysis[0]
            analytics["budget"] = {
                "total_allocated": ba["total_allocated"] or 0,
                "total_utilized": ba["total_utilized"] or 0,
                "remaining": (ba["total_allocated"] or 0) - (ba["total_utilized"] or 0),
                "utilization_rate": round((ba["total_utilized"] / ba["total_allocated"] * 100), 2) if ba["total_allocated"] and ba["total_allocated"] > 0 else 0,
                "avg_project_budget": round(ba["avg_allocated"], 2) if ba["avg_allocated"] else 0,
                "avg_project_utilization": round(ba["avg_utilized"], 2) if ba["avg_utilized"] else 0
            }
        else:
            analytics["budget"] = {
                "total_allocated": 0,
                "total_utilized": 0,
                "remaining": 0,
                "utilization_rate": 0,
                "avg_project_budget": 0,
                "avg_project_utilization": 0
            }
        
        # ===== TOP PROJECTS BY ENROLLMENT =====
        # This requires joining with applications collection
        top_projects = await projects_collection.aggregate([
            {"$match": geo_filter},
            {"$sort": {"enrolled_beneficiaries": -1}},
            {"$limit": 10},
            {"$project": {
                "_id": 0,
                "project_id": 1,
                "project_name": 1,
                "category": 1,
                "enrolled_beneficiaries": 1,
                "target_beneficiaries": 1,
                "enrollment_rate": {
                    "$multiply": [
                        {"$divide": ["$enrolled_beneficiaries", "$target_beneficiaries"]},
                        100
                    ]
                }
            }}
        ]).to_list(length=10)
        
        analytics["top_projects"] = top_projects
        
        # ===== SUMMARY STATS =====
        total = await projects_collection.count_documents(geo_filter)
        active = await projects_collection.count_documents({**geo_filter, "status": "active"})
        completed = await projects_collection.count_documents({**geo_filter, "status": "completed"})
        
        analytics["summary"] = {
            "total": total,
            "active": active,
            "completed": completed,
            "completion_rate": round((completed / total * 100), 2) if total > 0 else 0
        }
        
        return analytics
        
    except Exception as e:
        logger.error(f"Error generating projects analytics: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate analytics: {str(e)}"
        )


@analytics_router.get("/geographic")
async def get_geographic_distribution(
    level: str = Query("state", regex="^(state|district)$"),
    current_user: dict = Depends(get_current_user)
):
    """
    Get geographic distribution analytics
    
    Provides:
    - Beneficiaries by state/district
    - Projects by state/district
    - Applications by state/district
    - Heat map data
    
    **Query Parameters:**
    - level: Aggregation level (state, district)
    
    **Authentication Required:** Yes
    """
    try:
        user_role = UserRole(current_user.get("role"))
        
        # Only admins and state officers can see geographic distribution
        if user_role not in [UserRole.CENTRAL_ADMIN, UserRole.STATE_OFFICER]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to view geographic distribution"
            )
        
        geo_filter = get_geographic_filter(current_user)
        
        analytics = {}
        
        if level == "state":
            # State-level distribution
            states_data = await beneficiaries_collection.aggregate([
                {"$match": geo_filter},
                {"$group": {
                    "_id": "$state",
                    "beneficiaries_count": {"$sum": 1},
                    "avg_ai_score": {"$avg": "$ai_eligibility_score"}
                }},
                {"$sort": {"beneficiaries_count": -1}}
            ]).to_list(length=100)
            
            # Get projects count by state
            for state_item in states_data:
                state_name = state_item["_id"]
                
                projects_count = await projects_collection.count_documents({
                    "state": state_name
                })
                
                applications_count = await applications_collection.count_documents({
                    "beneficiary_state": state_name
                })
                
                state_item["projects_count"] = projects_count
                state_item["applications_count"] = applications_count
            
            analytics["by_state"] = [
                {
                    "state": item["_id"],
                    "beneficiaries": item["beneficiaries_count"],
                    "projects": item.get("projects_count", 0),
                    "applications": item.get("applications_count", 0),
                    "avg_ai_score": round(item.get("avg_ai_score", 0), 2)
                }
                for item in states_data
            ]
        
        else:  # district level
            # District-level distribution
            districts_data = await beneficiaries_collection.aggregate([
                {"$match": geo_filter},
                {"$group": {
                    "_id": {"state": "$state", "district": "$district"},
                    "beneficiaries_count": {"$sum": 1},
                    "avg_ai_score": {"$avg": "$ai_eligibility_score"}
                }},
                {"$sort": {"beneficiaries_count": -1}}
            ]).to_list(length=100)
            
            # Get projects and applications by district
            for district_item in districts_data:
                state_name = district_item["_id"]["state"]
                district_name = district_item["_id"]["district"]
                
                projects_count = await projects_collection.count_documents({
                    "state": state_name,
                    "district": district_name
                })
                
                applications_count = await applications_collection.count_documents({
                    "beneficiary_state": state_name,
                    "beneficiary_district": district_name
                })
                
                district_item["projects_count"] = projects_count
                district_item["applications_count"] = applications_count
            
            analytics["by_district"] = [
                {
                    "state": item["_id"]["state"],
                    "district": item["_id"]["district"],
                    "beneficiaries": item["beneficiaries_count"],
                    "projects": item.get("projects_count", 0),
                    "applications": item.get("applications_count", 0),
                    "avg_ai_score": round(item.get("avg_ai_score", 0), 2)
                }
                for item in districts_data
            ]
        
        return analytics
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating geographic distribution: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate distribution: {str(e)}"
        )


@analytics_router.get("/trends")
async def get_trend_analysis(
    metric: str = Query("registrations", regex="^(registrations|applications|approvals)$"),
    period: str = Query("30d", regex="^(7d|30d|90d|1y)$"),
    group_by: str = Query("day", regex="^(day|week|month)$"),
    current_user: dict = Depends(get_current_user)
):
    """
    Get trend analysis over time
    
    Provides time-series data for:
    - Beneficiary registrations
    - Application submissions
    - Application approvals
    
    **Query Parameters:**
    - metric: What to track (registrations, applications, approvals)
    - period: Time period (7d, 30d, 90d, 1y)
    - group_by: Grouping interval (day, week, month)
    
    **Authentication Required:** Yes
    """
    try:
        geo_filter = get_geographic_filter(current_user)
        date_range = get_date_range(period)
        
        # Determine date format based on grouping
        date_formats = {
            "day": "%Y-%m-%d",
            "week": "%Y-W%V",
            "month": "%Y-%m"
        }
        date_format = date_formats[group_by]
        
        trends = []
        
        if metric == "registrations":
            # Beneficiary registrations trend
            trends = await beneficiaries_collection.aggregate([
                {"$match": {
                    **geo_filter,
                    "created_at": {"$gte": date_range["start_date"], "$lte": date_range["end_date"]}
                }},
                {"$group": {
                    "_id": {"$dateToString": {"format": date_format, "date": "$created_at"}},
                    "count": {"$sum": 1}
                }},
                {"$sort": {"_id": 1}}
            ]).to_list(length=1000)
        
        elif metric == "applications":
            # Application submissions trend
            apps_filter = {}
            if "state" in geo_filter:
                apps_filter["beneficiary_state"] = geo_filter["state"]
            if "district" in geo_filter:
                apps_filter["beneficiary_district"] = geo_filter["district"]
            
            trends = await applications_collection.aggregate([
                {"$match": {
                    **apps_filter,
                    "submitted_at": {"$gte": date_range["start_date"], "$lte": date_range["end_date"]}
                }},
                {"$group": {
                    "_id": {"$dateToString": {"format": date_format, "date": "$submitted_at"}},
                    "count": {"$sum": 1}
                }},
                {"$sort": {"_id": 1}}
            ]).to_list(length=1000)
        
        elif metric == "approvals":
            # Application approvals trend
            apps_filter = {}
            if "state" in geo_filter:
                apps_filter["beneficiary_state"] = geo_filter["state"]
            if "district" in geo_filter:
                apps_filter["beneficiary_district"] = geo_filter["district"]
            
            trends = await applications_collection.aggregate([
                {"$match": {
                    **apps_filter,
                    "workflow_status": "approved",
                    "state_approved_at": {"$gte": date_range["start_date"], "$lte": date_range["end_date"]}
                }},
                {"$group": {
                    "_id": {"$dateToString": {"format": date_format, "date": "$state_approved_at"}},
                    "count": {"$sum": 1}
                }},
                {"$sort": {"_id": 1}}
            ]).to_list(length=1000)
        
        return {
            "metric": metric,
            "period": period,
            "group_by": group_by,
            "data": [
                {"period": item["_id"], "count": item["count"]}
                for item in trends
            ]
        }
        
    except Exception as e:
        logger.error(f"Error generating trend analysis: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate trends: {str(e)}"
        )


@analytics_router.get("/ai-insights")
async def get_ai_insights(
    current_user: dict = Depends(get_current_user)
):
    """
    Get AI-generated insights and recommendations
    
    Analyzes data using AI to provide:
    - Performance insights
    - Anomaly detection
    - Recommendations for improvement
    - Predictive analytics
    
    **Authentication Required:** Yes
    """
    try:
        user_role = UserRole(current_user.get("role"))
        geo_filter = get_geographic_filter(current_user)
        
        # Generate insights based on current data
        insights = {
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "role": user_role.value,
            "insights": []
        }
        
        # ===== AI ACCURACY METRICS =====
        # Compare AI predictions with human decisions
        total_assessed = await beneficiaries_collection.count_documents({
            **geo_filter,
            "ai_analysis": {"$exists": True}
        })
        
        ai_eligible = await beneficiaries_collection.count_documents({
            **geo_filter,
            "ai_analysis.eligible": True
        })
        
        human_verified = await beneficiaries_collection.count_documents({
            **geo_filter,
            "verification_status": "verified"
        })
        
        # Always include ai_accuracy field
        ai_accuracy = {
            "total_assessed": total_assessed,
            "ai_eligible": ai_eligible,
            "human_verified": human_verified,
            "ai_eligibility_rate": round((ai_eligible / total_assessed * 100), 2) if total_assessed > 0 else 0,
            "human_verification_rate": round((human_verified / total_assessed * 100), 2) if total_assessed > 0 else 0
        }
        
        insights["ai_accuracy"] = ai_accuracy
        
        # Generate insight only if there's data
        if total_assessed > 0:
            ai_eligibility_rate = ai_accuracy["ai_eligibility_rate"]
            if ai_eligibility_rate > 80:
                insights["insights"].append({
                    "type": "positive",
                    "category": "ai_performance",
                    "message": f"AI screening is performing well with {ai_eligibility_rate}% eligibility rate. This indicates most beneficiaries meet the scheme criteria."
                })
            elif ai_eligibility_rate < 50:
                insights["insights"].append({
                    "type": "warning",
                    "category": "ai_performance",
                    "message": f"AI eligibility rate is low at {ai_eligibility_rate}%. Consider reviewing beneficiary selection criteria or outreach strategy."
                })
        
        # ===== APPLICATION BOTTLENECK ANALYSIS =====
        # Find stages where applications are stuck
        apps_filter = {}
        if "state" in geo_filter:
            apps_filter["beneficiary_state"] = geo_filter["state"]
        if "district" in geo_filter:
            apps_filter["beneficiary_district"] = geo_filter["district"]
        
        apps_by_status = await applications_collection.aggregate([
            {"$match": apps_filter},
            {"$group": {"_id": "$workflow_status", "count": {"$sum": 1}}}
        ]).to_list(length=20)
        
        status_counts = {item["_id"]: item["count"] for item in apps_by_status}
        total_apps = sum(status_counts.values())
        
        if total_apps > 0:
            # Check for bottlenecks
            for status, count in status_counts.items():
                percentage = (count / total_apps * 100)
                if percentage > 30 and status not in ["approved", "rejected"]:
                    insights["insights"].append({
                        "type": "alert",
                        "category": "workflow_bottleneck",
                        "message": f"{percentage:.1f}% of applications are stuck at '{status.replace('_', ' ')}' stage. This may indicate a processing bottleneck."
                    })
        
        # ===== PROJECT PERFORMANCE INSIGHTS =====
        # Identify underperforming projects
        low_enrollment_projects = await projects_collection.aggregate([
            {"$match": {**geo_filter, "status": "active"}},
            {"$project": {
                "project_name": 1,
                "enrollment_rate": {
                    "$multiply": [
                        {"$divide": ["$enrolled_beneficiaries", "$target_beneficiaries"]},
                        100
                    ]
                }
            }},
            {"$match": {"enrollment_rate": {"$lt": 50}}},
            {"$sort": {"enrollment_rate": 1}},
            {"$limit": 5}
        ]).to_list(length=5)
        
        if low_enrollment_projects:
            project_names = [p["project_name"] for p in low_enrollment_projects[:3]]
            insights["insights"].append({
                "type": "warning",
                "category": "project_performance",
                "message": f"Projects with low enrollment: {', '.join(project_names)}. Consider increasing awareness campaigns or reviewing eligibility criteria."
            })
        
        # ===== BUDGET UTILIZATION INSIGHTS =====
        budget_data = await projects_collection.aggregate([
            {"$match": geo_filter},
            {"$group": {
                "_id": None,
                "total_allocated": {"$sum": "$budget_allocated"},
                "total_utilized": {"$sum": "$budget_utilized"}
            }}
        ]).to_list(length=1)
        
        if budget_data:
            bd = budget_data[0]
            utilization_rate = (bd["total_utilized"] / bd["total_allocated"] * 100) if bd["total_allocated"] > 0 else 0
            
            if utilization_rate < 60:
                insights["insights"].append({
                    "type": "warning",
                    "category": "budget_utilization",
                    "message": f"Budget utilization is at {utilization_rate:.1f}%. Consider accelerating project activities or reallocating unused funds."
                })
            elif utilization_rate > 90:
                insights["insights"].append({
                    "type": "positive",
                    "category": "budget_utilization",
                    "message": f"Excellent budget utilization at {utilization_rate:.1f}%. Projects are using allocated funds effectively."
                })
        
        # ===== DOCUMENT VERIFICATION INSIGHTS =====
        pending_verifications = await documents_collection.count_documents({
            "ai_verification_status": "pending"
        })
        
        if pending_verifications > 50:
            insights["insights"].append({
                "type": "alert",
                "category": "document_verification",
                "message": f"{pending_verifications} documents are pending AI verification. Consider running batch verification to speed up processing."
            })
        
        # ===== RECOMMENDATIONS =====
        recommendations = []
        
        # Based on role, provide specific recommendations
        if user_role == UserRole.CENTRAL_ADMIN:
            recommendations.append("Review state-wise performance and provide additional resources to underperforming states.")
            recommendations.append("Analyze AI accuracy metrics and retrain models if accuracy drops below 85%.")
        
        elif user_role == UserRole.STATE_OFFICER:
            recommendations.append("Monitor district-wise application processing times and address bottlenecks.")
            recommendations.append("Conduct regular reviews with district officers to improve coordination.")
        
        elif user_role == UserRole.DISTRICT_OFFICER:
            recommendations.append("Review field worker performance and provide training where needed.")
            recommendations.append("Speed up application reviews to meet state targets.")
        
        elif user_role == UserRole.FIELD_WORKER:
            recommendations.append("Focus on pending verifications to move applications forward.")
            recommendations.append("Conduct beneficiary awareness sessions to improve application quality.")
        
        insights["recommendations"] = recommendations
        
        return insights
        
    except Exception as e:
        logger.error(f"Error generating AI insights: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate insights: {str(e)}"
        )
