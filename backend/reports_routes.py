"""
Reports Routes
API endpoints for report generation and management
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import FileResponse
from typing import Optional, List
from datetime import datetime, timezone
import uuid
import os
import logging

from models import ReportType, ReportFormat, Report, ReportStatus
from database import db
from auth_utils import get_current_user, log_action
from report_service import (
    BeneficiaryReportGenerator,
    ProjectReportGenerator,
    ApplicationReportGenerator,
    FinancialReportGenerator
)

logger = logging.getLogger(__name__)

reports_router = APIRouter(prefix="/reports", tags=["Reports"])

# Get collection references
reports_collection = db.reports
beneficiaries_collection = db.beneficiaries
projects_collection = db.projects
applications_collection = db.applications


def get_geographic_filter(user: dict) -> dict:
    """Get geographic filter based on user role"""
    if user["role"] == "central_admin":
        return {}
    elif user["role"] == "state_officer":
        return {"state": user.get("state")}
    elif user["role"] == "district_officer":
        return {"state": user.get("state"), "district": user.get("district")}
    elif user["role"] == "field_worker":
        return {"state": user.get("state"), "district": user.get("district")}
    else:
        return {"beneficiary_id": user.get("user_id")}


@reports_router.post("/generate")
async def generate_report(
    report_type: ReportType,
    format: ReportFormat,
    report_name: Optional[str] = None,
    filters: Optional[dict] = None,
    current_user: dict = Depends(get_current_user)
):
    """
    Generate a new report
    
    **Parameters:**
    - report_type: Type of report (beneficiaries/projects/applications/outcomes/financial)
    - format: Output format (pdf/excel/csv)
    - report_name: Optional custom name for the report
    - filters: Optional filters to apply (state, district, date_range, etc.)
    
    **Returns:** Report metadata with report_id
    """
    try:
        report_id = str(uuid.uuid4())
        
        # Default report name if not provided
        if not report_name:
            report_name = f"{report_type.value}_report_{datetime.now().strftime('%Y%m%d')}"
        
        # Create report record
        report_data = {
            "report_id": report_id,
            "report_name": report_name,
            "report_type": report_type.value,
            "format": format.value,
            "status": ReportStatus.PENDING.value,
            "filters": filters or {},
            "generated_by": current_user["user_id"],
            "generated_by_name": current_user["name"],
            "generated_by_role": current_user["role"],
            "created_at": datetime.now(timezone.utc)
        }
        
        await reports_collection.insert_one(report_data)
        
        # Generate report asynchronously
        try:
            # Update status to generating
            await reports_collection.update_one(
                {"report_id": report_id},
                {"$set": {"status": ReportStatus.GENERATING.value}}
            )
            
            # Build query with geographic filtering
            geo_filter = get_geographic_filter(current_user)
            query = {**geo_filter, **(filters or {})}
            
            # Fetch data based on report type
            data = []
            if report_type == ReportType.BENEFICIARIES:
                cursor = beneficiaries_collection.find(query).limit(5000)
                data = await cursor.to_list(length=5000)
                generator = BeneficiaryReportGenerator(report_type.value, filters, current_user)
                
            elif report_type == ReportType.PROJECTS:
                cursor = projects_collection.find(query).limit(1000)
                data = await cursor.to_list(length=1000)
                generator = ProjectReportGenerator(report_type.value, filters, current_user)
                
            elif report_type == ReportType.APPLICATIONS:
                cursor = applications_collection.find(query).limit(5000)
                data = await cursor.to_list(length=5000)
                generator = ApplicationReportGenerator(report_type.value, filters, current_user)
                
            elif report_type == ReportType.FINANCIAL:
                # For financial reports, we'll create dummy data for now
                # In production, this would query a financial_transactions collection
                data = []
                generator = FinancialReportGenerator(report_type.value, filters, current_user)
                
            else:
                # Outcomes report - similar to beneficiaries but with outcome metrics
                cursor = beneficiaries_collection.find(query).limit(5000)
                data = await cursor.to_list(length=5000)
                generator = BeneficiaryReportGenerator(report_type.value, filters, current_user)
            
            # Generate file
            filename = f"{report_type.value}_{current_user['user_id'][:8]}_{generator.timestamp}.{format.value}"
            title = report_name
            
            if format == ReportFormat.PDF:
                filepath = generator.generate_pdf(data, title, filename)
            elif format == ReportFormat.EXCEL:
                filepath = generator.generate_excel(data, title, filename)
            else:  # CSV
                filepath = generator.generate_excel(data, title, filename.replace('.csv', '.xlsx'))
            
            # Get file size
            file_size = os.path.getsize(filepath)
            
            # Update report with completion info
            await reports_collection.update_one(
                {"report_id": report_id},
                {
                    "$set": {
                        "status": ReportStatus.COMPLETED.value,
                        "file_path": filepath,
                        "file_size": file_size,
                        "total_records": len(data),
                        "completed_at": datetime.now(timezone.utc)
                    }
                }
            )
            
            logger.info(f"Report {report_id} generated successfully with {len(data)} records")
            
        except Exception as gen_error:
            logger.error(f"Error generating report {report_id}: {gen_error}")
            await reports_collection.update_one(
                {"report_id": report_id},
                {
                    "$set": {
                        "status": ReportStatus.FAILED.value,
                        "error_message": str(gen_error),
                        "completed_at": datetime.now(timezone.utc)
                    }
                }
            )
        
        await log_action(
            current_user["user_id"],
            "REPORT_GENERATED",
            "report",
            report_id,
            {"report_type": report_type.value, "format": format.value}
        )
        
        return {
            "message": "Report generation completed",
            "report_id": report_id,
            "status": "completed"
        }
        
    except Exception as e:
        logger.error(f"Error generating report: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@reports_router.get("/templates")
async def get_report_templates(
    current_user: dict = Depends(get_current_user)
):
    """
    Get available report templates
    
    Returns list of report templates with descriptions
    """
    templates = [
        {
            "id": "beneficiaries_list",
            "name": "Beneficiaries List Report",
            "type": "beneficiaries",
            "description": "Complete list of beneficiaries with filters",
            "available_formats": ["pdf", "excel"],
            "filters": ["state", "district", "status", "verification_status", "date_range"]
        },
        {
            "id": "project_performance",
            "name": "Project Performance Report",
            "type": "projects",
            "description": "Detailed project performance metrics",
            "available_formats": ["pdf", "excel"],
            "filters": ["state", "district", "category", "status", "date_range"]
        },
        {
            "id": "budget_utilization",
            "name": "Budget Utilization Certificate",
            "type": "financial",
            "description": "Budget allocation and utilization report",
            "available_formats": ["pdf", "excel"],
            "filters": ["state", "district", "project_id", "date_range"]
        },
        {
            "id": "application_statistics",
            "name": "Application Statistics Report",
            "type": "applications",
            "description": "Application approval/rejection statistics",
            "available_formats": ["pdf", "excel"],
            "filters": ["state", "district", "status", "date_range"]
        },
        {
            "id": "outcome_analysis",
            "name": "Outcome Analysis Report",
            "type": "outcomes",
            "description": "Beneficiary outcomes and success stories",
            "available_formats": ["pdf", "excel"],
            "filters": ["state", "district", "project_id", "date_range"]
        }
    ]
    
    return {"templates": templates}


@reports_router.get("/list")
async def list_reports(
    skip: int = 0,
    limit: int = 20,
    report_type: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """
    List all reports generated by current user
    """
    try:
        query = {"generated_by": current_user["user_id"]}
        
        if report_type:
            query["report_type"] = report_type
        
        reports = await reports_collection.find(query).sort("created_at", -1).skip(skip).limit(limit).to_list(length=limit)
        total = await reports_collection.count_documents(query)
        
        return {
            "reports": reports,
            "total": total,
            "skip": skip,
            "limit": limit
        }
        
    except Exception as e:
        logger.error(f"Error listing reports: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@reports_router.get("/{report_id}")
async def get_report_details(
    report_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Get report details by ID
    """
    report = await reports_collection.find_one({"report_id": report_id})
    
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Check access
    if report["generated_by"] != current_user["user_id"] and current_user["role"] != "central_admin":
        raise HTTPException(status_code=403, detail="Access denied")
    
    return report


