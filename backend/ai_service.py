"""
AI Service Module
Gemini AI Integration for Eligibility Assessment
"""

import os
import json
import logging
from typing import Dict, Any, Optional
from datetime import datetime, timezone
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

# Use Gemini 1.5 Pro model for best results
MODEL_NAME = "gemini-1.5-pro-latest"
model = genai.GenerativeModel(MODEL_NAME)

logger.info(f"Gemini AI initialized with model: {MODEL_NAME}")


def calculate_age(date_of_birth: str) -> int:
    """
    Calculate age from date of birth string
    
    Args:
        date_of_birth: Date string in ISO format (YYYY-MM-DD)
    
    Returns:
        Age in years
    """
    try:
        dob = parser.parse(date_of_birth)
        today = datetime.now(timezone.utc)
        age = relativedelta(today, dob).years
        return age
    except Exception as e:
        logger.error(f"Error calculating age: {e}")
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
        ai_result["api_version"] = "gemini-1.5"
        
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


# Export functions
__all__ = ["assess_eligibility", "calculate_age", "format_beneficiary_for_ai"]
