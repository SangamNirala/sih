"""
Project Management Routes
CRUD operations for GIA projects
"""

from fastapi import APIRouter, HTTPException, Depends, status, Query
from typing import Dict, Any, List, Optional
import logging
from datetime import datetime, timezone, date
import uuid

from models import (
    ProjectCategory, ProjectStatus, MilestoneStatus,
    ProjectCreate, ProjectUpdate, MilestoneCreate, MilestoneUpdate,
    UserRole
)
from auth_utils import get_current_user
from database import projects_collection, users_collection, audit_logs_collection

# Configure logging
logger = logging.getLogger(__name__)

# Create router
projects_router = APIRouter(prefix="/projects", tags=["Projects"])


def calculate_project_metrics(project: Dict) -> Dict:
    """Calculate derived metrics for a project"""
    
    # Budget utilization percentage
    if project.get("budget_allocated", 0) > 0:
        project["budget_utilization_percentage"] = round(
            (project.get("budget_utilized", 0) / project["budget_allocated"]) * 100, 2
        )
    else:
        project["budget_utilization_percentage"] = 0
    
    # Enrollment percentage
    if project.get("target_beneficiaries", 0) > 0:
        project["enrollment_percentage"] = round(
            (project.get("enrolled_beneficiaries", 0) / project["target_beneficiaries"]) * 100, 2
        )
    else:
        project["enrollment_percentage"] = 0
    
    # Duration in months (approximate)
    if project.get("start_date") and project.get("end_date"):
        start = project["start_date"]
        end = project["end_date"]
        
        # Handle both date objects and strings
        if isinstance(start, str):
            from dateutil import parser
            start = parser.parse(start).date()
        if isinstance(end, str):
            from dateutil import parser
            end = parser.parse(end).date()
        
        days = (end - start).days
        project["duration_months"] = round(days / 30, 1)
    
    return project


