# PM-AJAY GIA Database Schema Documentation

## Overview
This document describes the complete database schema for the AI-Powered PM-AJAY GIA Beneficiary Management System.

**Database Type:** MongoDB  
**Total Collections:** 8  
**Primary Key Strategy:** UUID (Universal Unique Identifier)  

---

## Collections Summary

| Collection | Purpose | Key Fields |
|------------|---------|------------|
| **users** | User accounts and authentication | user_id, email, role |
| **beneficiaries** | SC beneficiary records | beneficiary_id, personal_info, sc_category_details |
| **projects** | GIA projects (Income, Skill, Infrastructure) | project_id, category, budget |
| **applications** | Application workflow tracking | application_id, beneficiary_id, project_id, workflow_status |
| **documents** | Uploaded documents with AI verification | document_id, beneficiary_id, document_type |
| **progress_tracking** | Beneficiary progress and outcomes | tracking_id, beneficiary_id, project_id, milestones |
| **financial_tracking** | Budget allocation and disbursements | transaction_id, project_id, amount, transaction_type |
| **audit_logs** | System activity audit trail | log_id, user_id, action, timestamp |

---

## Detailed Schema

### 1. Users Collection
**Purpose:** Store user accounts for all system users (admins, officers, field workers, beneficiaries)

```json
{
  "user_id": "uuid-string",
  "name": "Rajesh Kumar",
  "email": "rajesh.kumar@gov.in",
  "phone": "+91-9876543210",
  "role": "district_officer",
  "state": "Maharashtra",
  "district": "Pune",
  "password_hash": "bcrypt-hashed-password",
  "created_at": "2025-01-15T10:30:00Z",
  "last_login": "2025-01-20T09:15:00Z"
}
```

**Field Descriptions:**
- `user_id`: Unique identifier (UUID)
- `name`: Full name of the user
- `email`: Email address (used for login, unique)
- `phone`: Contact phone number
- `role`: User role (central_admin, state_officer, district_officer, field_worker, beneficiary)
- `state`: State assignment (null for central_admin)
- `district`: District assignment (null for central and state level users)
- `password_hash`: Bcrypt hashed password
- `created_at`: Account creation timestamp
- `last_login`: Last login timestamp

**Indexes:**
- `email` (unique)
- `user_id` (unique)
- `role`
- `state + district` (compound)

**Constraints:**
- Email must be unique
- Role must be one of: central_admin, state_officer, district_officer, field_worker, beneficiary

---

### 2. Beneficiaries Collection
**Purpose:** Store SC beneficiary records with eligibility information and AI assessment

```json
{
  "beneficiary_id": "uuid-string",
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
  "ai_eligibility_score": 85.5,
  "ai_analysis": {
    "reasons": [
      "Valid SC certificate",
      "Income below poverty line",
      "Age within eligible range"
    ],
    "flags": [],
    "recommendations": [
      "Suitable for skill development programs",
      "Consider agricultural training"
    ]
  },
  "verification_status": "verified",
  "documents": ["doc-uuid-1", "doc-uuid-2"],
  "assigned_projects": ["project-uuid-1"],
  "created_by": "user-uuid-field-worker",
  "created_at": "2025-01-15T10:30:00Z",
  "status": "active",
  "state": "Maharashtra",
  "district": "Pune"
}
```

**Field Descriptions:**
- `beneficiary_id`: Unique identifier (UUID)
- `personal_info`: Nested object with personal details
  - `name`: Full name
  - `father_name`: Father's name
  - `dob`: Date of birth (ISO format)
  - `gender`: Gender (male, female, other)
  - `phone`: Contact number
  - `email`: Email address (optional)
  - `address`: Complete residential address
- `sc_category_details`: SC certificate information
  - `certificate_number`: Official SC certificate number
  - `issuing_authority`: Authority that issued the certificate
  - `validity`: Certificate validity date
