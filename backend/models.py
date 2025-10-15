from pydantic import BaseModel, Field, EmailStr, validator
from typing import Optional, List, Dict, Any
from datetime import datetime, date
from enum import Enum
import uuid

# =====================================================
# ENUMS FOR STANDARDIZED VALUES
# =====================================================

class UserRole(str, Enum):
    CENTRAL_ADMIN = "central_admin"
    STATE_OFFICER = "state_officer"
    DISTRICT_OFFICER = "district_officer"
    FIELD_WORKER = "field_worker"
    BENEFICIARY = "beneficiary"

class ProjectCategory(str, Enum):
    INCOME_GENERATION = "income_generation"
    SKILL_DEVELOPMENT = "skill_development"
    INFRASTRUCTURE = "infrastructure"

class ProjectStatus(str, Enum):
    PLANNED = "planned"
    ACTIVE = "active"
    COMPLETED = "completed"
    ON_HOLD = "on_hold"
    CANCELLED = "cancelled"

class MilestoneStatus(str, Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    MISSED = "missed"

class VerificationStatus(str, Enum):
    PENDING = "pending"
    VERIFIED = "verified"
    REJECTED = "rejected"

class WorkflowStatus(str, Enum):
    """Application workflow statuses"""
    SUBMITTED = "submitted"
    AI_SCREENING = "ai_screening"
    AI_ELIGIBLE = "ai_eligible"
    AI_REJECTED = "ai_rejected"
    FIELD_VERIFICATION = "field_verification"
    DISTRICT_REVIEW = "district_review"
    STATE_APPROVAL = "state_approval"
    APPROVED = "approved"
    ACTIVE = "active"
    REJECTED = "rejected"
    WITHDRAWN = "withdrawn"

class DocumentType(str, Enum):
    SC_CERTIFICATE = "sc_certificate"
    INCOME_PROOF = "income_proof"
    IDENTITY_PROOF = "identity_proof"
    ADDRESS_PROOF = "address_proof"
    PHOTO = "photo"

class AIVerificationStatus(str, Enum):
    PENDING = "pending"
    VERIFIED = "verified"
    FLAGGED = "flagged"
    REJECTED = "rejected"

class TransactionType(str, Enum):
    ALLOCATION = "allocation"
    DISBURSEMENT = "disbursement"
    UTILIZATION = "utilization"

class BeneficiaryStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    COMPLETED = "completed"

class Gender(str, Enum):
    MALE = "male"
    FEMALE = "female"
    OTHER = "other"

# =====================================================
# 1. USERS COLLECTION
# =====================================================

class User(BaseModel):
    user_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    phone: str
    role: UserRole
    state: Optional[str] = None
    district: Optional[str] = None
    password_hash: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    last_login: Optional[datetime] = None

    class Config:
        json_schema_extra = {
            "example": {
                "name": "Rajesh Kumar",
                "email": "rajesh.kumar@gov.in",
                "phone": "+91-9876543210",
                "role": "district_officer",
                "state": "Maharashtra",
                "district": "Pune"
            }
        }

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str
    role: UserRole
    state: Optional[str] = None
    district: Optional[str] = None
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    user_id: str
    name: str
    email: EmailStr
    phone: str
    role: UserRole
    state: Optional[str] = None
    district: Optional[str] = None
    created_at: datetime
    last_login: Optional[datetime] = None

# =====================================================
# 2. BENEFICIARIES COLLECTION
# =====================================================

class PersonalInfo(BaseModel):
    name: str
    father_name: str
    dob: date
    gender: Gender
    phone: str
    email: Optional[EmailStr] = None
    address: str

class SCCategoryDetails(BaseModel):
    certificate_number: str
    issuing_authority: str
    validity: date

class EligibilityInfo(BaseModel):
    income: float
    education: str
    occupation: str
    family_size: int

class AIAnalysis(BaseModel):
    reasons: List[str] = []
    flags: List[str] = []
    recommendations: List[str] = []

class Beneficiary(BaseModel):
    beneficiary_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    personal_info: PersonalInfo
    sc_category_details: SCCategoryDetails
    eligibility_info: EligibilityInfo
    ai_eligibility_score: Optional[float] = None
    ai_analysis: Optional[AIAnalysis] = None
    verification_status: VerificationStatus = VerificationStatus.PENDING
    documents: List[str] = []  # Array of document IDs
    assigned_projects: List[str] = []  # Array of project IDs
    created_by: str  # User ID
    created_at: datetime = Field(default_factory=datetime.utcnow)
    status: BeneficiaryStatus = BeneficiaryStatus.ACTIVE
    state: str
    district: str

    class Config:
        json_schema_extra = {
            "example": {
                "personal_info": {
                    "name": "Ram Kumar",
                    "father_name": "Shyam Kumar",
                    "dob": "1990-05-15",
                    "gender": "male",
                    "phone": "+91-9876543210",
                    "email": "ram.kumar@example.com",
                    "address": "Village Rampur, Block Sadar, District Pune, Maharashtra"
                },
                "sc_category_details": {
                    "certificate_number": "MH/SC/2024/12345",
                    "issuing_authority": "District Magistrate, Pune",
                    "validity": "2029-12-31"
                },
                "eligibility_info": {
                    "income": 45000.00,
                    "education": "10th Pass",
                    "occupation": "Farmer",
                    "family_size": 5
                },
                "state": "Maharashtra",
                "district": "Pune"
            }
        }

class BeneficiaryCreate(BaseModel):
    personal_info: PersonalInfo
    sc_category_details: SCCategoryDetails
    eligibility_info: EligibilityInfo
    state: str
    district: str

class BeneficiaryResponse(BaseModel):
    beneficiary_id: str
    personal_info: PersonalInfo
    sc_category_details: SCCategoryDetails
    eligibility_info: EligibilityInfo
    ai_eligibility_score: Optional[float]
    ai_analysis: Optional[AIAnalysis]
    verification_status: VerificationStatus
    documents: List[str]
    assigned_projects: List[str]
    created_at: datetime
    status: BeneficiaryStatus
    state: str
    district: str

# =====================================================
# 3. PROJECTS COLLECTION
# =====================================================

class ContactPerson(BaseModel):
    name: str
    phone: str
    email: Optional[str] = None

class EligibilityCriteria(BaseModel):
    min_age: Optional[int] = None
    max_age: Optional[int] = None
    education_level: Optional[str] = None
    income_threshold: Optional[float] = None
    other_criteria: Optional[List[str]] = []

class Milestone(BaseModel):
    milestone_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = None
    target_date: date
    completion_date: Optional[date] = None
    status: MilestoneStatus = MilestoneStatus.PENDING
    completion_percentage: int = Field(default=0, ge=0, le=100)
    notes: Optional[str] = None

class Attachment(BaseModel):
    file_name: str
    file_url: str
    uploaded_at: datetime

class ProjectOutcomes(BaseModel):
    beneficiaries_impacted: Optional[int] = None
    average_income_increase: Optional[float] = None
    skills_imparted: Optional[List[str]] = []
    success_rate: Optional[float] = None
    sustainability_score: Optional[float] = None
    notes: Optional[str] = None

class Project(BaseModel):
    project_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_name: str
    project_code: Optional[str] = None
    category: ProjectCategory
    description: str
    objectives: Optional[List[str]] = []
    state: str
    district: str
    block: Optional[str] = None
    villages_covered: Optional[List[str]] = []
    budget_allocated: float
    budget_utilized: float = 0.0
    budget_utilization_percentage: Optional[float] = 0.0
    funding_source: Optional[str] = None
    start_date: date
    end_date: date
    actual_start_date: Optional[date] = None
    actual_end_date: Optional[date] = None
    duration_months: Optional[float] = None
    target_beneficiaries: int
    enrolled_beneficiaries: int = 0
    enrollment_percentage: Optional[float] = 0.0
    eligible_criteria: Optional[EligibilityCriteria] = None
    status: ProjectStatus = ProjectStatus.PLANNED
    status_reason: Optional[str] = None
    milestones: List[Milestone] = []
    project_manager_id: Optional[str] = None
    project_manager_name: Optional[str] = None
    implementing_agency: Optional[str] = None
    contact_person: Optional[ContactPerson] = None
    created_by: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_by: str
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    tags: Optional[List[str]] = []
    attachments: Optional[List[Attachment]] = []
    outcomes: Optional[ProjectOutcomes] = None

    class Config:
        json_schema_extra = {
            "example": {
                "project_name": "Digital Skills Training Program",
                "category": "skill_development",
                "description": "6-month program to train SC youth in computer skills and digital literacy",
                "budget_allocated": 5000000.00,
                "state": "Maharashtra",
                "district": "Pune",
                "start_date": "2025-01-01",
                "end_date": "2025-06-30",
                "target_beneficiaries": 200
            }
        }

class ProjectCreate(BaseModel):
    project_name: str = Field(..., min_length=3, max_length=200)
    project_code: Optional[str] = None
    category: ProjectCategory
    description: str = Field(..., min_length=10, max_length=2000)
    objectives: Optional[List[str]] = []
    state: str
    district: str
    block: Optional[str] = None
    villages_covered: Optional[List[str]] = []
    budget_allocated: float = Field(..., gt=0)
    funding_source: Optional[str] = None
    start_date: date
    end_date: date
    target_beneficiaries: int = Field(..., gt=0)
    eligible_criteria: Optional[EligibilityCriteria] = None
    project_manager_id: Optional[str] = None
    implementing_agency: Optional[str] = None
    contact_person: Optional[ContactPerson] = None
    tags: Optional[List[str]] = []
    
    @validator('end_date')
    def end_date_after_start(cls, v, values):
        if 'start_date' in values and v <= values['start_date']:
            raise ValueError('end_date must be after start_date')
        return v

class ProjectUpdate(BaseModel):
    project_name: Optional[str] = Field(None, min_length=3, max_length=200)
    description: Optional[str] = Field(None, min_length=10, max_length=2000)
    objectives: Optional[List[str]] = None
    budget_allocated: Optional[float] = Field(None, gt=0)
    budget_utilized: Optional[float] = Field(None, ge=0)
    funding_source: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    actual_start_date: Optional[date] = None
    actual_end_date: Optional[date] = None
    target_beneficiaries: Optional[int] = Field(None, gt=0)
    enrolled_beneficiaries: Optional[int] = Field(None, ge=0)
    eligible_criteria: Optional[EligibilityCriteria] = None
    status: Optional[ProjectStatus] = None
    status_reason: Optional[str] = None
    project_manager_id: Optional[str] = None
    implementing_agency: Optional[str] = None
    contact_person: Optional[ContactPerson] = None
    tags: Optional[List[str]] = None
    outcomes: Optional[ProjectOutcomes] = None

class MilestoneCreate(BaseModel):
    name: str = Field(..., min_length=3, max_length=200)
    description: Optional[str] = None
    target_date: date
    
class MilestoneUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=3, max_length=200)
    description: Optional[str] = None
    target_date: Optional[date] = None
    completion_date: Optional[date] = None
    status: Optional[MilestoneStatus] = None
    completion_percentage: Optional[int] = Field(None, ge=0, le=100)
    notes: Optional[str] = None

