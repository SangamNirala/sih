#!/usr/bin/env python3
"""
Create sample PDF documents for testing
"""

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_RIGHT, TA_JUSTIFY
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib import colors
import os

def create_sc_certificate():
    """Create SC Certificate PDF"""
    filename = "sc_certificate.pdf"
    doc = SimpleDocTemplate(filename, pagesize=A4, topMargin=0.5*inch, bottomMargin=0.5*inch)
    
    # Container for the 'Flowable' objects
    elements = []
    
    # Define styles
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=18,
        textColor=colors.HexColor('#000080'),
        spaceAfter=12,
        alignment=TA_CENTER,
        fontName='Helvetica-Bold'
    )
    
    header_style = ParagraphStyle(
        'CustomHeader',
        parent=styles['Heading2'],
        fontSize=14,
        textColor=colors.black,
        spaceAfter=6,
        alignment=TA_CENTER,
        fontName='Helvetica-Bold'
    )
    
    # Build document
    elements.append(Paragraph("⚖️ GOVERNMENT OF MAHARASHTRA", title_style))
    elements.append(Paragraph("OFFICE OF THE TEHSILDAR", header_style))
    elements.append(Paragraph("MUMBAI DISTRICT", header_style))
    elements.append(Spacer(1, 0.3*inch))
    
    # Certificate number
    cert_no = ParagraphStyle('CertNo', parent=styles['Normal'], fontSize=10, alignment=TA_RIGHT)
    elements.append(Paragraph("<b>Certificate No:</b> SC/MH/2024/001234<br/><b>Date of Issue:</b> 15th January 2024", cert_no))
    elements.append(Spacer(1, 0.2*inch))
    
    # Title
    cert_title = ParagraphStyle('CertTitle', parent=styles['Heading1'], fontSize=16, alignment=TA_CENTER, textColor=colors.red, fontName='Helvetica-Bold')
    elements.append(Paragraph("SCHEDULED CASTE CERTIFICATE", cert_title))
    elements.append(Spacer(1, 0.3*inch))
    
    # Content
    body_style = ParagraphStyle('Body', parent=styles['Normal'], fontSize=11, alignment=TA_JUSTIFY, spaceAfter=12)
    
    elements.append(Paragraph(
        "This is to certify that <b>Shri/Smt./Kumari RAJESH KUMAR SHARMA</b> son/daughter of "
        "<b>SHRI VIJAY SHARMA</b> of village/town <b>ANDHERI</b> in District/Division <b>MUMBAI</b> "
        "of the State/Union Territory <b>MAHARASHTRA</b> belongs to the <b>MAHAR</b> caste which is "
        "recognized as a Scheduled Caste under:",
        body_style
    ))
    
    # Details table
    data = [
        ['Full Name:', 'RAJESH KUMAR SHARMA'],
        ["Father's Name:", 'VIJAY SHARMA'],
        ['Date of Birth:', '15th March 1995'],
        ['Address:', 'Flat 203, Shanti Apartments, Andheri West, Mumbai - 400058'],
        ['Caste:', 'MAHAR (Scheduled Caste)'],
        ['District:', 'Mumbai'],
        ['State:', 'Maharashtra'],
    ]
    
    t = Table(data, colWidths=[2*inch, 4*inch])
    t.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('TEXTCOLOR', (0, 0), (0, -1), colors.black),
        ('ALIGN', (0, 0), (0, -1), 'LEFT'),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(t)
    elements.append(Spacer(1, 0.2*inch))
    
    elements.append(Paragraph(
        "The Constitution (Scheduled Castes) Order, 1950, as amended from time to time.",
        body_style
    ))
    
    elements.append(Paragraph(
        "Shri/Smt./Kumari <b>RAJESH KUMAR SHARMA</b> and/or his/her family ordinarily reside(s) in the "
        "<b>MUMBAI</b> District/Division of <b>MAHARASHTRA</b> State/Union Territory.",
        body_style
    ))
    
    elements.append(Paragraph("<b>This certificate is valid until: 31st December 2027</b>", body_style))
    elements.append(Spacer(1, 0.4*inch))
    
    # Signature
    sig_style = ParagraphStyle('Signature', parent=styles['Normal'], fontSize=10, alignment=TA_RIGHT)
    elements.append(Paragraph("<b>Signature of the Issuing Authority</b>", sig_style))
    elements.append(Spacer(1, 0.5*inch))
    elements.append(Paragraph("_____________________________", sig_style))
    elements.append(Paragraph("<b>SHRI ANIL DESHMUKH</b><br/>Tehsildar, Mumbai District<br/>Office Seal: [OFFICIAL SEAL]", sig_style))
    
    # Footer
    elements.append(Spacer(1, 0.3*inch))
    footer_style = ParagraphStyle('Footer', parent=styles['Normal'], fontSize=8, alignment=TA_CENTER, textColor=colors.grey)
    elements.append(Paragraph("*** This is a computer-generated certificate ***<br/>Issued under the provisions of SC/ST Act", footer_style))
    
    # Build PDF
    doc.build(elements)
    print(f"✅ Created {filename}")