- `eligibility_info`: Eligibility criteria data
  - `income`: Annual family income (in INR)
  - `education`: Educational qualification
  - `occupation`: Current occupation
  - `family_size`: Number of family members
- `ai_eligibility_score`: AI-generated eligibility score (0-100)
- `ai_analysis`: AI assessment results
  - `reasons`: List of eligibility reasons
  - `flags`: List of potential issues
  - `recommendations`: AI recommendations
- `verification_status`: Verification status (pending, verified, rejected)
- `documents`: Array of document IDs
- `assigned_projects`: Array of project IDs
- `created_by`: User ID of the person who registered
- `created_at`: Registration timestamp
- `status`: Current status (active, inactive, completed)
- `state`: State location
- `district`: District location

**Indexes:**
- `beneficiary_id` (unique)
- `personal_info.phone`
- `sc_category_details.certificate_number`
- `verification_status`
- `state + district` (compound)
- `ai_eligibility_score`
- `status`

---

### 3. Projects Collection
**Purpose:** Store GIA projects across three categories

```json
{
  "project_id": "uuid-string",
  "project_name": "Digital Skills Training Program",
  "category": "skill_development",
  "description": "6-month program to train SC youth in computer skills and digital literacy",
  "budget_allocated": 5000000.00,
  "budget_utilized": 1250000.00,
  "state": "Maharashtra",
  "district": "Pune",
  "start_date": "2025-01-01",
  "end_date": "2025-06-30",
  "target_beneficiaries": 200,
  "enrolled_beneficiaries": 45,
  "status": "active",
  "milestones": [
    {
      "milestone_id": "milestone-uuid-1",
      "title": "Basic Computer Training",
      "description": "Complete basic computer operations module",
      "target_date": "2025-02-15",
      "completed": true,
      "completed_date": "2025-02-10"
    }
  ],
  "created_by": "user-uuid-state-officer",
  "created_at": "2024-12-15T10:30:00Z"
}
```

**Field Descriptions:**
- `project_id`: Unique identifier (UUID)
- `project_name`: Name of the project
- `category`: Project category (income_generation, skill_development, infrastructure)
- `description`: Detailed project description
- `budget_allocated`: Total budget allocated (INR)
- `budget_utilized`: Budget utilized so far (INR)
- `state`: State where project is implemented
- `district`: District where project is implemented
- `start_date`: Project start date
- `end_date`: Project end date
- `target_beneficiaries`: Target number of beneficiaries
- `enrolled_beneficiaries`: Current enrolled count
- `status`: Project status (planned, active, completed, on_hold)
- `milestones`: Array of project milestones
  - `milestone_id`: Unique milestone ID
  - `title`: Milestone title
  - `description`: Milestone description
  - `target_date`: Target completion date
  - `completed`: Completion status
  - `completed_date`: Actual completion date
- `created_by`: User ID who created the project
- `created_at`: Project creation timestamp

**Indexes:**
- `project_id` (unique)
- `category`
- `status`
- `state + district` (compound)
- `start_date`
- `end_date`

---

### 4. Applications Collection
**Purpose:** Track application workflow from submission to approval

```json
{
  "application_id": "uuid-string",
  "beneficiary_id": "beneficiary-uuid",
  "project_id": "project-uuid",
  "application_date": "2025-01-15T10:30:00Z",
  "ai_screening_result": "eligible",
  "ai_recommendations": "High eligibility score. Recommend fast-track approval.",
  "workflow_status": "district_approved",
  "comments": [
    {
      "comment_id": "comment-uuid-1",
      "user_id": "user-uuid-field-worker",
      "user_name": "Priya Singh",
      "comment": "Field verification completed. All documents valid.",
      "timestamp": "2025-01-16T14:20:00Z"
    }
  ],
  "approved_by": "user-uuid-district-officer",
  "approved_at": "2025-01-18T11:00:00Z",
  "rejection_reason": null
}
```