class ProjectResponse(BaseModel):
    project_id: str
    project_name: str
    category: ProjectCategory
    description: str
    budget_allocated: float
    budget_utilized: float
    state: str
    district: str
    start_date: date
    end_date: date
    target_beneficiaries: int
    enrolled_beneficiaries: int
    status: ProjectStatus
    milestones: List[Milestone]
    created_at: datetime

# =====================================================
# 4. APPLICATIONS COLLECTION
# =====================================================

class ApplicationComment(BaseModel):
    """Comment on an application"""
    comment_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_name: str
    user_role: str
    comment: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class StatusHistoryEntry(BaseModel):
    """Track status changes"""
    status: WorkflowStatus
    changed_by: str
    changed_by_name: str
    changed_by_role: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    notes: Optional[str] = None


class AIScreeningResult(BaseModel):
    """AI screening results"""
    eligible: bool
    score: float
    reasoning: str
    flags: List[str] = []
    recommendations: List[str] = []
    screened_at: datetime = Field(default_factory=datetime.utcnow)


class Application(BaseModel):
    """Application for a GIA project"""
    application_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    beneficiary_id: str
    beneficiary_name: str
    beneficiary_phone: str
    beneficiary_state: str
    beneficiary_district: str
    
    project_id: str
    project_name: str
    project_category: str
    
    workflow_status: WorkflowStatus = WorkflowStatus.SUBMITTED
    
    # AI Screening
    ai_screening_result: Optional[AIScreeningResult] = None
    ai_screening_completed: bool = False
    
    # Field Verification
    field_verification_notes: Optional[str] = None
    field_verified_by: Optional[str] = None
    field_verified_at: Optional[datetime] = None
    
    # District Review
    district_review_notes: Optional[str] = None
    district_reviewed_by: Optional[str] = None
    district_reviewed_at: Optional[datetime] = None
    
    # State Approval
    state_approval_notes: Optional[str] = None
    state_approved_by: Optional[str] = None
    state_approved_at: Optional[datetime] = None
    
    # Rejection
    rejection_reason: Optional[str] = None
    rejected_by: Optional[str] = None
    rejected_at: Optional[datetime] = None
    
    # Comments thread
    comments: List[ApplicationComment] = []
    
    # Status history
    status_history: List[StatusHistoryEntry] = []
    
    # Metadata
    submitted_by: str
    submitted_at: datetime = Field(default_factory=datetime.utcnow)
    last_updated: datetime = Field(default_factory=datetime.utcnow)
    
    # Enrollment
    enrolled_at: Optional[datetime] = None
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat() if v else None
        }


