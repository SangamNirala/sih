# Sample Documents for PM-AJAY GIA System Testing

This directory contains sample documents for testing the document upload and AI verification features of the PM-AJAY GIA (Pradhan Mantri AJAY Guaranteed Income Assistance) Management System.

## 📋 Available Documents

### 1. SC Certificate (Scheduled Caste Certificate)
**File:** `sc_certificate.pdf` (3.2 KB)

A sample Scheduled Caste certificate issued by the Government of Maharashtra, Tehsildar Office, Mumbai District.

**Document Details:**
- **Certificate No:** SC/MH/2024/001234
- **Issue Date:** 15th January 2024
- **Beneficiary Name:** RAJESH KUMAR SHARMA
- **Father's Name:** VIJAY SHARMA
- **Date of Birth:** 15th March 1995
- **Caste:** MAHAR (Scheduled Caste)
- **Address:** Flat 203, Shanti Apartments, Andheri West, Mumbai - 400058
- **District:** Mumbai
- **State:** Maharashtra
- **Valid Until:** 31st December 2027
- **Issuing Authority:** SHRI ANIL DESHMUKH, Tehsildar

### 2. Income Certificate
**File:** `income_certificate.pdf` (4.0 KB)

A sample income certificate issued by the Revenue Inspector's Office, Mumbai District.

**Document Details:**
- **Certificate No:** INC/MH/2024/005678
- **Issue Date:** 20th January 2024
- **Beneficiary Name:** RAJESH KUMAR SHARMA
- **Father's Name:** VIJAY SHARMA
- **Address:** Flat 203, Shanti Apartments, Andheri West, Mumbai - 400058
- **Occupation:** Daily Wage Worker
- **Total Annual Income:** ₹ 1,80,000 (One Lakh Eighty Thousand Rupees Only)
  - Salary/Wages: ₹ 1,80,000
  - Agriculture: ₹ 0
  - Business/Trade: ₹ 0
  - Other Sources: ₹ 0
- **Valid Until:** 31st March 2025
- **Issuing Authority:** SHRI RAMESH PATIL, Revenue Inspector

### 3. Aadhaar Card (Identity Proof)
**File:** `aadhar_card.pdf` (2.4 KB)

A sample Aadhaar card issued by the Government of India.

**Document Details:**
- **Aadhaar Number:** 1234 5678 9012
- **Name:** RAJESH KUMAR SHARMA
- **Date of Birth:** 15/03/1995
- **Gender:** MALE
- **Address:** 
  - Flat 203, Shanti Apartments
  - Andheri West
  - Mumbai - 400058
  - Maharashtra

### 4. Beneficiary Photo
**File:** `beneficiary_photo.jpg` (25 KB)

A sample passport-style photograph for the beneficiary.

**Details:**
- **Format:** JPEG
- **Dimensions:** 400 x 500 pixels
- **Background:** Light blue
- **Name on Photo:** RAJESH KUMAR SHARMA
- **Style:** Passport/ID card style photo

## 🎯 Purpose

These sample documents are designed for:

1. **Testing Document Upload Functionality**
   - Upload different document types
   - Test file validation (PDF format, size limits)
   - Verify document storage and retrieval

2. **Testing AI Document Verification**
   - Test Gemini Vision AI OCR capabilities
   - Verify data extraction accuracy
   - Test authenticity indicators detection
   - Cross-validation with beneficiary data

3. **Testing User Workflows**
   - Beneficiary registration with document upload
   - Document verification by officers
   - Batch document verification

## 📝 Document Consistency

All three documents are for the **same beneficiary** (RAJESH KUMAR SHARMA) with **consistent information** across documents:

| Field | Value |
|-------|-------|
| Full Name | RAJESH KUMAR SHARMA |
| Father's Name | VIJAY SHARMA |
| Date of Birth | 15/03/1995 (15th March 1995) |
| Address | Flat 203, Shanti Apartments, Andheri West, Mumbai - 400058 |
| District | Mumbai |
| State | Maharashtra |

This consistency allows testing of the AI system's **cross-validation** features.

## 🧪 How to Use

### For Manual Testing:

1. **Register a Test Beneficiary:**
   - Go to Beneficiaries → Register New Beneficiary
   - Use the details from the sample documents
   - Complete all 5 steps of registration

2. **Upload Documents:**
   - Navigate to the beneficiary's details page
   - Go to Documents tab
   - Upload each file:
     - `sc_certificate.pdf` as "SC Certificate"
     - `income_certificate.pdf` as "Income Proof"
     - `aadhar_card.pdf` as "Identity Proof"
     - `beneficiary_photo.jpg` as "Photo"