**Field Descriptions:**
- `application_id`: Unique identifier (UUID)
- `beneficiary_id`: Reference to beneficiary
- `project_id`: Reference to project
- `application_date`: Application submission timestamp
- `ai_screening_result`: AI screening result (eligible/not_eligible)
- `ai_recommendations`: AI recommendations text
- `workflow_status`: Current workflow status (submitted, ai_screened, field_verified, district_approved, state_approved, rejected)
- `comments`: Array of comments/feedback
  - `comment_id`: Unique comment ID
  - `user_id`: User who commented
  - `user_name`: Name of user
  - `comment`: Comment text
  - `timestamp`: Comment timestamp
- `approved_by`: User ID who approved (if approved)
- `approved_at`: Approval timestamp
- `rejection_reason`: Reason for rejection (if rejected)

**Indexes:**
- `application_id` (unique)
- `beneficiary_id`
- `project_id`
- `workflow_status`
- `application_date`

**Workflow States:**
1. submitted → Initial submission
2. ai_screened → AI has analyzed
3. field_verified → Field worker verified
4. district_approved → District officer approved
5. state_approved → State officer approved (final)
6. rejected → Application rejected

---

### 5. Documents Collection
**Purpose:** Store uploaded documents with AI verification results

```json
{
  "document_id": "uuid-string",
  "beneficiary_id": "beneficiary-uuid",
  "document_type": "sc_certificate",
  "file_url": "/uploads/documents/sc_cert_12345.pdf",
  "ai_verification_status": "verified",
  "ai_extracted_data": {
    "certificate_number": "MH/SC/2024/12345",
    "name": "Ram Kumar",
    "issuing_authority": "District Magistrate, Pune",
    "issue_date": "2024-01-15",
    "validity": "2029-12-31"
  },
  "ai_confidence_score": 0.95,
  "uploaded_by": "user-uuid-field-worker",
  "uploaded_at": "2025-01-15T10:30:00Z",
  "verified_by": "user-uuid-district-officer",
  "verified_at": "2025-01-16T09:00:00Z"
}
```

**Field Descriptions:**
- `document_id`: Unique identifier (UUID)
- `beneficiary_id`: Reference to beneficiary
- `document_type`: Type of document (sc_certificate, income_proof, identity_proof, address_proof, photo)
- `file_url`: File storage path/URL
- `ai_verification_status`: AI verification status (pending, verified, flagged, rejected)
- `ai_extracted_data`: Data extracted by AI from document
- `ai_confidence_score`: AI confidence score (0-1)
- `uploaded_by`: User ID who uploaded
- `uploaded_at`: Upload timestamp
- `verified_by`: User ID who manually verified
- `verified_at`: Manual verification timestamp

**Indexes:**
- `document_id` (unique)
- `beneficiary_id`
- `document_type`
- `ai_verification_status`

---

### 6. Progress Tracking Collection
**Purpose:** Track beneficiary progress in projects and measure outcomes

```json
{
  "tracking_id": "uuid-string",
  "beneficiary_id": "beneficiary-uuid",
  "project_id": "project-uuid",
  "milestones_completed": ["milestone-uuid-1", "milestone-uuid-2"],
  "current_status": "In Progress - Module 3 of 6",
  "outcome_metrics": {
    "income_increase": 15000.00,
    "skill_acquired": "Basic Computer Operations, MS Office",
    "employment_status": "Training",
    "other_metrics": {
      "attendance_percentage": 95,
      "assessment_score": 88
    }
  },
  "ai_success_prediction": 87.5,
  "last_updated": "2025-01-20T15:30:00Z"
}
```

**Field Descriptions:**
- `tracking_id`: Unique identifier (UUID)
- `beneficiary_id`: Reference to beneficiary
- `project_id`: Reference to project
- `milestones_completed`: Array of completed milestone IDs
- `current_status`: Current progress status description
- `outcome_metrics`: Measured outcomes
  - `income_increase`: Income increase in INR
  - `skill_acquired`: Skills learned
  - `employment_status`: Current employment status
  - `other_metrics`: Additional custom metrics