class ApplicationCreate(BaseModel):
    """Request model for creating application"""
    beneficiary_id: str
    project_id: str
    additional_notes: Optional[str] = None


class ApplicationUpdate(BaseModel):
    """Request model for updating application status"""
    workflow_status: WorkflowStatus
    notes: Optional[str] = None


class CommentCreate(BaseModel):
    """Request model for adding comment"""
    comment: str


class ApplicationResponse(BaseModel):
    """Response model for application"""
    # Include all fields from Application
    pass  # Will serialize Application directly

# =====================================================
# 5. DOCUMENTS COLLECTION
# =====================================================

class Document(BaseModel):
    document_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    beneficiary_id: str
    document_type: DocumentType
    file_url: str
    file_path: Optional[str] = None  # Local file path for AI processing
    file_name: Optional[str] = None
    file_size: Optional[int] = None
    mime_type: Optional[str] = None
    ai_verification_status: AIVerificationStatus = AIVerificationStatus.PENDING
    ai_extracted_data: Optional[Dict[str, Any]] = None
    ai_confidence_score: Optional[float] = None
    ai_issues: Optional[List[str]] = []
    ai_verification_details: Optional[Dict[str, Any]] = None
    uploaded_by: str  # User ID
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)
    verified_by: Optional[str] = None  # User ID
    verified_at: Optional[datetime] = None

    class Config:
        json_schema_extra = {
            "example": {
                "beneficiary_id": "uuid-beneficiary-123",
                "document_type": "sc_certificate",
                "file_url": "/uploads/documents/sc_cert_12345.pdf"
            }
        }

