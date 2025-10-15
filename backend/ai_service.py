"""
AI Service Module
Gemini AI Integration for Eligibility Assessment
"""

import os
import json
import logging
from typing import Dict, Any, Optional
from datetime import datetime, timezone, date
import google.generativeai as genai
from dateutil.relativedelta import relativedelta
from dateutil import parser

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize Gemini
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")
if not GEMINI_API_KEY:
    logger.error("GEMINI_API_KEY not found in environment variables")
    raise ValueError("GEMINI_API_KEY is required")

genai.configure(api_key=GEMINI_API_KEY)

# Use Gemini 2.0 Flash model for fast, cost-effective results
MODEL_NAME = "gemini-2.0-flash-exp"
model = genai.GenerativeModel(MODEL_NAME)

logger.info(f"Gemini AI initialized with model: {MODEL_NAME}")


# Database Schema Reference for NLQ
DATABASE_SCHEMA = """
PM-AJAY GIA SYSTEM DATABASE SCHEMA:

1. BENEFICIARIES COLLECTION (beneficiaries_collection):
   - beneficiary_id (string, UUID)
   - personal_info.name (string)
   - personal_info.father_name (string)
   - personal_info.dob (date, format: YYYY-MM-DD)
   - personal_info.gender (string: male/female/other)
   - personal_info.phone (string)
   - personal_info.email (string)
   - personal_info.address (string)
   - sc_category_details.certificate_number (string)
   - sc_category_details.issuing_authority (string)
   - sc_category_details.validity (date)
   - eligibility_info.income (number, annual income in INR)
   - eligibility_info.education (string)
   - eligibility_info.occupation (string)
   - eligibility_info.family_size (number)
   - ai_eligibility_score (number, 0-100)
   - verification_status (string: pending_verification/verified/rejected)
   - status (string: active/inactive/completed)
   - state (string)
   - district (string)
   - created_at (datetime)
   - created_by (string, user_id)

2. PROJECTS COLLECTION (projects_collection):
   - project_id (string, UUID)
   - project_name (string)
   - category (string: income_generation/skill_development/infrastructure)
   - description (string)
   - budget_allocated (number, in INR)
   - budget_utilized (number, in INR)
   - state (string)
   - district (string)
   - start_date (date)
   - end_date (date)
   - target_beneficiaries (number)
   - enrolled_beneficiaries (number)
   - status (string: planned/active/completed/on_hold)
   - created_at (datetime)

3. APPLICATIONS COLLECTION (applications_collection):
   - application_id (string, UUID)
   - beneficiary_id (string, references beneficiaries)
   - project_id (string, references projects)
   - application_date (datetime)
   - workflow_status (string: submitted/ai_screened/field_verified/district_approved/state_approved/rejected)
   - status (string: pending/approved/rejected)
   - created_at (datetime)

4. DOCUMENTS COLLECTION (documents_collection):
   - document_id (string, UUID)
   - beneficiary_id (string, references beneficiaries)
   - document_type (string: sc_certificate/income_proof/identity_proof/address_proof/photo)
   - ai_verification_status (string: pending/verified/flagged/rejected)
   - uploaded_at (datetime)

5. USERS COLLECTION (users_collection):
   - user_id (string, UUID)
   - name (string)
   - email (string)
   - role (string: central_admin/state_officer/district_officer/field_worker/beneficiary)
   - state (string)
   - district (string)
   - created_at (datetime)
"""


def calculate_age(date_of_birth: str) -> int:
    """
    Calculate age from date of birth string
    
    Args:
        date_of_birth: Date string in ISO format (YYYY-MM-DD)
    
    Returns:
        Age in years
    """
    try:
        # Handle empty or None values
        if not date_of_birth:
            return 0
        
        # Parse date of birth - handle both string and date object
        if isinstance(date_of_birth, str):
            dob = parser.parse(date_of_birth)
        elif isinstance(date_of_birth, datetime):
            dob = date_of_birth
        elif isinstance(date_of_birth, date):
            dob = datetime.combine(date_of_birth, datetime.min.time())
        else:
            logger.error(f"Invalid date_of_birth type: {type(date_of_birth)}")
            return 0
        
        # Remove timezone info for consistent calculation
        if dob.tzinfo is not None:
            dob = dob.replace(tzinfo=None)
        
        # Use naive datetime for today
        today = datetime.now()
        
        # Calculate age using relativedelta
        age = relativedelta(today, dob).years
        
        # Validate age is reasonable (0-120)
        if age < 0 or age > 120:
            logger.warning(f"Calculated age {age} is out of reasonable range for DOB: {date_of_birth}")
            return 0
            
        return age
    except Exception as e:
        logger.error(f"Error calculating age from DOB '{date_of_birth}': {e}")
        return 0


def format_beneficiary_for_ai(beneficiary_data: Dict[str, Any]) -> str:
    """
    Format beneficiary data into human-readable text for AI analysis
    
    Args:
        beneficiary_data: Complete beneficiary data dictionary
    
    Returns:
        Formatted string
    """
    personal = beneficiary_data.get("personal_info", {})
    sc_details = beneficiary_data.get("sc_category_details", {})
    eligibility = beneficiary_data.get("eligibility_info", {})
    
    # Calculate age
    age = calculate_age(personal.get("dob", personal.get("date_of_birth", "")))
    
    # Handle address - could be string or dict
    address = personal.get("address", "")
    if isinstance(address, dict):
        address_str = f"{address.get('street', '')}, {address.get('city', '')}, {address.get('district', '')}, {address.get('state', '')} - {address.get('pin_code', '')}"
    else:
        address_str = str(address)
    
    formatted = f"""
BENEFICIARY PROFILE:

Personal Information:
- Name: {personal.get('name', 'N/A')}
- Father's Name: {personal.get('father_name', 'N/A')}
- Age: {age} years
- Gender: {personal.get('gender', 'N/A')}
- Phone: {personal.get('phone', 'N/A')}
- Email: {personal.get('email', 'N/A')}
- Address: {address_str}

SC Category Details:
- Certificate Number: {sc_details.get('certificate_number', 'N/A')}
- Issuing Authority: {sc_details.get('issuing_authority', 'N/A')}
- Certificate Validity: {sc_details.get('validity', sc_details.get('certificate_validity_date', 'N/A'))}

Eligibility Information:
- Annual Income: ₹{eligibility.get('income', eligibility.get('annual_income', 0)):,}
- Education Level: {eligibility.get('education', eligibility.get('education_level', 'N/A'))}
- Occupation: {eligibility.get('occupation', 'N/A')}
- Family Size: {eligibility.get('family_size', 'N/A')} members

State: {beneficiary_data.get('state', 'N/A')}
District: {beneficiary_data.get('district', 'N/A')}
"""
    return formatted.strip()