def create_income_certificate():
    """Create Income Certificate PDF"""
    filename = "income_certificate.pdf"
    doc = SimpleDocTemplate(filename, pagesize=A4, topMargin=0.5*inch, bottomMargin=0.5*inch)
    
    elements = []
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle('CustomTitle', parent=styles['Heading1'], fontSize=18, textColor=colors.HexColor('#000080'), spaceAfter=12, alignment=TA_CENTER, fontName='Helvetica-Bold')
    header_style = ParagraphStyle('CustomHeader', parent=styles['Heading2'], fontSize=14, textColor=colors.black, spaceAfter=6, alignment=TA_CENTER, fontName='Helvetica-Bold')
    
    elements.append(Paragraph("🏛️ GOVERNMENT OF MAHARASHTRA", title_style))
    elements.append(Paragraph("OFFICE OF THE REVENUE INSPECTOR", header_style))
    elements.append(Paragraph("MUMBAI DISTRICT", header_style))
    elements.append(Spacer(1, 0.3*inch))
    
    cert_no = ParagraphStyle('CertNo', parent=styles['Normal'], fontSize=10, alignment=TA_RIGHT)
    elements.append(Paragraph("<b>Certificate No:</b> INC/MH/2024/005678<br/><b>Date of Issue:</b> 20th January 2024", cert_no))
    elements.append(Spacer(1, 0.2*inch))
    
    cert_title = ParagraphStyle('CertTitle', parent=styles['Heading1'], fontSize=16, alignment=TA_CENTER, textColor=colors.red, fontName='Helvetica-Bold')
    elements.append(Paragraph("INCOME CERTIFICATE", cert_title))
    elements.append(Spacer(1, 0.3*inch))
    
    body_style = ParagraphStyle('Body', parent=styles['Normal'], fontSize=11, alignment=TA_JUSTIFY, spaceAfter=12)
    
    elements.append(Paragraph(
        "This is to certify that <b>Shri/Smt. RAJESH KUMAR SHARMA</b> son/daughter of "
        "<b>SHRI VIJAY SHARMA</b> is a permanent resident of:",
        body_style
    ))
    
    # Personal details
    data = [
        ['Full Name:', 'RAJESH KUMAR SHARMA'],
        ["Father's/Husband's Name:", 'VIJAY SHARMA'],
        ['Address:', 'Flat 203, Shanti Apartments, Andheri West, Mumbai - 400058'],
        ['Occupation:', 'Daily Wage Worker'],
    ]
    
    t = Table(data, colWidths=[2.5*inch, 3.5*inch])
    t.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(t)
    elements.append(Spacer(1, 0.2*inch))
    
    elements.append(Paragraph("The total annual income from all sources of the family is as follows:", body_style))
    
    # Income table
    income_data = [
        ['S.No.', 'Source of Income', 'Annual Income (₹)'],
        ['1', 'Agriculture', '0.00'],
        ['2', 'Business/Trade', '0.00'],
        ['3', 'Salary/Wages', '1,80,000.00'],
        ['4', 'Other Sources', '0.00'],
        ['', 'TOTAL ANNUAL INCOME:', '₹ 1,80,000.00'],
    ]
    
    t2 = Table(income_data, colWidths=[0.8*inch, 3*inch, 2*inch])
    t2.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('GRID', (0, 0), (-1, -2), 1, colors.black),
        ('ALIGN', (0, 0), (0, -1), 'CENTER'),
        ('ALIGN', (1, -1), (1, -1), 'RIGHT'),
        ('ALIGN', (2, 0), (2, -1), 'RIGHT'),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(t2)
    elements.append(Spacer(1, 0.2*inch))
    
    elements.append(Paragraph("<b>In Words:</b> One Lakh Eighty Thousand Rupees Only", body_style))
    elements.append(Paragraph(
        "This certificate is issued for the purpose of <b>applying for Government Welfare Schemes</b> "
        "and is valid for the financial year <b>2024-2025</b>.",
        body_style
    ))
    elements.append(Paragraph("<b>This certificate is valid until: 31st March 2025</b>", body_style))
    elements.append(Spacer(1, 0.4*inch))
    
    # Signature
    sig_style = ParagraphStyle('Signature', parent=styles['Normal'], fontSize=10, alignment=TA_RIGHT)
    elements.append(Paragraph("<b>Signature of the Issuing Authority</b>", sig_style))
    elements.append(Spacer(1, 0.5*inch))
    elements.append(Paragraph("_____________________________", sig_style))
    elements.append(Paragraph("<b>SHRI RAMESH PATIL</b><br/>Revenue Inspector, Mumbai District<br/>Office Seal: [OFFICIAL SEAL]", sig_style))
    
    elements.append(Spacer(1, 0.3*inch))
    footer_style = ParagraphStyle('Footer', parent=styles['Normal'], fontSize=8, alignment=TA_CENTER, textColor=colors.grey)
    elements.append(Paragraph("*** This is a computer-generated certificate ***<br/>Issued for official purposes only", footer_style))
    
    doc.build(elements)
    print(f"✅ Created {filename}")