3. **Test AI Verification:**
   - Click "Verify with AI" button on each document
   - Review the AI verification results
   - Check extracted data accuracy
   - Verify authenticity indicators
   - Review consistency checks

4. **Test Batch Verification:**
   - Use "Verify All Documents with AI" button
   - Review the batch verification summary

### For Automated Testing:

These documents can be used in automated test scripts:

```javascript
// Example test case
const testBeneficiary = {
  name: "RAJESH KUMAR SHARMA",
  father_name: "VIJAY SHARMA",
  dob: "1995-03-15",
  // ... other fields
};

// Upload documents
await uploadDocument(testBeneficiary.id, 'sc_certificate.pdf', 'sc_certificate');
await uploadDocument(testBeneficiary.id, 'income_certificate.pdf', 'income_proof');
await uploadDocument(testBeneficiary.id, 'aadhar_card.pdf', 'identity_proof');

// Verify documents
const verification = await verifyDocuments(testBeneficiary.id);
expect(verification.verified_count).toBe(3);
```

## 🔧 Regenerating Documents

If you need to regenerate the PDF files or create custom versions:

### Method 1: Using Python Script

```bash
cd /app/sample_documents
python3 create_pdfs.py
```

This will regenerate all three PDF files using ReportLab.

### Method 2: Using HTML Files

The HTML versions of the documents are also available:
- `sc_certificate.html`
- `income_certificate.html`
- `aadhar_card.html`

You can:
1. Edit these HTML files to customize content
2. Open them in a browser
3. Print/Save as PDF

## ⚠️ Important Notes

1. **These are sample documents for testing only**
   - Not valid government documents
   - Should not be used for real applications
   - For development and testing purposes only

2. **Data Consistency**
   - All documents use the same beneficiary details
   - This is intentional for testing cross-validation
   - Dates and numbers are fictitious

3. **Document Format**
   - All files are in PDF format
   - Size: < 500KB each
   - Compatible with system upload limits (5MB)

4. **AI Verification Expected Results**
   - **Confidence Score:** Should be moderate (60-80%) as these are simplified samples
   - **Authenticity Indicators:** May show mixed results (not all indicators present)
   - **Data Extraction:** Should successfully extract key fields
   - **Consistency Check:** Should pass (all documents have matching data)
   - **Issues:** May flag "Sample document" or "Simplified format"

## 📊 Expected AI Verification Results

### SC Certificate:
```json
{
  "verification_status": "flagged",
  "confidence_score": 65,
  "extracted_data": {
    "certificate_number": "SC/MH/2024/001234",
    "name": "RAJESH KUMAR SHARMA",
    "father_name": "VIJAY SHARMA",
    "caste": "MAHAR",
    "date_of_birth": "15/03/1995",
    "issuing_authority": "Tehsildar, Mumbai"
  },
  "authenticity_indicators": {
    "has_official_seal": false,
    "has_signature": true,
    "has_letterhead": true
  },
  "issues": ["Sample document", "Digital signature not detected"]
}
```

### Income Certificate:
```json
{
  "verification_status": "flagged",
  "confidence_score": 70,
  "extracted_data": {
    "certificate_number": "INC/MH/2024/005678",
    "name": "RAJESH KUMAR SHARMA",
    "annual_income": "180000",
    "occupation": "Daily Wage Worker"
  },
  "consistency_check": {
    "name_match": true,
    "income_within_limit": true
  }
}
```

### Aadhaar Card:
```json
{
  "verification_status": "verified",
  "confidence_score": 75,
  "extracted_data": {
    "aadhar_number": "1234 5678 9012",
    "name": "RAJESH KUMAR SHARMA",
    "dob": "15/03/1995",
    "gender": "MALE",
    "address": "Mumbai - 400058"
  },
  "authenticity_indicators": {
    "has_qr_code": true,
    "has_photo_placeholder": true
  }
}
```

## 🤝 Contributing

To add more sample documents:

1. Create a new HTML file with document content
2. Update `create_pdfs.py` to generate the PDF
3. Add document details to this README
4. Ensure data consistency with existing beneficiary

## 📞 Support

For issues or questions about sample documents:
- Check the main project README at `/app/README.md`
- Review testing documentation in `/app/test_result.md`
- Contact the development team

---

**Last Updated:** January 2025  
**Version:** 1.0  
**Status:** Ready for Testing