async def assess_eligibility(beneficiary_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Assess beneficiary eligibility using Gemini AI
    
    Analyzes the beneficiary profile against PM-AJAY GIA scheme criteria
    and provides eligibility score, reasoning, flags, and recommendations.
    
    Args:
        beneficiary_data: Complete beneficiary information
    
    Returns:
        Dictionary containing:
        - eligible: boolean
        - score: float (0-100)
        - reasoning: string
        - flags: list of potential issues
        - recommendations: list of suggestions
        - assessed_at: datetime
    
    Raises:
        Exception: If AI assessment fails
    """
    try:
        logger.info("Starting AI eligibility assessment")
        
        # Format beneficiary data
        formatted_profile = format_beneficiary_for_ai(beneficiary_data)
        
        # Calculate age for validation
        personal_info = beneficiary_data.get("personal_info", {})
        age = calculate_age(personal_info.get("dob", personal_info.get("date_of_birth", "")))
        
        # Get eligibility info
        eligibility_info = beneficiary_data.get("eligibility_info", {})
        annual_income = eligibility_info.get("income", eligibility_info.get("annual_income", 0))
        
        # Get SC details
        sc_details = beneficiary_data.get("sc_category_details", {})
        has_sc_certificate = bool(sc_details.get("certificate_number"))
        
        # Construct the AI prompt
        prompt = f"""
You are an expert eligibility assessment AI for the PM-AJAY GIA (Pradhan Mantri Antyodaya Jan Jyoti - Gainful Income Augmentation) scheme, a Government of India initiative for Scheduled Caste beneficiaries.

**PM-AJAY GIA SCHEME ELIGIBILITY CRITERIA:**

1. **Scheduled Caste (SC) Status:** MANDATORY
   - Must possess valid SC certificate issued by competent authority
   - Certificate must be current and not expired

2. **Age Requirement:**
   - Must be between 18 and 60 years of age
   - Productive working age population

3. **Income Threshold:**
   - Annual family income must be below ₹3,00,000 (Below Poverty Line indicator)
   - Priority to families with income below ₹1,50,000

4. **Geographic Targeting:**
   - Must be a resident of India
   - Preference for beneficiaries from economically backward districts
   - Must have valid address proof

5. **Previous Enrollment:**
   - Should not be currently enrolled in similar government skill/income generation schemes
   - No duplication of benefits

6. **Additional Positive Factors:**
   - Lower education levels (priority for skill development)
   - Unemployed or underemployed individuals
   - Female beneficiaries (gender equality)
   - Larger family size (greater need)

---

**BENEFICIARY PROFILE TO ASSESS:**

{formatted_profile}

---

**YOUR TASK:**

Analyze this beneficiary profile comprehensively and provide:

1. **ELIGIBILITY SCORE (0-100):**
   - 0-40: Not Eligible or Highly Questionable
   - 41-60: Marginally Eligible (requires verification)
   - 61-80: Eligible (meets basic criteria)
   - 81-100: Highly Eligible (strong candidate, priority)

   Scoring Guidelines:
   - SC Certificate Valid: +30 points (MANDATORY, 0 points if missing/expired)
   - Age 18-60: +20 points (0 points if outside range)
   - Income < ₹1,50,000: +20 points, Income ₹1,50,000-₹3,00,000: +10 points
   - Valid Address/District: +10 points
   - Education (Below Graduate): +10 points
   - Gender (Female): +5 points
   - Family Size (4+): +5 points

2. **DETAILED REASONING:**
   - Explain why you assigned this score
   - Mention which criteria are met/not met
   - Highlight strengths and weaknesses of the application
   - Be specific and reference actual data from the profile

3. **RED FLAGS (If Any):**
   - List any concerning issues that require attention
   - Examples: Missing SC certificate, Age out of range, Income too high, Incomplete information, Inconsistent data
   - Each flag should be actionable

4. **RECOMMENDATIONS:**
   - Specific actions to improve eligibility or address issues
   - Document requirements
   - Verification steps needed
   - Alternative schemes if not eligible for PM-AJAY GIA

5. **FINAL ELIGIBILITY STATUS:**
   - ELIGIBLE or NOT ELIGIBLE
   - If eligible, mention priority level (High/Medium/Low)

---

**OUTPUT FORMAT (Respond in JSON only):**

{{
  "eligible": true or false,
  "score": <number 0-100>,
  "priority_level": "High" or "Medium" or "Low" or "N/A",
  "reasoning": "Detailed explanation of the assessment...",
  "criteria_check": {{
    "sc_status": {{"met": true/false, "details": "..."}},
    "age_requirement": {{"met": true/false, "details": "..."}},
    "income_threshold": {{"met": true/false, "details": "..."}},
    "geographic_validity": {{"met": true/false, "details": "..."}},
    "documentation": {{"complete": true/false, "details": "..."}}
  }},
  "flags": [
    "Flag 1: Issue description",
    "Flag 2: Issue description"
  ],
  "recommendations": [
    "Recommendation 1: Action to take",
    "Recommendation 2: Action to take"
  ]
}}

**IMPORTANT:** 
- Be objective and fair in your assessment
- Base your evaluation solely on the provided criteria
- If information is missing, mention it in flags
- Provide actionable recommendations
- Return ONLY valid JSON, no additional text
"""

        # Call Gemini API
        logger.info("Calling Gemini API for assessment")
        response = model.generate_content(
            prompt,
            generation_config={
                "temperature": 0.3,  # Low temperature for consistent, factual responses
                "top_p": 0.8,
                "top_k": 40,
                "max_output_tokens": 2048,
            }
        )
        
        # Extract response text
        response_text = response.text.strip()
        logger.info(f"Received AI response: {response_text[:200]}...")
        
        # Parse JSON response
        # Remove markdown code blocks if present
        if response_text.startswith("```json"):
            response_text = response_text.replace("```json", "").replace("```", "").strip()
        elif response_text.startswith("```"):
            response_text = response_text.replace("```", "").strip()
        
        ai_result = json.loads(response_text)
        
        # Add metadata
        ai_result["assessed_at"] = datetime.now(timezone.utc).isoformat()
        ai_result["model_used"] = MODEL_NAME
        ai_result["api_version"] = "gemini-2.0"
        
        # Validate score is in range
        if not isinstance(ai_result.get("score"), (int, float)) or not (0 <= ai_result["score"] <= 100):
            logger.warning(f"Invalid score received: {ai_result.get('score')}, setting to 50")
            ai_result["score"] = 50.0
        
        logger.info(f"Assessment complete. Score: {ai_result['score']}, Eligible: {ai_result['eligible']}")
        
        return ai_result
        
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse AI response as JSON: {e}")
        logger.error(f"Response text: {response_text}")
        raise Exception(f"AI returned invalid JSON: {str(e)}")
    
    except Exception as e:
        logger.error(f"Error in AI eligibility assessment: {str(e)}")
        raise Exception(f"AI assessment failed: {str(e)}")


async def verify_document(
    document_data: Dict[str, Any],
    document_file_path: str,
    expected_beneficiary_data: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """
    Verify document authenticity and extract data using Gemini Vision
    
    Args:
        document_data: Document metadata (document_type, beneficiary_id, etc.)
        document_file_path: Local file path or URL to document image/PDF
        expected_beneficiary_data: Known beneficiary data for cross-validation
    
    Returns:
        Dictionary containing:
        - verified: boolean
        - confidence_score: float (0-100)
        - extracted_data: dict with extracted fields
        - issues: list of problems found
        - suggestions: string with recommendations
        - consistency_check: dict comparing with expected data
    
    Raises:
        Exception: If verification fails
    """
    try:
        logger.info(f"Starting document verification for type: {document_data.get('document_type')}")
        
        # Load document file
        # For images: Load as PIL Image
        # For PDFs: Convert first page to image
        import PIL.Image
        
        if document_file_path.endswith('.pdf'):
            # Convert PDF first page to image
            from pdf2image import convert_from_path
            images = convert_from_path(document_file_path, first_page=1, last_page=1)
            document_image = images[0]
        else:
            # Load image directly
            document_image = PIL.Image.open(document_file_path)
        
        # Get document type
        doc_type = document_data.get('document_type', 'unknown')
        
        # Build verification prompt based on document type
        prompt = build_document_verification_prompt(doc_type, expected_beneficiary_data)
        
        # Call Gemini Vision API
        logger.info("Calling Gemini Vision API for document analysis")
        
        # Use vision model - Flash supports vision capabilities
        vision_model = genai.GenerativeModel('gemini-2.0-flash-exp')
        
        response = vision_model.generate_content(
            [prompt, document_image],
            generation_config={
                "temperature": 0.1,  # Very low for factual extraction
                "top_p": 0.8,
                "top_k": 40,
                "max_output_tokens": 2048,
            }
        )
        
        # Extract response text
        response_text = response.text.strip()
        logger.info(f"Received vision response: {response_text[:200]}...")
        
        # Parse JSON response
        if response_text.startswith("```json"):
            response_text = response_text.replace("```json", "").replace("```", "").strip()
        elif response_text.startswith("```"):
            response_text = response_text.replace("```", "").strip()
        
        verification_result = json.loads(response_text)
        
        # Add metadata
        verification_result["verified_at"] = datetime.now(timezone.utc).isoformat()
        verification_result["model_used"] = "gemini-2.0-flash-vision"
        verification_result["document_type"] = doc_type
        
        # Validate confidence score
        if not isinstance(verification_result.get("confidence_score"), (int, float)):
            verification_result["confidence_score"] = 50.0
        
        # Ensure issues is a list
        if "issues" not in verification_result:
            verification_result["issues"] = []
        
        # Perform consistency check if expected data provided
        if expected_beneficiary_data:
            consistency = check_data_consistency(
                verification_result.get("extracted_data", {}),
                expected_beneficiary_data
            )
            verification_result["consistency_check"] = consistency
            
            # Update issues if inconsistencies found
            if consistency.get("inconsistencies"):
                verification_result["issues"].extend(consistency["inconsistencies"])
                verification_result["verified"] = False
        
        logger.info(f"Verification complete. Verified: {verification_result['verified']}, Confidence: {verification_result['confidence_score']}")
        
        return verification_result
        
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse vision response as JSON: {e}")
        raise Exception(f"AI returned invalid JSON: {str(e)}")
    
    except Exception as e:
        logger.error(f"Error in document verification: {str(e)}")
        raise Exception(f"Document verification failed: {str(e)}")


def build_document_verification_prompt(doc_type: str, expected_data: Optional[Dict] = None) -> str:
    """
    Build document-specific verification prompt
    """
    
    # Base prompt for all documents
    base_prompt = f"""
You are an expert document verification AI for the PM-AJAY GIA government scheme in India.

**TASK:** Analyze the uploaded {doc_type.replace('_', ' ').title()} document image and:
1. Extract all text and key information
2. Verify authenticity and detect fraud indicators
3. Check document quality and validity
4. Provide confidence score
5. List any issues or concerns

"""

    # Document-specific prompts
    if doc_type == "sc_certificate":
        specific_prompt = """
**SC CERTIFICATE VERIFICATION CHECKLIST:**

1. **Extract Information:**
   - Certificate Number
   - Beneficiary Name (Full Name as on certificate)
   - Father's Name / Guardian's Name
   - Date of Birth
   - Caste Category (specific SC caste name)
   - Issuing Authority (Tehsildar/SDM/Collector name)
   - Issue Date
   - Validity Date / Expiry Date
   - District and State
   - Seal/Stamp present (Yes/No)
   - Signature present (Yes/No)

2. **Authenticity Check:**
   - Is the document a valid government-issued SC certificate?
   - Does it have official letterhead/header?
   - Is there a government seal or stamp visible?
   - Is there an authorized signature?
   - Does the certificate number format look valid?
   - Are watermarks or security features visible?
   - Is the document expired or still valid?

3. **Quality Check:**
   - Is the document clear and readable?
   - Is it a scanned original or a photocopy?
   - Are there signs of tampering (cut-paste, digital editing)?
   - Is any critical information missing or unclear?

4. **Fraud Indicators:**
   - Check for signs of forgery or manipulation
   - Look for inconsistent fonts or alignment
   - Check if dates are logical (issue date before validity date)
   - Verify if the issuing authority name/designation is appropriate

"""
    
    elif doc_type == "income_proof":
        specific_prompt = """
**INCOME PROOF VERIFICATION CHECKLIST:**

1. **Extract Information:**
   - Document Type (Income Certificate/Salary Slip/Form 16/Bank Statement)
   - Beneficiary Name
   - Annual Income Amount (in figures and words)
   - Income Source (Occupation/Employer)
   - Assessment Year / Period
   - Issuing Authority (For certificate) or Employer Name (For salary slip)
   - Issue Date
   - Signature present (Yes/No)
   - Seal present (Yes/No)

2. **Authenticity Check:**
   - Is it an official income document?
   - Does it have proper letterhead (if certificate)?
   - Is the income amount clearly mentioned?
   - Is there verification from competent authority?
   - For salary slips: Check employer details, pay period
   - For certificates: Check issuing authority designation

3. **Amount Verification:**
   - Is the income below ₹3,00,000 (GIA threshold)?
   - Is the amount written in both figures and words matching?
   - Is the income period clearly mentioned?

4. **Fraud Indicators:**
   - Signs of amount manipulation
   - Unrealistic income figures
   - Missing employer/authority details
   - Inconsistent formatting

"""
    
    elif doc_type == "identity_proof":
        specific_prompt = """
**IDENTITY PROOF VERIFICATION CHECKLIST:**

1. **Extract Information:**
   - Document Type (Aadhaar/Voter ID/PAN/Driving License)
   - ID Number (Aadhaar: 12 digits, PAN: 10 alphanumeric)
   - Full Name
   - Date of Birth
   - Gender
   - Address (if present)
   - Photo present (Yes/No)
   - Issue Date / Valid Until

2. **Authenticity Check:**
   - Is it a valid government-issued ID?
   - Does the format match standard ID formats?
   - For Aadhaar: Check for UIDAI branding, hologram
   - For PAN: Check format (AAAAA9999A)
   - Is the photo clear and matches expected person?
   - Are security features visible?

3. **Quality Check:**
   - Is the document readable?
   - Is the ID number clearly visible?
   - Is personal information complete?

4. **Fraud Indicators:**
   - Signs of digital manipulation
   - ID number format invalid
   - Inconsistent photo
   - Poor quality fake document

"""
    
    elif doc_type == "address_proof":
        specific_prompt = """
**ADDRESS PROOF VERIFICATION CHECKLIST:**

1. **Extract Information:**
   - Document Type (Ration Card/Utility Bill/Bank Statement/Rent Agreement)
   - Beneficiary Name
   - Complete Address (House No, Street, Village/City, District, State, PIN)
   - Issue Date / Bill Date
   - Document Number (if applicable)

2. **Authenticity Check:**
   - Is it a valid address proof document?
   - Is the address complete with all details?
   - For utility bills: Check provider logo, account details
   - For ration card: Check for government seal
   - Is the document recent (within 6 months)?

3. **Address Verification:**
   - Is the address clearly readable?
   - Does it include PIN code?
   - Is district and state mentioned?
   - Does the name match expected beneficiary?

4. **Fraud Indicators:**
   - Fake utility bills
   - Inconsistent formatting
   - Missing critical address components
   - Suspiciously old documents

"""
    
    else:  # Generic document
        specific_prompt = """
**DOCUMENT VERIFICATION:**

1. Extract all visible text and information
2. Identify document type if possible
3. Check for authenticity indicators (seals, signatures, letterheads)
4. Assess document quality and readability
5. Flag any suspicious elements

"""

    # Add expected data comparison if provided
    if expected_data:
        comparison_prompt = f"""

**CROSS-VALIDATION WITH EXPECTED DATA:**

The beneficiary has provided the following information during registration:
- Name: {expected_data.get('name', 'N/A')}
- Father's Name: {expected_data.get('father_name', 'N/A')}
- Date of Birth: {expected_data.get('dob', 'N/A')}
- State: {expected_data.get('state', 'N/A')}
- District: {expected_data.get('district', 'N/A')}

**Compare the extracted information with the above data and report:**
- Do names match exactly? (Consider spelling variations)
- Does DOB match?
- Does location information match?
- Are there any inconsistencies?

"""
    else:
        comparison_prompt = ""

    # Output format
    output_format = """

---

**OUTPUT FORMAT (JSON ONLY):**

```json
{
  "verified": true or false,
  "confidence_score": <number 0-100>,
  "extracted_data": {
    "field_name_1": "extracted value",
    "field_name_2": "extracted value"
  },
  "document_quality": "excellent/good/fair/poor",
  "authenticity_indicators": {
    "has_seal": true/false,
    "has_signature": true/false,
    "has_letterhead": true/false,
    "has_watermark": true/false
  },
  "issues": [
    "Issue 1: Description",
    "Issue 2: Description"
  ],
  "fraud_indicators": [
    "Indicator 1 if any",
    "Indicator 2 if any"
  ],
  "suggestions": "Overall recommendation: Accept/Reject/Request Re-upload with reasons",
  "extraction_confidence": {
    "field_name_1": <0-100>,
    "field_name_2": <0-100>
  }
}
```

**IMPORTANT:**
- Set verified = true ONLY if document is clearly authentic, readable, and valid
- confidence_score should reflect overall confidence in verification (0-100)
- List ALL issues found, no matter how minor
- Be strict in fraud detection - flag anything suspicious
- Provide clear, actionable suggestions
- Return ONLY valid JSON, no additional text
"""

    return base_prompt + specific_prompt + comparison_prompt + output_format


def check_data_consistency(extracted_data: Dict, expected_data: Dict) -> Dict[str, Any]:
    """
    Check consistency between extracted document data and expected beneficiary data
    
    Returns:
        Dictionary with consistency analysis
    """
    inconsistencies = []
    matches = []
    
    # Name comparison
    if 'name' in extracted_data and 'name' in expected_data:
        extracted_name = extracted_data['name'].lower().strip()
        expected_name = expected_data['name'].lower().strip()
        
        # Simple string matching (can be enhanced with fuzzy matching)
        if extracted_name == expected_name:
            matches.append("Name matches exactly")
        elif extracted_name in expected_name or expected_name in extracted_name:
            matches.append("Name partially matches (spelling variation)")
        else:
            inconsistencies.append(f"Name mismatch: Document shows '{extracted_data['name']}' but expected '{expected_data['name']}'")
    
    # Date of Birth comparison
    if 'date_of_birth' in extracted_data and 'dob' in expected_data:
        # Normalize dates for comparison
        try:
            doc_dob = parser.parse(extracted_data['date_of_birth']).date()
            expected_dob = parser.parse(expected_data['dob']).date()
            
            if doc_dob == expected_dob:
                matches.append("Date of Birth matches")
            else:
                inconsistencies.append(f"DOB mismatch: Document shows {doc_dob} but expected {expected_dob}")
        except:
            inconsistencies.append("Unable to parse and compare dates")
    
    # Location comparison (state, district)
    if 'state' in extracted_data and 'state' in expected_data:
        if extracted_data['state'].lower() == expected_data['state'].lower():
            matches.append("State matches")
        else:
            inconsistencies.append(f"State mismatch: Document shows '{extracted_data['state']}' but expected '{expected_data['state']}'")
    
    if 'district' in extracted_data and 'district' in expected_data:
        if extracted_data['district'].lower() == expected_data['district'].lower():
            matches.append("District matches")
        else:
            inconsistencies.append(f"District mismatch: Document shows '{extracted_data['district']}' but expected '{expected_data['district']}'")
    
    # Father's name comparison
    if 'father_name' in extracted_data and 'father_name' in expected_data:
        extracted_fname = extracted_data['father_name'].lower().strip()
        expected_fname = expected_data['father_name'].lower().strip()
        
        if extracted_fname == expected_fname:
            matches.append("Father's name matches")
        elif extracted_fname in expected_fname or expected_fname in extracted_fname:
            matches.append("Father's name partially matches")
        else:
            inconsistencies.append(f"Father's name mismatch: Document shows '{extracted_data['father_name']}' but expected '{expected_data['father_name']}'")
    
    return {
        "consistent": len(inconsistencies) == 0,
        "matches": matches,
        "inconsistencies": inconsistencies,
        "match_score": len(matches) / (len(matches) + len(inconsistencies)) * 100 if (matches or inconsistencies) else 0
    }


def format_beneficiary_profile_for_recommendations(beneficiary_data: Dict) -> str:
    """
    Format beneficiary profile for project recommendations AI prompt
    
    Args:
        beneficiary_data: Complete beneficiary data dictionary
    
    Returns:
        Formatted string with beneficiary details for AI analysis
    """
    personal = beneficiary_data.get("personal_info", {})
    sc_details = beneficiary_data.get("sc_category_details", {})
    eligibility = beneficiary_data.get("eligibility_info", {})
    
    age = calculate_age(personal.get("dob", ""))
    
    profile = f"""
BENEFICIARY PROFILE FOR PROJECT MATCHING:

Personal Details:
- Name: {personal.get('name', 'N/A')}
- Age: {age} years
- Gender: {personal.get('gender', 'N/A')}
- Location: {beneficiary_data.get('district', 'N/A')}, {beneficiary_data.get('state', 'N/A')}

Education & Skills:
- Education Level: {eligibility.get('education', 'N/A')}
- Current Occupation: {eligibility.get('occupation', 'N/A')}

Economic Status:
- Annual Income: ₹{eligibility.get('income', 0):,}
- Family Size: {eligibility.get('family_size', 'N/A')} members

Eligibility:
- SC Certificate: Valid (Number: {sc_details.get('certificate_number', 'N/A')})
- AI Eligibility Score: {beneficiary_data.get('ai_eligibility_score', 'Not assessed')}/100
"""
    return profile.strip()


def format_projects_for_recommendations(projects: list) -> str:
    """
    Format available projects for project recommendations AI prompt
    
    Args:
        projects: List of project dictionaries
    
    Returns:
        Formatted string with project details for AI analysis
    """
    formatted = "AVAILABLE GIA PROJECTS:\n\n"
    
    for idx, project in enumerate(projects, 1):
        formatted += f"""
Project {idx}:
- ID: {project.get('project_id')}
- Name: {project.get('project_name')}
- Category: {project.get('category', 'N/A')}
- Description: {project.get('description', 'N/A')}
- Location: {project.get('district', 'Any')}, {project.get('state', 'Any')}
- Budget: ₹{project.get('budget_allocated', 0):,}
- Status: {project.get('status', 'N/A')}
- Target Beneficiaries: {project.get('target_beneficiaries', 'N/A')}
- Enrolled: {project.get('enrolled_beneficiaries', 0)}
- Duration: {project.get('start_date', 'TBD')} to {project.get('end_date', 'TBD')}

"""
    return formatted.strip()


async def recommend_projects_for_beneficiary(
    beneficiary_data: Dict[str, Any],
    available_projects: list,
    top_n: int = 10
) -> Dict[str, Any]:
    """
    Recommend suitable GIA projects for a beneficiary using AI
    
    Analyzes beneficiary profile and matches with suitable government income generation
    projects based on skills, location, education, and other factors.
    
    Args:
        beneficiary_data: Complete beneficiary profile
        available_projects: List of available projects
        top_n: Number of top recommendations to return (default 10)
    
    Returns:
        Dictionary containing:
        - recommendations: List of recommended projects with scores and reasoning
        - analysis_summary: Overall analysis
        - recommendation_strategy: How AI approached the matching
        - risk_factors: Potential challenges
        - support_needed: Support beneficiary needs
    
    Raises:
        Exception: If AI recommendation fails
    """
    try:
        logger.info(f"Starting project recommendations for beneficiary, analyzing {len(available_projects)} projects")
        
        # Format data for AI
        formatted_profile = format_beneficiary_profile_for_recommendations(beneficiary_data)
        formatted_projects = format_projects_for_recommendations(available_projects)
        
        # Construct the AI prompt
        prompt = f"""
You are an expert AI advisor for the PM-AJAY GIA (Pradhan Mantri Antyodaya Jan Jyoti - Gainful Income Augmentation) scheme. Your task is to recommend the most suitable income generation and skill development projects for a specific beneficiary.

{formatted_profile}

---

{formatted_projects}

---

**YOUR TASK:**

Analyze the beneficiary profile and recommend the TOP 5-10 most suitable projects from the available list above.

**MATCHING CRITERIA:**

1. **Geographic Compatibility (20 points):**
   - Is project available in beneficiary's location?
   - Proximity and accessibility
   - Local implementation capacity

2. **Skills & Education Match (25 points):**
   - Does beneficiary have required skills or can be trained?
   - Education level appropriate for project complexity
   - Prior experience alignment

3. **Economic Impact Potential (20 points):**
   - Expected income increase for this beneficiary
   - Sustainability of income generation
   - Return on investment for beneficiary

4. **Feasibility (15 points):**
   - Can beneficiary realistically participate given family obligations?
   - Time commitment compatible with current occupation
   - Physical and resource requirements manageable

5. **Category Appropriateness (10 points):**
   - Income generation vs skill development based on needs
   - Project type matches beneficiary aspirations
   - Alignment with beneficiary's demographic

6. **Project Availability (10 points):**
   - Enrollment capacity available
   - Project timeline suitable
   - Budget availability

**SCORING:**
- Calculate match score out of 100 for each project
- Only recommend projects with score >= 50
- Rank projects by match score (highest first)

**OUTPUT FORMAT (JSON only):**

```json
{{
  "recommendations": [
    {{
      "project_id": "uuid",
      "project_name": "Project name",
      "match_score": 85,
      "reasoning": "Detailed explanation of why this project is suitable (2-3 sentences)",
      "expected_outcome": "Expected benefit for beneficiary (income increase, skill gained, etc.)",
      "compatibility_factors": {{
        "geographic": 20,
        "skills_education": 22,
        "economic_impact": 18,
        "feasibility": 13,
        "category_fit": 8,
        "availability": 4
      }},
      "implementation_considerations": "Any special notes or requirements for this beneficiary",
      "alternative_options": "If project not immediately available, what alternatives exist"
    }}
  ],
  "analysis_summary": "Overall assessment of beneficiary's suitability for GIA projects",
  "recommendation_strategy": "How you approached the matching process",
  "risk_factors": ["Any factors that might affect success"],
  "support_needed": ["What support beneficiary needs to succeed in recommended projects"]
}}
```

**IMPORTANT:**
- Be realistic and practical in recommendations
- Consider beneficiary's actual circumstances
- Prioritize projects with highest success probability
- Provide actionable, detailed reasoning
- Return ONLY valid JSON, no additional text
"""

        # Call Gemini API
        logger.info("Calling Gemini API for project recommendations")
        response = model.generate_content(
            prompt,
            generation_config={
                "temperature": 0.4,  # Balanced between creativity and consistency
                "top_p": 0.9,
                "top_k": 40,
                "max_output_tokens": 3072,  # More tokens for detailed recommendations
            }
        )
        
        # Extract response text
        response_text = response.text.strip()
        logger.info(f"Received AI recommendations response: {response_text[:200]}...")
        
        # Parse JSON response
        if response_text.startswith("```json"):
            response_text = response_text.replace("```json", "").replace("```", "").strip()
        elif response_text.startswith("```"):
            response_text = response_text.replace("```", "").strip()
        
        recommendations = json.loads(response_text)
        
        # Add metadata
        recommendations["generated_at"] = datetime.now(timezone.utc).isoformat()
        recommendations["model_used"] = MODEL_NAME
        recommendations["beneficiary_id"] = beneficiary_data.get("beneficiary_id")
        recommendations["projects_analyzed"] = len(available_projects)
        
        # Ensure recommendations is a list
        if "recommendations" not in recommendations:
            recommendations["recommendations"] = []
        
        # Limit to top_n
        recommendations["recommendations"] = recommendations["recommendations"][:top_n]
        
        logger.info(f"Project recommendations complete. Generated {len(recommendations['recommendations'])} recommendations")
        
        return recommendations
        
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse AI recommendations as JSON: {e}")
        logger.error(f"Response text: {response_text}")
        raise Exception(f"AI returned invalid JSON: {str(e)}")
    
    except Exception as e:
        logger.error(f"Error in project recommendations: {str(e)}")
        raise Exception(f"Project recommendations failed: {str(e)}")


async def process_natural_language_query(
    query: str,
    user_context: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Process natural language query using AI and return results
    
    Args:
        query: Natural language question from user
        user_context: User information (role, state, district) for filtering
    
    Returns:
        Dictionary containing:
        - answer: Human-readable answer
        - data: Query results (list or dict)
        - visualization_suggestion: Recommended chart type
        - query_type: Type of query executed
        - mongodb_query: The generated MongoDB query (for debugging)
    """
    try:
        logger.info(f"Processing natural language query: {query}")
        
        # Step 1: Use AI to understand the query and generate MongoDB query
        prompt = f"""
You are an expert database query generator for the PM-AJAY GIA government scheme management system.

{DATABASE_SCHEMA}

**USER CONTEXT:**
- Role: {user_context.get('role', 'N/A')}
- State: {user_context.get('state', 'Any')}
- District: {user_context.get('district', 'Any')}

**ROLE-BASED ACCESS RULES:**
- central_admin: Can access all data nationwide
- state_officer: Can only access data from their state
- district_officer: Can only access data from their district
- field_worker: Can only access data from their district
- beneficiary: Can only access their own data

**USER QUERY:**
"{query}"

**YOUR TASK:**

1. Understand the user's question
2. Identify which collection(s) to query
3. Generate appropriate MongoDB query/aggregation pipeline
4. Apply role-based filters automatically
5. Determine what type of answer to provide
6. Suggest best visualization for the data

**OUTPUT FORMAT (JSON only):**

```json
{{
  "query_intent": "What the user wants to know (brief summary)",
  "collection": "Collection name (beneficiaries_collection/projects_collection/applications_collection/documents_collection/users_collection)",
  "query_type": "Type of query (count/list/aggregate/statistics/cross_collection)",
  "mongodb_query": {{
    "filter": {{}},  // MongoDB filter object
    "projection": {{}},  // Optional: fields to return
    "sort": {{}},  // Optional: sort order
    "limit": 100  // Optional: limit results
  }},
  "aggregation_pipeline": [],  // If aggregation needed, provide pipeline. Otherwise empty array
  "role_based_filter": {{  // Additional filter based on user role
    "state": "Maharashtra"  // Example: for state_officer
  }},
  "expected_result_type": "count/list/aggregate/statistics",
  "answer_template": "Template for formatting answer with placeholders like {{{{count}}}}, {{{{list}}}}, {{{{data}}}}",
  "visualization_suggestion": {{
    "type": "bar/pie/line/table/map/card",
    "title": "Chart title",
    "x_axis": "X-axis label or field",
    "y_axis": "Y-axis label or field",
    "reasoning": "Why this visualization is appropriate"
  }},
  "sample_answer": "Example of how the answer should look"
}}
```

**EXAMPLES:**

Query: "How many beneficiaries in Maharashtra?"
```json
{{
  "query_intent": "Count total beneficiaries in Maharashtra state",
  "collection": "beneficiaries_collection",
  "query_type": "count",
  "mongodb_query": {{
    "filter": {{"state": "Maharashtra"}},
    "projection": {{}},
    "sort": {{}},
    "limit": null
  }},
  "aggregation_pipeline": [],
  "role_based_filter": {{}},
  "expected_result_type": "count",
  "answer_template": "There are {{{{count}}}} beneficiaries registered in Maharashtra.",
  "visualization_suggestion": {{
    "type": "card",
    "title": "Beneficiaries in Maharashtra",
    "reasoning": "Simple count display works best as a stat card"
  }},
  "sample_answer": "There are 1,245 beneficiaries registered in Maharashtra."
}}
```

Query: "Show me skill development projects with low enrollment"
```json
{{
  "query_intent": "List skill development projects where enrolled count is less than 50% of target",
  "collection": "projects_collection",
  "query_type": "list",
  "mongodb_query": {{
    "filter": {{
      "category": "skill_development",
      "$expr": {{
        "$lt": ["$enrolled_beneficiaries", {{"$multiply": ["$target_beneficiaries", 0.5]}}]
      }}
    }},
    "projection": {{
      "project_name": 1,
      "enrolled_beneficiaries": 1,
      "target_beneficiaries": 1,
      "state": 1,
      "district": 1
    }},
    "sort": {{"enrolled_beneficiaries": 1}},
    "limit": 50
  }},
  "aggregation_pipeline": [],
  "role_based_filter": {{}},
  "expected_result_type": "list",
  "answer_template": "Found {{{{count}}}} skill development projects with enrollment below 50% of target capacity.",
  "visualization_suggestion": {{
    "type": "table",
    "title": "Skill Development Projects - Low Enrollment",
    "reasoning": "Table format best shows project details with multiple attributes"
  }},
  "sample_answer": "Found 12 skill development projects with enrollment below 50% of target capacity."
}}
```

**IMPORTANT:**
- Always apply role-based filters based on user context
- For counts, use simple filter queries
- For statistics, use aggregation pipelines
- Keep queries efficient (add limits when listing)
- Return ONLY valid JSON, no additional text
- Handle ambiguous queries by making reasonable assumptions
"""

        # Call Gemini AI
        logger.info("Calling Gemini AI for query understanding")
        response = model.generate_content(
            prompt,
            generation_config={
                "temperature": 0.2,  # Low temperature for consistent query generation
                "top_p": 0.8,
                "top_k": 40,
                "max_output_tokens": 2048,
            }
        )
        
        # Parse AI response
        response_text = response.text.strip()
        logger.info(f"Received AI query plan: {response_text[:200]}...")
        
        # Clean JSON
        if response_text.startswith("```json"):
            response_text = response_text.replace("```json", "").replace("```", "").strip()
        elif response_text.startswith("```"):
            response_text = response_text.replace("```", "").strip()
        
        query_plan = json.loads(response_text)
        
        # Step 2: Execute MongoDB query
        from database import (
            beneficiaries_collection,
            projects_collection,
            applications_collection,
            documents_collection,
            users_collection
        )
        
        # Map collection names to actual collections
        collection_map = {
            "beneficiaries_collection": beneficiaries_collection,
            "projects_collection": projects_collection,
            "applications_collection": applications_collection,
            "documents_collection": documents_collection,
            "users_collection": users_collection
        }
        
        collection_name = query_plan.get("collection")
        collection = collection_map.get(collection_name)
        
        if collection is None:
            raise Exception(f"Invalid collection: {collection_name}")
        
        # Build final query with role-based filters
        mongo_filter = query_plan.get("mongodb_query", {}).get("filter", {})
        role_filter = query_plan.get("role_based_filter", {})
        
        # Merge filters
        final_filter = {**mongo_filter, **role_filter}
        
        # Apply automatic role-based filtering
        user_role = user_context.get("role")
        if user_role == "state_officer" and user_context.get("state"):
            final_filter["state"] = user_context["state"]
        elif user_role in ["district_officer", "field_worker"] and user_context.get("district"):
            final_filter["district"] = user_context["district"]
            if user_context.get("state"):
                final_filter["state"] = user_context["state"]
        
        logger.info(f"Executing query on {collection_name} with filter: {final_filter}")
        
        # Execute query based on type
        query_type = query_plan.get("query_type")
        result_data = None
        
        if query_type == "count":
            result_data = await collection.count_documents(final_filter)
            logger.info(f"Count result: {result_data}")
            
        elif query_type == "list":
            projection = query_plan.get("mongodb_query", {}).get("projection", {})
            sort = query_plan.get("mongodb_query", {}).get("sort", {})
            limit = query_plan.get("mongodb_query", {}).get("limit", 100)
            
            cursor = collection.find(final_filter, projection)
            if sort:
                cursor = cursor.sort(list(sort.items()))
            if limit:
                cursor = cursor.limit(limit)
            
            result_data = await cursor.to_list(length=limit or 100)
            logger.info(f"List result: {len(result_data)} items")
            
        elif query_type == "aggregate" or query_plan.get("aggregation_pipeline"):
            pipeline = query_plan.get("aggregation_pipeline", [])
            
            # Add role filter as first stage if not already present
            if final_filter and (not pipeline or "$match" not in str(pipeline[0])):
                pipeline.insert(0, {"$match": final_filter})
            
            cursor = collection.aggregate(pipeline)
            result_data = await cursor.to_list(length=1000)
            logger.info(f"Aggregation result: {len(result_data)} items")
            
        else:
            # Default to list
            cursor = collection.find(final_filter).limit(100)
            result_data = await cursor.to_list(length=100)
        
        # Step 3: Format answer
        answer_template = query_plan.get("answer_template", "")
        
        if query_type == "count":
            answer = answer_template.replace("{{count}}", str(result_data))
        elif isinstance(result_data, list):
            answer = answer_template.replace("{{count}}", str(len(result_data)))
            # Add summary of results
            if len(result_data) > 0:
                answer += f" Here are the results."
            else:
                answer = "No records found matching your query."
        else:
            answer = answer_template
        
        # Step 4: Prepare response
        response_data = {
            "success": True,
            "query": query,
            "query_intent": query_plan.get("query_intent", ""),
            "answer": answer,
            "data": result_data,
            "data_count": len(result_data) if isinstance(result_data, list) else (1 if result_data else 0),
            "visualization_suggestion": query_plan.get("visualization_suggestion", {}),
            "query_type": query_type,
            "collection": collection_name,
            "mongodb_query": {
                "filter": final_filter,
                "type": query_type
            },
            "processed_at": datetime.now(timezone.utc).isoformat()
        }
        
        logger.info(f"NLQ processing complete. Answer: {answer}")
        return response_data
        
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse AI response: {e}")
        raise Exception(f"AI returned invalid response: {str(e)}")
    
    except Exception as e:
        logger.error(f"Error processing natural language query: {str(e)}")
        raise Exception(f"Query processing failed: {str(e)}")


def calculate_similarity_score(str1: str, str2: str) -> float:
    """
    Calculate similarity between two strings using Levenshtein distance
    
    Args:
        str1: First string
        str2: Second string
    
    Returns:
        Similarity score (0-100), 100 being identical
    """
    if not str1 or not str2:
        return 0.0
    
    # Normalize strings
    s1 = str1.lower().strip()
    s2 = str2.lower().strip()
    
    if s1 == s2:
        return 100.0
    
    # Calculate Levenshtein distance
    def levenshtein_distance(s1, s2):
        if len(s1) < len(s2):
            return levenshtein_distance(s2, s1)
        if len(s2) == 0:
            return len(s1)
        
        previous_row = range(len(s2) + 1)
        for i, c1 in enumerate(s1):
            current_row = [i + 1]
            for j, c2 in enumerate(s2):
                insertions = previous_row[j + 1] + 1
                deletions = current_row[j] + 1
                substitutions = previous_row[j] + (c1 != c2)
                current_row.append(min(insertions, deletions, substitutions))
            previous_row = current_row
        
        return previous_row[-1]
    
    distance = levenshtein_distance(s1, s2)
    max_length = max(len(s1), len(s2))
    
    # Convert distance to similarity percentage
    similarity = ((max_length - distance) / max_length) * 100
    return round(similarity, 2)


def normalize_phone(phone: str) -> str:
    """
    Normalize phone number by removing special characters
    
    Args:
        phone: Phone number string
    
    Returns:
        Normalized phone number (digits only)
    """
    if not phone:
        return ""
    # Remove +, -, spaces, parentheses
    import re
    return re.sub(r'[^\d]', '', phone)


async def detect_fraud_patterns(
    beneficiary_id: str,
    beneficiary_data: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Detect fraud patterns and suspicious activities for a beneficiary
    
    Uses combination of database pattern matching and AI analysis to identify:
    - Duplicate registrations (same person, different IDs)
    - Fake documents
    - Suspicious data patterns
    - High-risk indicators
    
    Args:
        beneficiary_id: UUID of beneficiary to check
        beneficiary_data: Complete beneficiary profile
    
    Returns:
        Dictionary containing:
        - fraud_risk_score: Overall risk score (0-100)
        - alert_level: LOW/MEDIUM/HIGH/CRITICAL
        - flags: List of specific fraud indicators
        - similar_records: List of potentially duplicate beneficiaries
        - document_issues: Document verification problems
        - pattern_analysis: Suspicious patterns detected
        - recommendation: What action to take
        - checked_at: Timestamp
    """
    try:
        logger.info(f"Starting fraud detection for beneficiary {beneficiary_id}")
        
        from database import beneficiaries_collection, documents_collection, applications_collection
        
        # Extract beneficiary details
        personal = beneficiary_data.get("personal_info", {})
        sc_details = beneficiary_data.get("sc_category_details", {})
        
        name = personal.get("name", "")
        phone = normalize_phone(personal.get("phone", ""))
        email = personal.get("email", "")
        certificate_number = sc_details.get("certificate_number", "")
        state = beneficiary_data.get("state", "")
        district = beneficiary_data.get("district", "")
        address = personal.get("address", "")
        
        # Initialize fraud detection results
        fraud_flags = []
        similar_records = []
        risk_score = 0
        
        # ==========================================
        # PATTERN 1: Exact Duplicate SC Certificate
        # ==========================================
        if certificate_number:
            duplicate_cert_cursor = beneficiaries_collection.find({
                "sc_category_details.certificate_number": certificate_number,
                "beneficiary_id": {"$ne": beneficiary_id}
            })
            duplicate_certs = await duplicate_cert_cursor.to_list(length=100)
            
            if duplicate_certs:
                risk_score += 60
                fraud_flags.append({
                    "severity": "CRITICAL",
                    "category": "duplicate_certificate",
                    "message": f"SC Certificate {certificate_number} is already used by {len(duplicate_certs)} other beneficiary(ies)",
                    "details": f"Duplicate certificate indicates potential identity theft or fraudulent registration"
                })
                
                for dup in duplicate_certs:
                    similar_records.append({
                        "beneficiary_id": dup.get("beneficiary_id"),
                        "name": dup.get("personal_info", {}).get("name"),
                        "match_type": "duplicate_certificate",
                        "match_score": 100,
                        "details": f"Same SC certificate: {certificate_number}"
                    })
        
        # ==========================================
        # PATTERN 2: Duplicate Phone Number
        # ==========================================
        if phone:
            duplicate_phone_cursor = beneficiaries_collection.find({
                "personal_info.phone": {"$regex": phone[-10:] if len(phone) >= 10 else phone, "$options": "i"},
                "beneficiary_id": {"$ne": beneficiary_id}
            })
            duplicate_phones = await duplicate_phone_cursor.to_list(length=100)
            
            if len(duplicate_phones) >= 3:
                risk_score += 40
                fraud_flags.append({
                    "severity": "HIGH",
                    "category": "duplicate_phone",
                    "message": f"Phone number used by {len(duplicate_phones)} other beneficiaries",
                    "details": "Multiple beneficiaries sharing same phone is highly suspicious"
                })
            elif len(duplicate_phones) > 0:
                risk_score += 20
                fraud_flags.append({
                    "severity": "MEDIUM",
                    "category": "duplicate_phone",
                    "message": f"Phone number shared with {len(duplicate_phones)} other beneficiary(ies)",
                    "details": "Could be family members or fraudulent registration"
                })
                
                for dup in duplicate_phones[:5]:  # Top 5
                    similar_records.append({
                        "beneficiary_id": dup.get("beneficiary_id"),
                        "name": dup.get("personal_info", {}).get("name"),
                        "match_type": "duplicate_phone",
                        "match_score": 90,
                        "details": f"Same phone: {phone}"
                    })
        
        # ==========================================
        # PATTERN 3: Duplicate Email
        # ==========================================
        if email:
            duplicate_email_cursor = beneficiaries_collection.find({
                "personal_info.email": email,
                "beneficiary_id": {"$ne": beneficiary_id}
            })
            duplicate_emails = await duplicate_email_cursor.to_list(length=100)
            
            if len(duplicate_emails) >= 2:
                risk_score += 30
                fraud_flags.append({
                    "severity": "HIGH",
                    "category": "duplicate_email",
                    "message": f"Email used by {len(duplicate_emails)} other beneficiaries",
                    "details": "Multiple registrations with same email address"
                })
                
                for dup in duplicate_emails[:5]:
                    similar_records.append({
                        "beneficiary_id": dup.get("beneficiary_id"),
                        "name": dup.get("personal_info", {}).get("name"),
                        "match_type": "duplicate_email",
                        "match_score": 85,
                        "details": f"Same email: {email}"
                    })
        
        # ==========================================
        # PATTERN 4: Similar Names (Fuzzy Matching)
        # ==========================================
        if name and district:
            # Find beneficiaries in same district with similar names
            similar_name_cursor = beneficiaries_collection.find({
                "district": district,
                "beneficiary_id": {"$ne": beneficiary_id}
            })
            similar_name_candidates = await similar_name_cursor.to_list(length=500)
            
            for candidate in similar_name_candidates:
                candidate_name = candidate.get("personal_info", {}).get("name", "")
                similarity = calculate_similarity_score(name, candidate_name)
                
                if similarity >= 90:  # 90% or more similar
                    risk_score += 25
                    fraud_flags.append({
                        "severity": "HIGH",
                        "category": "similar_name",
                        "message": f"Very similar name found: '{candidate_name}' ({similarity}% match)",
                        "details": "Possible duplicate registration with slight spelling variation"
                    })
                    
                    similar_records.append({
                        "beneficiary_id": candidate.get("beneficiary_id"),
                        "name": candidate_name,
                        "match_type": "similar_name",
                        "match_score": similarity,
                        "details": f"Name similarity: {similarity}% in same district"
                    })
                    
                    # Only flag once for similar names
                    break
        
        # ==========================================
        # PATTERN 5: Same Address (Multiple Beneficiaries)
        # ==========================================
        if address and len(address) > 50:
            # Normalize address for comparison
            same_address_cursor = beneficiaries_collection.find({
                "personal_info.address": {"$regex": address[:50], "$options": "i"},  # First 50 chars
                "beneficiary_id": {"$ne": beneficiary_id}
            })
            same_address_beneficiaries = await same_address_cursor.to_list(length=100)
            
            if len(same_address_beneficiaries) >= 5:
                risk_score += 25
                fraud_flags.append({
                    "severity": "MEDIUM",
                    "category": "same_address",
                    "message": f"{len(same_address_beneficiaries)} beneficiaries registered at same address",
                    "details": "Unusual to have many beneficiaries from exact same address"
                })
        
        # ==========================================
        # PATTERN 6: Document Fraud Indicators
        # ==========================================
        documents_cursor = documents_collection.find({
            "beneficiary_id": beneficiary_id
        })
        beneficiary_documents = await documents_cursor.to_list(length=100)
        
        flagged_documents = []
        for doc in beneficiary_documents:
            ai_verification = doc.get("ai_verification_details", {})
            fraud_indicators = ai_verification.get("fraud_indicators", [])
            
            if fraud_indicators:
                risk_score += 15
                flagged_documents.append({
                    "document_type": doc.get("document_type"),
                    "fraud_indicators": fraud_indicators,
                    "confidence_score": ai_verification.get("confidence_score", 0)
                })
        
        if flagged_documents:
            fraud_flags.append({
                "severity": "HIGH",
                "category": "document_fraud",
                "message": f"{len(flagged_documents)} document(s) flagged with fraud indicators",
                "details": "AI document verification detected suspicious documents"
            })
        
        # ==========================================
        # PATTERN 7: Suspicious Income Patterns
        # ==========================================
        income = beneficiary_data.get("eligibility_info", {}).get("income", 0)
        
        # Check if income is suspiciously just below threshold
        if 290000 <= income <= 299999:
            risk_score += 10
            fraud_flags.append({
                "severity": "LOW",
                "category": "suspicious_income",
                "message": f"Income (₹{income:,}) suspiciously close to ₹3L threshold",
                "details": "Many fraudulent applications report income just below eligibility limit"
            })
        
        # ==========================================
        # PATTERN 8: Unverified Status with Applications
        # ==========================================
        if beneficiary_data.get("verification_status") == "pending_verification":
            # Check if beneficiary has applied to projects before verification
            applications_cursor = applications_collection.find({
                "beneficiary_id": beneficiary_id
            })
            applications = await applications_cursor.to_list(length=100)
            
            if len(applications) > 0:
                risk_score += 15
                fraud_flags.append({
                    "severity": "MEDIUM",
                    "category": "unverified_applications",
                    "message": f"{len(applications)} application(s) submitted before verification",
                    "details": "Suspicious to apply before identity verification is complete"
                })
        
        # ==========================================
        # CAP RISK SCORE AT 100
        # ==========================================
        risk_score = min(risk_score, 100)
        
        # ==========================================
        # DETERMINE ALERT LEVEL
        # ==========================================
        if risk_score >= 80:
            alert_level = "CRITICAL"
        elif risk_score >= 60:
            alert_level = "HIGH"
        elif risk_score >= 40:
            alert_level = "MEDIUM"
        else:
            alert_level = "LOW"
        
        # ==========================================
        # USE AI FOR INTELLIGENT ANALYSIS
        # ==========================================
        
        # Prepare data for AI analysis
        analysis_context = f"""
FRAUD DETECTION ANALYSIS FOR BENEFICIARY:

Beneficiary ID: {beneficiary_id}
Name: {name}
District: {district}, {state}
Phone: {phone}
Email: {email}
SC Certificate: {certificate_number}
Income: ₹{income:,}
Verification Status: {beneficiary_data.get('verification_status')}

DATABASE PATTERN MATCHING RESULTS:
- Initial Risk Score: {risk_score}/100
- Alert Level: {alert_level}
- Flags Found: {len(fraud_flags)}

DETECTED PATTERNS:
{json.dumps(fraud_flags, indent=2)}

SIMILAR RECORDS FOUND: {len(similar_records)}
{json.dumps(similar_records[:5], indent=2)}

DOCUMENT ISSUES:
{json.dumps(flagged_documents, indent=2) if flagged_documents else "No document issues"}
"""

        ai_prompt = f"""
You are an expert fraud detection AI for the PM-AJAY GIA government scheme.

{analysis_context}

**YOUR TASK:**

Analyze the above fraud detection results and provide:

1. **Intelligent Assessment:**
   - Are the detected patterns truly indicative of fraud?
   - Could there be legitimate explanations?
   - What is the overall fraud likelihood?

2. **Additional Red Flags:**
   - Any patterns we might have missed?
   - Sophisticated fraud techniques?

3. **Risk Score Adjustment:**
   - Should the risk score be increased or decreased?
   - Provide adjusted score (0-100)

4. **Recommendations:**
   - What immediate actions should be taken?
   - What additional verification is needed?
   - Should this beneficiary be suspended?

**OUTPUT FORMAT (JSON only):**

```json
{{
  "ai_assessment": "Overall analysis of fraud likelihood (2-3 sentences)",
  "confidence_in_fraud": "low/medium/high/very_high",
  "adjusted_risk_score": <number 0-100>,
  "additional_flags": [
    "Any additional suspicious patterns detected by AI"
  ],
  "legitimate_explanations": [
    "Possible innocent reasons for the patterns"
  ],
  "recommended_actions": [
    "Specific action 1",
    "Specific action 2"
  ],
  "verification_needed": [
    "What needs to be verified manually"
  ],
  "fraud_sophistication": "low/medium/high",
  "should_suspend": true or false,
  "reasoning": "Detailed reasoning for the assessment"
}}
```

**IMPORTANT:**
- Consider cultural and social context (family members may share phone/address)
- Don't over-flag legitimate beneficiaries
- Focus on patterns that are truly indicative of fraud
- Be specific in recommendations
- Return ONLY valid JSON, no additional text
"""

        # Call Gemini AI
        logger.info("Calling Gemini AI for intelligent fraud analysis")
        response = model.generate_content(
            ai_prompt,
            generation_config={
                "temperature": 0.3,
                "top_p": 0.8,
                "top_k": 40,
                "max_output_tokens": 2048,
            }
        )
        
        # Parse AI response
        response_text = response.text.strip()
        logger.info(f"Received AI fraud analysis: {response_text[:200]}...")
        
        # Clean JSON
        if response_text.startswith("```json"):
            response_text = response_text.replace("```json", "").replace("```", "").strip()
        elif response_text.startswith("```"):
            response_text = response_text.replace("```", "").strip()
        
        ai_analysis = json.loads(response_text)
        
        # Use AI-adjusted risk score
        final_risk_score = ai_analysis.get("adjusted_risk_score", risk_score)
        final_risk_score = max(0, min(100, final_risk_score))  # Ensure 0-100
        
        # Re-determine alert level based on AI score
        if final_risk_score >= 80:
            alert_level = "CRITICAL"
        elif final_risk_score >= 60:
            alert_level = "HIGH"
        elif final_risk_score >= 40:
            alert_level = "MEDIUM"
        else:
            alert_level = "LOW"
        
        # Combine flags
        all_flags = fraud_flags + [
            {"severity": "AI_INSIGHT", "category": "ai_analysis", "message": flag}
            for flag in ai_analysis.get("additional_flags", [])
        ]
        
        # Build final result
        fraud_result = {
            "fraud_risk_score": final_risk_score,
            "initial_risk_score": risk_score,
            "alert_level": alert_level,
            "confidence_in_fraud": ai_analysis.get("confidence_in_fraud", "medium"),
            "flags": all_flags,
            "similar_records": similar_records[:10],  # Top 10
            "document_issues": flagged_documents,
            "pattern_summary": {
                "duplicate_certificates": len([f for f in fraud_flags if f.get("category") == "duplicate_certificate"]),
                "duplicate_phones": len([f for f in fraud_flags if f.get("category") == "duplicate_phone"]),
                "duplicate_emails": len([f for f in fraud_flags if f.get("category") == "duplicate_email"]),
                "similar_names": len([f for f in fraud_flags if f.get("category") == "similar_name"]),
                "document_fraud": len(flagged_documents),
                "total_flags": len(all_flags)
            },
            "ai_analysis": {
                "assessment": ai_analysis.get("ai_assessment", ""),
                "reasoning": ai_analysis.get("reasoning", ""),
                "fraud_sophistication": ai_analysis.get("fraud_sophistication", "low"),
                "legitimate_explanations": ai_analysis.get("legitimate_explanations", [])
            },
            "recommendation": {
                "should_suspend": ai_analysis.get("should_suspend", False),
                "actions": ai_analysis.get("recommended_actions", []),
                "verification_needed": ai_analysis.get("verification_needed", [])
            },
            "checked_at": datetime.now(timezone.utc).isoformat(),
            "model_used": MODEL_NAME
        }
        
        logger.info(f"Fraud detection complete. Risk Score: {final_risk_score}/100, Alert: {alert_level}")
        
        return fraud_result
        
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse AI fraud analysis: {e}")
        raise Exception(f"AI returned invalid JSON: {str(e)}")
    
    except Exception as e:
        logger.error(f"Error in fraud detection: {str(e)}")
        raise Exception(f"Fraud detection failed: {str(e)}")


# Export functions
__all__ = [
    "assess_eligibility", 
    "verify_document", 
    "calculate_age", 
    "format_beneficiary_for_ai", 
    "build_document_verification_prompt", 
    "check_data_consistency",
    "recommend_projects_for_beneficiary",
    "format_beneficiary_profile_for_recommendations",
    "format_projects_for_recommendations",
    "process_natural_language_query",
    "detect_fraud_patterns",
    "calculate_similarity_score",
    "normalize_phone"
]