@reports_router.get("/{report_id}/download")
async def download_report(
    report_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Download generated report file
    """
    report = await reports_collection.find_one({"report_id": report_id})
    
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Check access
    if report["generated_by"] != current_user["user_id"] and current_user["role"] != "central_admin":
        raise HTTPException(status_code=403, detail="Access denied")
    
    if report["status"] != ReportStatus.COMPLETED.value:
        raise HTTPException(status_code=400, detail=f"Report is {report['status']}")
    
    if not report.get("file_path") or not os.path.exists(report["file_path"]):
        raise HTTPException(status_code=404, detail="Report file not found")
    
    return FileResponse(
        report["file_path"],
        media_type="application/octet-stream",
        filename=os.path.basename(report["file_path"])
    )


@reports_router.delete("/{report_id}")
async def delete_report(
    report_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Delete a report
    """
    report = await reports_collection.find_one({"report_id": report_id})
    
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Check access
    if report["generated_by"] != current_user["user_id"] and current_user["role"] != "central_admin":
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Delete file if exists
    if report.get("file_path") and os.path.exists(report["file_path"]):
        try:
            os.remove(report["file_path"])
        except Exception as e:
            logger.warning(f"Failed to delete report file: {e}")
    
    # Delete from database
    await reports_collection.delete_one({"report_id": report_id})
    
    await log_action(
        current_user["user_id"],
        "REPORT_DELETED",
        "report",
        report_id
    )
    
    return {"message": "Report deleted successfully"}