def create_aadhar_card():
    """Create Aadhar Card PDF"""
    filename = "aadhar_card.pdf"
    doc = SimpleDocTemplate(filename, pagesize=A4, topMargin=0.5*inch, bottomMargin=0.5*inch)
    
    elements = []
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], fontSize=24, textColor=colors.HexColor('#1976D2'), spaceAfter=6, alignment=TA_CENTER, fontName='Helvetica-Bold')
    
    elements.append(Spacer(1, 0.5*inch))
    elements.append(Paragraph("🏛️", ParagraphStyle('Emblem', parent=styles['Normal'], fontSize=48, alignment=TA_CENTER)))
    elements.append(Paragraph("आधार", title_style))
    elements.append(Paragraph("AADHAAR", title_style))
    elements.append(Paragraph("Government of India", ParagraphStyle('Subtitle', parent=styles['Normal'], fontSize=12, alignment=TA_CENTER)))
    elements.append(Spacer(1, 0.3*inch))
    
    # Details
    body_style = ParagraphStyle('Body', parent=styles['Normal'], fontSize=12, spaceAfter=8)
    
    data = [
        ['📷 PHOTO', ''],
        ['', '<b>Name:</b> RAJESH KUMAR SHARMA'],
        ['', '<b>Date of Birth:</b> 15/03/1995'],
        ['', '<b>Gender:</b> MALE'],
        ['', ''],
        ['', '<b>Address:</b>'],
        ['', 'Flat 203, Shanti Apartments,'],
        ['', 'Andheri West,'],
        ['', 'Mumbai - 400058,'],
        ['', 'Maharashtra'],
    ]
    
    t = Table(data, colWidths=[1.5*inch, 4*inch])
    t.setStyle(TableStyle([
        ('FONTSIZE', (0, 0), (-1, -1), 11),
        ('SPAN', (0, 0), (0, 4)),
        ('BOX', (0, 0), (0, 4), 2, colors.blue),
        ('ALIGN', (0, 0), (0, 4), 'CENTER'),
        ('VALIGN', (0, 0), (0, 4), 'MIDDLE'),
        ('BACKGROUND', (0, 0), (0, 4), colors.lightgrey),
        ('LEFTPADDING', (0, 0), (-1, -1), 10),
        ('RIGHTPADDING', (0, 0), (-1, -1), 10),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    elements.append(t)
    elements.append(Spacer(1, 0.4*inch))
    
    # Aadhar number
    aadhar_style = ParagraphStyle('Aadhar', parent=styles['Normal'], fontSize=20, alignment=TA_CENTER, textColor=colors.red, fontName='Helvetica-Bold', spaceAfter=12, spaceBefore=12)
    elements.append(Paragraph("1234 5678 9012", aadhar_style))
    
    elements.append(Spacer(1, 0.3*inch))
    footer_style = ParagraphStyle('Footer', parent=styles['Normal'], fontSize=9, alignment=TA_CENTER, textColor=colors.grey)
    elements.append(Paragraph("QR Code: ████ ████ ████", footer_style))
    elements.append(Paragraph("This is a sample Aadhaar card for testing purposes only", footer_style))
    
    doc.build(elements)
    print(f"✅ Created {filename}")

def main():
    print("Creating sample PDF documents...")
    print("-" * 50)
    
    os.chdir('/app/sample_documents')
    
    create_sc_certificate()
    create_income_certificate()
    create_aadhar_card()
    
    print("-" * 50)
    print("✅ All PDF documents created successfully!")
    print("\nGenerated files:")
    print("  1. sc_certificate.pdf")
    print("  2. income_certificate.pdf")
    print("  3. aadhar_card.pdf")

if __name__ == '__main__':
    main()