class DocumentCreate(BaseModel):
    beneficiary_id: str
    document_type: DocumentType
    file_url: str

class DocumentResponse(BaseModel):
    document_id: str
    beneficiary_id: str
    document_type: DocumentType
    file_url: str
    ai_verification_status: AIVerificationStatus
    ai_extracted_data: Optional[Dict[str, Any]]
    ai_confidence_score: Optional[float]
    uploaded_at: datetime
    verified_at: Optional[datetime]

# =====================================================
# 6. PROGRESS TRACKING COLLECTION
# =====================================================

class OutcomeMetrics(BaseModel):
    income_increase: Optional[float] = None
    skill_acquired: Optional[str] = None
    employment_status: Optional[str] = None
    other_metrics: Optional[Dict[str, Any]] = None

class ProgressTracking(BaseModel):
    tracking_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    beneficiary_id: str
    project_id: str
    milestones_completed: List[str] = []  # Array of milestone IDs
    current_status: str
    outcome_metrics: Optional[OutcomeMetrics] = None
    ai_success_prediction: Optional[float] = None  # 0-100
    last_updated: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        json_schema_extra = {
            "example": {
                "beneficiary_id": "uuid-beneficiary-123",
                "project_id": "uuid-project-456",
                "current_status": "In Progress - Module 2 of 6",
                "outcome_metrics": {
                    "skill_acquired": "Basic Computer Operations",
                    "employment_status": "Training"
                }
            }
        }

class ProgressTrackingCreate(BaseModel):
    beneficiary_id: str
    project_id: str
    current_status: str