- `ai_success_prediction`: AI prediction of success (0-100)
- `last_updated`: Last update timestamp

**Indexes:**
- `tracking_id` (unique)
- `beneficiary_id`
- `project_id`
- `beneficiary_id + project_id` (compound)

---

### 7. Financial Tracking Collection
**Purpose:** Track all financial transactions (allocations, disbursements, utilizations)

```json
{
  "transaction_id": "uuid-string",
  "project_id": "project-uuid",
  "beneficiary_id": "beneficiary-uuid",
  "amount": 25000.00,
  "transaction_type": "disbursement",
  "date": "2025-01-15T10:30:00Z",
  "description": "First installment for skill training program",
  "approved_by": "user-uuid-state-officer"
}
```

**Field Descriptions:**
- `transaction_id`: Unique identifier (UUID)
- `project_id`: Reference to project
- `beneficiary_id`: Reference to beneficiary (optional, for beneficiary-specific transactions)
- `amount`: Transaction amount (INR)
- `transaction_type`: Type (allocation, disbursement, utilization)
- `date`: Transaction date
- `description`: Transaction description
- `approved_by`: User ID who approved the transaction

**Indexes:**
- `transaction_id` (unique)
- `project_id`
- `beneficiary_id`
- `transaction_type`
- `date`

**Transaction Types:**
- **allocation**: Budget allocated to a project
- **disbursement**: Funds disbursed to beneficiary
- **utilization**: Funds utilized/spent

---

### 8. Audit Logs Collection
**Purpose:** Complete audit trail of all system actions

```json
{
  "log_id": "uuid-string",
  "user_id": "user-uuid",
  "action": "APPROVE_APPLICATION",
  "entity_type": "application",
  "entity_id": "application-uuid",
  "timestamp": "2025-01-20T15:30:00Z",
  "ip_address": "192.168.1.1",
  "details": {
    "previous_status": "district_approved",
    "new_status": "state_approved",
    "comment": "Approved after review"
  }
}
```

**Field Descriptions:**
- `log_id`: Unique identifier (UUID)
- `user_id`: User who performed the action
- `action`: Action performed (e.g., CREATE_BENEFICIARY, APPROVE_APPLICATION, UPDATE_PROJECT)
- `entity_type`: Type of entity affected (beneficiary, project, application, document, etc.)
- `entity_id`: ID of the affected entity
- `timestamp`: When action occurred
- `ip_address`: IP address of user (optional)
- `details`: Additional details about the action (optional)

**Indexes:**
- `log_id` (unique)
- `user_id`
- `entity_type`
- `entity_id`
- `timestamp`
- `action`

**Common Actions:**
- CREATE_BENEFICIARY, UPDATE_BENEFICIARY, DELETE_BENEFICIARY
- CREATE_PROJECT, UPDATE_PROJECT
- SUBMIT_APPLICATION, APPROVE_APPLICATION, REJECT_APPLICATION
- UPLOAD_DOCUMENT, VERIFY_DOCUMENT
- UPDATE_PROGRESS
- CREATE_TRANSACTION
- LOGIN, LOGOUT

---

## Relationships

### Entity Relationship Diagram (Textual)

```
USERS (1) ----< creates >---- (M) BENEFICIARIES
USERS (1) ----< creates >---- (M) PROJECTS
USERS (1) ----< performs >---- (M) AUDIT_LOGS

BENEFICIARIES (1) ----< has >---- (M) DOCUMENTS
BENEFICIARIES (1) ----< applies >---- (M) APPLICATIONS
BENEFICIARIES (1) ----< tracked in >---- (M) PROGRESS_TRACKING
BENEFICIARIES (1) ----< receives >---- (M) FINANCIAL_TRACKING

PROJECTS (1) ----< receives >---- (M) APPLICATIONS
PROJECTS (1) ----< tracks >---- (M) PROGRESS_TRACKING
PROJECTS (1) ----< has >---- (M) FINANCIAL_TRACKING

APPLICATIONS links BENEFICIARIES (M) <----> (M) PROJECTS
```