@projects_router.post("", status_code=status.HTTP_201_CREATED)
async def create_project(
    project_data: ProjectCreate,
    current_user: dict = Depends(get_current_user)
):
    """
    Create a new GIA project
    
    **Authorization:**
    - central_admin: Can create projects anywhere
    - state_officer: Can create projects in their state only
    - district_officer: Can create projects in their district only
    
    **Request Body:** ProjectCreate schema
    
    **Returns:** Created project with project_id
    """
    try:
        # Check authorization
        user_role = UserRole(current_user["role"])
        
        if user_role not in [UserRole.CENTRAL_ADMIN, UserRole.STATE_OFFICER, UserRole.DISTRICT_OFFICER]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to create projects"
            )
        
        # Geographic access control
        if user_role == UserRole.STATE_OFFICER:
            if project_data.state != current_user.get("state"):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You can only create projects in your state"
                )
        
        if user_role == UserRole.DISTRICT_OFFICER:
            if (project_data.state != current_user.get("state") or 
                project_data.district != current_user.get("district")):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You can only create projects in your district"
                )
        
        # Validate dates
        if project_data.end_date <= project_data.start_date:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="End date must be after start date"
            )
        
        # Check if project manager exists (if provided)
        if project_data.project_manager_id:
            manager = await users_collection.find_one({"user_id": project_data.project_manager_id})
            if not manager:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Project manager not found: {project_data.project_manager_id}"
                )
            manager_name = manager.get("name")
        else:
            manager_name = None
        
        # Generate project ID
        project_id = str(uuid.uuid4())
        
        # Convert dates to ISO string format for MongoDB
        project_dict = project_data.dict(exclude_none=True)
        if "start_date" in project_dict:
            project_dict["start_date"] = project_dict["start_date"].isoformat()
        if "end_date" in project_dict:
            project_dict["end_date"] = project_dict["end_date"].isoformat()
        
        # Create project document
        project_doc = {
            "project_id": project_id,
            **project_dict,
            "status": ProjectStatus.PLANNED.value,
            "budget_utilized": 0,
            "enrolled_beneficiaries": 0,
            "milestones": [],
            "project_manager_name": manager_name,
            "created_by": current_user["user_id"],
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_by": current_user["user_id"],
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
        
        # Calculate metrics
        project_doc = calculate_project_metrics(project_doc)
        
        # Insert into database
        await projects_collection.insert_one(project_doc)
        
        logger.info(f"Project created: {project_id} by user {current_user['user_id']}")
        
        # Audit log
        await audit_logs_collection.insert_one({
            "log_id": str(uuid.uuid4()),
            "user_id": current_user["user_id"],
            "action": "PROJECT_CREATED",
            "entity_type": "project",
            "entity_id": project_id,
            "timestamp": project_doc["created_at"],
            "details": {
                "project_name": project_data.project_name,
                "category": project_data.category.value,
                "state": project_data.state,
                "district": project_data.district,
                "budget": project_data.budget_allocated
            }
        })
        
        # Remove MongoDB _id before returning
        project_doc.pop("_id", None)
        
        return {
            "success": True,
            "message": "Project created successfully",
            "project": project_doc
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating project: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create project: {str(e)}"
        )


@projects_router.get("")
async def list_projects(
    state: Optional[str] = Query(None),
    district: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    search: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: dict = Depends(get_current_user)
):
    """
    List projects with filters and pagination
    
    **Query Parameters:**
    - state: Filter by state
    - district: Filter by district
    - category: Filter by project category
    - status: Filter by project status
    - search: Search in project name/description
    - skip: Pagination offset
    - limit: Results per page (max 100)
    
    **Role-based filtering:**
    - central_admin: See all projects
    - state_officer: See only their state's projects
    - district_officer: See only their district's projects
    - field_worker: See only their district's projects
    """
    try:
        # Build query
        query = {}
        
        # Apply role-based geographic filtering
        user_role = UserRole(current_user["role"])
        
        if user_role == UserRole.STATE_OFFICER:
            query["state"] = current_user.get("state")
        elif user_role in [UserRole.DISTRICT_OFFICER, UserRole.FIELD_WORKER]:
            query["state"] = current_user.get("state")
            query["district"] = current_user.get("district")
        
        # Apply user filters (can further restrict, but not expand beyond role permissions)
        if state:
            if user_role == UserRole.CENTRAL_ADMIN:
                query["state"] = state
            elif query.get("state") != state:
                # User trying to access outside their geography
                return {
                    "success": True,
                    "projects": [],
                    "total": 0,
                    "skip": skip,
                    "limit": limit
                }
        
        if district:
            query["district"] = district
        
        if category:
            query["category"] = category
        
        if status_filter:
            query["status"] = status_filter
        
        # Search
        if search:
            query["$or"] = [
                {"project_name": {"$regex": search, "$options": "i"}},
                {"description": {"$regex": search, "$options": "i"}},
                {"project_code": {"$regex": search, "$options": "i"}}
            ]
        
        # Get total count
        total = await projects_collection.count_documents(query)
        
        # Fetch projects
        cursor = projects_collection.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit)
        projects = await cursor.to_list(length=limit)
        
        # Calculate metrics for each project
        for project in projects:
            project = calculate_project_metrics(project)
        
        logger.info(f"Listed {len(projects)} projects for user {current_user['user_id']}")
        
        return {
            "success": True,
            "projects": projects,
            "total": total,
            "skip": skip,
            "limit": limit,
            "message": f"Found {total} projects"
        }
        
    except Exception as e:
        logger.error(f"Error listing projects: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to list projects: {str(e)}"
        )


