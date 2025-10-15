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
    SUBMITTED = "submitted"
    AI_SCREENED = "ai_screened"
    FIELD_VERIFIED = "field_verified"
    DISTRICT_APPROVED = "district_approved"
    STATE_APPROVED = "state_approved"
    REJECTED = "rejected"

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

class Milestone(BaseModel):
    milestone_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    target_date: date
    completed: bool = False
    completed_date: Optional[date] = None

class Project(BaseModel):
    project_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_name: str
    category: ProjectCategory
    description: str
    budget_allocated: float
    budget_utilized: float = 0.0
    state: str
    district: str
    start_date: date
    end_date: date
    target_beneficiaries: int
    enrolled_beneficiaries: int = 0
    status: ProjectStatus = ProjectStatus.PLANNED
    milestones: List[Milestone] = []
    created_by: str  # User ID
    created_at: datetime = Field(default_factory=datetime.utcnow)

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
    project_name: str
    category: ProjectCategory
    description: str
    budget_allocated: float
    state: str
    district: str
    start_date: date
    end_date: date
    target_beneficiaries: int
    milestones: Optional[List[Milestone]] = []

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

class Comment(BaseModel):
    comment_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_name: str
    comment: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class Application(BaseModel):
    application_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    beneficiary_id: str
    project_id: str
    application_date: datetime = Field(default_factory=datetime.utcnow)
    ai_screening_result: Optional[str] = None  # "eligible" or "not_eligible"
    ai_recommendations: Optional[str] = None
    workflow_status: WorkflowStatus = WorkflowStatus.SUBMITTED
    comments: List[Comment] = []
    approved_by: Optional[str] = None  # User ID
    approved_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None

    class Config:
        json_schema_extra = {
            "example": {
                "beneficiary_id": "uuid-beneficiary-123",
                "project_id": "uuid-project-456"
            }
        }

class ApplicationCreate(BaseModel):
    beneficiary_id: str
    project_id: str

class ApplicationResponse(BaseModel):
    application_id: str
    beneficiary_id: str
    project_id: str
    application_date: datetime
    ai_screening_result: Optional[str]
    ai_recommendations: Optional[str]
    workflow_status: WorkflowStatus
    comments: List[Comment]
    approved_by: Optional[str]
    approved_at: Optional[datetime]
    rejection_reason: Optional[str]

class ApplicationStatusUpdate(BaseModel):
    workflow_status: WorkflowStatus
    comment: Optional[str] = None
    rejection_reason: Optional[str] = None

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