class ProgressTrackingUpdate(BaseModel):
    milestones_completed: Optional[List[str]] = None
    current_status: Optional[str] = None
    outcome_metrics: Optional[OutcomeMetrics] = None

class ProgressTrackingResponse(BaseModel):
    tracking_id: str
    beneficiary_id: str
    project_id: str
    milestones_completed: List[str]
    current_status: str
    outcome_metrics: Optional[OutcomeMetrics]
    ai_success_prediction: Optional[float]
    last_updated: datetime

# =====================================================
# 7. FINANCIAL TRACKING COLLECTION
# =====================================================

class FinancialTracking(BaseModel):
    transaction_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    beneficiary_id: Optional[str] = None
    amount: float
    transaction_type: TransactionType
    date: datetime = Field(default_factory=datetime.utcnow)
    description: str
    approved_by: str  # User ID

    class Config:
        json_schema_extra = {
            "example": {
                "project_id": "uuid-project-456",
                "beneficiary_id": "uuid-beneficiary-123",
                "amount": 25000.00,
                "transaction_type": "disbursement",
                "description": "First installment for skill training program"
            }
        }

class FinancialTrackingCreate(BaseModel):
    project_id: str
    beneficiary_id: Optional[str] = None
    amount: float
    transaction_type: TransactionType
    description: str

class FinancialTrackingResponse(BaseModel):
    transaction_id: str
    project_id: str
    beneficiary_id: Optional[str]
    amount: float
    transaction_type: TransactionType
    date: datetime
    description: str
    approved_by: str

# =====================================================
# 8. AUDIT LOGS COLLECTION
# =====================================================

class AuditLog(BaseModel):
    log_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    action: str
    entity_type: str  # "beneficiary", "project", "application", etc.
    entity_id: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    ip_address: Optional[str] = None
    details: Optional[Dict[str, Any]] = None

    class Config:
        json_schema_extra = {
            "example": {
                "user_id": "uuid-user-789",
                "action": "APPROVE_APPLICATION",
                "entity_type": "application",
                "entity_id": "uuid-application-123",
                "ip_address": "192.168.1.1"
            }
        }

class AuditLogCreate(BaseModel):
    user_id: str
    action: str
    entity_type: str
    entity_id: str
    ip_address: Optional[str] = None
    details: Optional[Dict[str, Any]] = None

class AuditLogResponse(BaseModel):
    log_id: str
    user_id: str
    action: str
    entity_type: str
    entity_id: str
    timestamp: datetime
    ip_address: Optional[str]
    details: Optional[Dict[str, Any]]

# =====================================================
# REPORTS MODULE - PHASE 8
# =====================================================

class ReportType(str, Enum):
    BENEFICIARIES = "beneficiaries"
    PROJECTS = "projects"
    APPLICATIONS = "applications"
    OUTCOMES = "outcomes"
    FINANCIAL = "financial"

class ReportFormat(str, Enum):
    PDF = "pdf"
    EXCEL = "excel"
    CSV = "csv"

class ReportStatus(str, Enum):
    PENDING = "pending"
    GENERATING = "generating"
    COMPLETED = "completed"
    FAILED = "failed"

class Report(BaseModel):
    report_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    report_name: str
    report_type: ReportType
    format: ReportFormat
    status: ReportStatus = ReportStatus.PENDING
    filters: Optional[Dict[str, Any]] = None
    generated_by: str  # user_id
    generated_by_name: str
    generated_by_role: str
    file_path: Optional[str] = None
    file_size: Optional[int] = None
    total_records: Optional[int] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None

    class Config:
        json_schema_extra = {
            "example": {
                "report_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
                "report_name": "Beneficiaries Report - June 2025",
                "report_type": "beneficiaries",
                "format": "pdf",
                "status": "completed",
                "filters": {"state": "Maharashtra", "status": "active"},
                "generated_by": "user123",
                "generated_by_name": "John Doe",
                "generated_by_role": "state_officer",
                "file_path": "/app/backend/reports/beneficiaries_20250625_143022.pdf",
                "file_size": 524288,
                "total_records": 150,
                "created_at": "2025-06-25T14:30:22Z",
                "completed_at": "2025-06-25T14:30:45Z"
            }
        }