@projects_router.get("/{project_id}")
async def get_project(
    project_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Get detailed project information
    
    **Path Parameters:**
    - project_id: UUID of the project
    
    **Authorization:** Role-based geographic access control applied
    """
    try:
        # Fetch project
        project = await projects_collection.find_one({"project_id": project_id}, {"_id": 0})
        
        if not project:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project not found: {project_id}"
            )
        
        # Check geographic access
        user_role = UserRole(current_user["role"])
        
        if user_role == UserRole.STATE_OFFICER:
            if project.get("state") != current_user.get("state"):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You don't have access to this project"
                )
        elif user_role in [UserRole.DISTRICT_OFFICER, UserRole.FIELD_WORKER]:
            if (project.get("state") != current_user.get("state") or
                project.get("district") != current_user.get("district")):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You don't have access to this project"
                )
        
        # Calculate metrics
        project = calculate_project_metrics(project)
        
        logger.info(f"Retrieved project {project_id} for user {current_user['user_id']}")
        
        return {
            "success": True,
            "project": project
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching project: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch project: {str(e)}"
        )


@projects_router.put("/{project_id}")
async def update_project(
    project_id: str,
    update_data: ProjectUpdate,
    current_user: dict = Depends(get_current_user)
):
    """
    Update project information
    
    **Path Parameters:**
    - project_id: UUID of the project
    
    **Request Body:** ProjectUpdate schema (partial update)
    
    **Authorization:**
    - central_admin: Can update any project
    - state_officer: Can update projects in their state
    - district_officer: Can update projects in their district
    """
    try:
        # Fetch existing project
        project = await projects_collection.find_one({"project_id": project_id})
        
        if not project:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project not found: {project_id}"
            )
        
        # Check authorization
        user_role = UserRole(current_user["role"])
        
        if user_role == UserRole.STATE_OFFICER:
            if project.get("state") != current_user.get("state"):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You can only update projects in your state"
                )
        elif user_role == UserRole.DISTRICT_OFFICER:
            if (project.get("state") != current_user.get("state") or
                project.get("district") != current_user.get("district")):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You can only update projects in your district"
                )
        elif user_role not in [UserRole.CENTRAL_ADMIN, UserRole.STATE_OFFICER, UserRole.DISTRICT_OFFICER]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to update projects"
            )
        
        # Validate budget utilization
        if update_data.budget_utilized is not None:
            budget_allocated = update_data.budget_allocated or project.get("budget_allocated", 0)
            if update_data.budget_utilized > budget_allocated:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Budget utilized cannot exceed allocated budget"
                )
        
        # Validate dates
        if update_data.start_date and update_data.end_date:
            if update_data.end_date <= update_data.start_date:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="End date must be after start date"
                )
        
        # If project manager changed, fetch name
        update_dict = update_data.dict(exclude_none=True)
        
        # Convert date objects to ISO strings
        for date_field in ['start_date', 'end_date', 'actual_start_date', 'actual_end_date']:
            if date_field in update_dict and update_dict[date_field] is not None:
                if hasattr(update_dict[date_field], 'isoformat'):
                    update_dict[date_field] = update_dict[date_field].isoformat()
        
        # Convert status enum to value if present
        if 'status' in update_dict and update_dict['status'] is not None:
            update_dict['status'] = update_dict['status'].value
        
        if update_data.project_manager_id:
            manager = await users_collection.find_one({"user_id": update_data.project_manager_id})
            if manager:
                update_dict["project_manager_name"] = manager.get("name")
            else:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Project manager not found: {update_data.project_manager_id}"
                )
        
        # Add update metadata
        update_dict["updated_by"] = current_user["user_id"]
        update_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        
        # Update project
        await projects_collection.update_one(
            {"project_id": project_id},
            {"$set": update_dict}
        )
        
        # Fetch updated project
        updated_project = await projects_collection.find_one({"project_id": project_id}, {"_id": 0})
        updated_project = calculate_project_metrics(updated_project)
        
        logger.info(f"Project {project_id} updated by user {current_user['user_id']}")
        
        # Audit log
        await audit_logs_collection.insert_one({
            "log_id": str(uuid.uuid4()),
            "user_id": current_user["user_id"],
            "action": "PROJECT_UPDATED",
            "entity_type": "project",
            "entity_id": project_id,
            "timestamp": update_dict["updated_at"],
            "details": {
                "fields_updated": list(update_dict.keys())
            }
        })
        
        return {
            "success": True,
            "message": "Project updated successfully",
            "project": updated_project
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating project: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update project: {str(e)}"
        )


@projects_router.delete("/{project_id}")
async def delete_project(
    project_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Delete a project (soft delete - changes status to cancelled)
    
    **Path Parameters:**
    - project_id: UUID of the project
    
    **Authorization:** Only central_admin can delete projects
    
    **Note:** This is a soft delete. Project status is set to 'cancelled'.
    """
    try:
        # Only central admins can delete projects
        if UserRole(current_user["role"]) != UserRole.CENTRAL_ADMIN:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only central administrators can delete projects"
            )
        
        # Fetch project
        project = await projects_collection.find_one({"project_id": project_id})
        
        if not project:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project not found: {project_id}"
            )
        
        # Soft delete - set status to cancelled
        await projects_collection.update_one(
            {"project_id": project_id},
            {
                "$set": {
                    "status": ProjectStatus.CANCELLED.value,
                    "status_reason": "Deleted by administrator",
                    "updated_by": current_user["user_id"],
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        logger.info(f"Project {project_id} deleted by user {current_user['user_id']}")
        
        # Audit log
        await audit_logs_collection.insert_one({
            "log_id": str(uuid.uuid4()),
            "user_id": current_user["user_id"],
            "action": "PROJECT_DELETED",
            "entity_type": "project",
            "entity_id": project_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "details": {
                "project_name": project.get("project_name")
            }
        })
        
        return {
            "success": True,
            "message": "Project deleted successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting project: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete project: {str(e)}"
        )


@projects_router.post("/{project_id}/milestones", status_code=status.HTTP_201_CREATED)
async def add_milestone(
    project_id: str,
    milestone_data: MilestoneCreate,
    current_user: dict = Depends(get_current_user)
):
    """
    Add a milestone to a project
    
    **Path Parameters:**
    - project_id: UUID of the project
    
    **Request Body:** MilestoneCreate schema
    
    **Returns:** Created milestone with milestone_id
    """
    try:
        # Fetch project
        project = await projects_collection.find_one({"project_id": project_id})
        
        if not project:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project not found: {project_id}"
            )
        
        # Check authorization (same as project update)
        user_role = UserRole(current_user["role"])
        
        if user_role not in [UserRole.CENTRAL_ADMIN, UserRole.STATE_OFFICER, UserRole.DISTRICT_OFFICER]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to add milestones"
            )
        
        # Geographic access check
        if user_role == UserRole.STATE_OFFICER:
            if project.get("state") != current_user.get("state"):
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        elif user_role == UserRole.DISTRICT_OFFICER:
            if (project.get("state") != current_user.get("state") or
                project.get("district") != current_user.get("district")):
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        
        # Create milestone
        milestone = {
            "milestone_id": str(uuid.uuid4()),
            **milestone_data.dict(),
            "status": MilestoneStatus.PENDING.value,
            "completion_percentage": 0,
            "completion_date": None,
            "notes": None
        }
        
        # Convert target_date to ISO string
        if isinstance(milestone.get("target_date"), date):
            milestone["target_date"] = milestone["target_date"].isoformat()
        
        # Add to project
        await projects_collection.update_one(
            {"project_id": project_id},
            {
                "$push": {"milestones": milestone},
                "$set": {
                    "updated_by": current_user["user_id"],
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        logger.info(f"Milestone added to project {project_id} by user {current_user['user_id']}")
        
        # Audit log
        await audit_logs_collection.insert_one({
            "log_id": str(uuid.uuid4()),
            "user_id": current_user["user_id"],
            "action": "MILESTONE_ADDED",
            "entity_type": "project",
            "entity_id": project_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "details": {
                "milestone_id": milestone["milestone_id"],
                "milestone_name": milestone["name"]
            }
        })
        
        return {
            "success": True,
            "message": "Milestone added successfully",
            "milestone": milestone
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error adding milestone: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to add milestone: {str(e)}"
        )


@projects_router.put("/{project_id}/milestones/{milestone_id}")
async def update_milestone(
    project_id: str,
    milestone_id: str,
    milestone_update: MilestoneUpdate,
    current_user: dict = Depends(get_current_user)
):
    """
    Update a project milestone
    
    **Path Parameters:**
    - project_id: UUID of the project
    - milestone_id: UUID of the milestone
    
    **Request Body:** MilestoneUpdate schema (partial update)
    """
    try:
        # Fetch project
        project = await projects_collection.find_one({"project_id": project_id})
        
        if not project:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project not found: {project_id}"
            )
        
        # Find milestone
        milestones = project.get("milestones", [])
        milestone_index = None
        
        for idx, milestone in enumerate(milestones):
            if milestone.get("milestone_id") == milestone_id:
                milestone_index = idx
                break
        
        if milestone_index is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Milestone not found: {milestone_id}"
            )
        
        # Check authorization
        user_role = UserRole(current_user["role"])
        
        if user_role not in [UserRole.CENTRAL_ADMIN, UserRole.STATE_OFFICER, UserRole.DISTRICT_OFFICER]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You don't have permission to update milestones"
            )
        
        # Geographic access check
        if user_role == UserRole.STATE_OFFICER:
            if project.get("state") != current_user.get("state"):
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        elif user_role == UserRole.DISTRICT_OFFICER:
            if (project.get("state") != current_user.get("state") or
                project.get("district") != current_user.get("district")):
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        
        # Update milestone
        update_dict = milestone_update.dict(exclude_none=True)
        
        # Convert dates and enums to proper format
        for date_field in ['target_date', 'completion_date']:
            if date_field in update_dict and update_dict[date_field] is not None:
                if hasattr(update_dict[date_field], 'isoformat'):
                    update_dict[date_field] = update_dict[date_field].isoformat()
        
        if 'status' in update_dict and update_dict['status'] is not None:
            update_dict['status'] = update_dict['status'].value
        
        for key, value in update_dict.items():
            milestones[milestone_index][key] = value
        
        # Update in database
        await projects_collection.update_one(
            {"project_id": project_id},
            {
                "$set": {
                    "milestones": milestones,
                    "updated_by": current_user["user_id"],
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
        logger.info(f"Milestone {milestone_id} updated in project {project_id} by user {current_user['user_id']}")
        
        # Audit log
        await audit_logs_collection.insert_one({
            "log_id": str(uuid.uuid4()),
            "user_id": current_user["user_id"],
            "action": "MILESTONE_UPDATED",
            "entity_type": "project",
            "entity_id": project_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "details": {
                "milestone_id": milestone_id,
                "fields_updated": list(update_dict.keys())
            }
        })
        
        return {
            "success": True,
            "message": "Milestone updated successfully",
            "milestone": milestones[milestone_index]
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating milestone: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update milestone: {str(e)}"
        )


@projects_router.get("/stats/summary")
async def get_project_statistics(
    state: Optional[str] = Query(None),
    district: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user)
):
    """
    Get project statistics summary
    
    **Query Parameters:**
    - state: Filter by state (optional)
    - district: Filter by district (optional)
    
    **Returns:** Statistics including counts by category, status, budget summary
    """
    try:
        # Build query with role-based filtering
        query = {}
        
        user_role = UserRole(current_user["role"])
        
        if user_role == UserRole.STATE_OFFICER:
            query["state"] = current_user.get("state")
        elif user_role in [UserRole.DISTRICT_OFFICER, UserRole.FIELD_WORKER]:
            query["state"] = current_user.get("state")
            query["district"] = current_user.get("district")
        
        # Apply user filters
        if state and user_role == UserRole.CENTRAL_ADMIN:
            query["state"] = state
        if district:
            query["district"] = district
        
        # Aggregation pipeline
        pipeline = [
            {"$match": query},
            {
                "$group": {
                    "_id": None,
                    "total_projects": {"$sum": 1},
                    "total_budget_allocated": {"$sum": "$budget_allocated"},
                    "total_budget_utilized": {"$sum": "$budget_utilized"},
                    "total_target_beneficiaries": {"$sum": "$target_beneficiaries"},
                    "total_enrolled_beneficiaries": {"$sum": "$enrolled_beneficiaries"},
                    "by_category": {
                        "$push": "$category"
                    },
                    "by_status": {
                        "$push": "$status"
                    }
                }
            }
        ]
        
        cursor = projects_collection.aggregate(pipeline)
        results = await cursor.to_list(length=1)
        
        if not results:
            return {
                "success": True,
                "statistics": {
                    "total_projects": 0,
                    "total_budget_allocated": 0,
                    "total_budget_utilized": 0,
                    "budget_utilization_percentage": 0,
                    "total_target_beneficiaries": 0,
                    "total_enrolled_beneficiaries": 0,
                    "enrollment_percentage": 0,
                    "by_category": {},
                    "by_status": {}
                }
            }
        
        result = results[0]
        
        # Count by category
        category_counts = {}
        for cat in result.get("by_category", []):
            category_counts[cat] = category_counts.get(cat, 0) + 1
        
        # Count by status
        status_counts = {}
        for stat in result.get("by_status", []):
            status_counts[stat] = status_counts.get(stat, 0) + 1
        
        # Calculate percentages
        budget_utilization_pct = 0
        if result.get("total_budget_allocated", 0) > 0:
            budget_utilization_pct = round(
                (result.get("total_budget_utilized", 0) / result["total_budget_allocated"]) * 100, 2
            )
        
        enrollment_pct = 0
        if result.get("total_target_beneficiaries", 0) > 0:
            enrollment_pct = round(
                (result.get("total_enrolled_beneficiaries", 0) / result["total_target_beneficiaries"]) * 100, 2
            )
        
        statistics = {
            "total_projects": result.get("total_projects", 0),
            "total_budget_allocated": result.get("total_budget_allocated", 0),
            "total_budget_utilized": result.get("total_budget_utilized", 0),
            "budget_utilization_percentage": budget_utilization_pct,
            "total_target_beneficiaries": result.get("total_target_beneficiaries", 0),
            "total_enrolled_beneficiaries": result.get("total_enrolled_beneficiaries", 0),
            "enrollment_percentage": enrollment_pct,
            "by_category": category_counts,
            "by_status": status_counts
        }
        
        return {
            "success": True,
            "statistics": statistics
        }
        
    except Exception as e:
        logger.error(f"Error fetching project statistics: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch statistics: {str(e)}"
        )