---

## Data Types & Validation

### Field Type Standards

| Field Type | MongoDB Type | Python Type | Validation |
|------------|--------------|-------------|------------|
| IDs | String | str | UUID format |
| Names | String | str | Non-empty, max 200 chars |
| Email | String | EmailStr | Valid email format |
| Phone | String | str | Valid phone format |
| Amount | Number | float | Positive number |
| Date | ISODate | date | ISO 8601 format |
| DateTime | ISODate | datetime | ISO 8601 with timezone |
| Status | String | Enum | Must be from predefined list |
| Score | Number | float | 0-100 range |

---

## Security Considerations

### Sensitive Data
- **Passwords**: Always stored as bcrypt hash, never plain text
- **Personal Information**: Encrypted at rest
- **SC Certificates**: Access restricted by role
- **Financial Data**: Audit trail mandatory

### Access Control
- All queries filtered by user role and geographic assignment
- State officers can only access their state data
- District officers can only access their district data
- Field workers can only view/edit data they created
- Beneficiaries can only view their own data

---

## Performance Optimization

### Indexing Strategy
1. **Primary Keys**: Unique indexes on all ID fields
2. **Foreign Keys**: Indexes on all reference fields
3. **Query Fields**: Indexes on commonly queried fields (status, dates, locations)
4. **Compound Indexes**: For multi-field queries (state+district)

### Query Optimization
- Use projection to fetch only required fields
- Implement pagination for large result sets
- Use aggregation pipeline for complex analytics
- Cache frequently accessed data (project lists, user roles)

---

## Backup & Recovery

### Backup Strategy
- **Frequency**: Daily automated backups
- **Retention**: 30 days rolling backup
- **Critical Data**: Real-time replication for audit logs

### Recovery Procedures
- Point-in-time recovery capability
- Automated backup verification
- Disaster recovery plan with RTO < 4 hours

---

## Migration & Versioning

### Schema Version
**Current Version**: 1.0.0  
**Last Updated**: January 2025

### Future Enhancements
- Add geospatial indexes for location-based queries
- Implement full-text search on descriptions
- Add time-series collections for analytics
- Implement data archival for completed projects

---

## Database Sizing Estimates

### Expected Data Volume (Year 1)

| Collection | Estimated Documents | Avg Document Size | Total Size |
|------------|---------------------|-------------------|------------|
| users | 10,000 | 500 bytes | 5 MB |
| beneficiaries | 1,000,000 | 2 KB | 2 GB |
| projects | 10,000 | 1 KB | 10 MB |
| applications | 2,000,000 | 1 KB | 2 GB |
| documents | 5,000,000 | 500 bytes | 2.5 GB |
| progress_tracking | 1,000,000 | 1 KB | 1 GB |
| financial_tracking | 500,000 | 500 bytes | 250 MB |
| audit_logs | 10,000,000 | 400 bytes | 4 GB |
| **TOTAL** | **19,520,000** | | **~12 GB** |

### Storage Requirements
- **Year 1**: ~15 GB (with indexes and overhead)
- **Year 3**: ~45 GB (projected growth)
- **Recommendation**: Provision 100 GB for 3-year growth

---

## Conclusion

This database schema is designed to:
- ✅ Support all PM-AJAY GIA requirements
- ✅ Enable AI-powered features
- ✅ Ensure data integrity and consistency
- ✅ Provide comprehensive audit trail
- ✅ Scale to millions of beneficiaries
- ✅ Support complex reporting and analytics
- ✅ Maintain security and privacy

**Status**: ✅ Ready for implementation
