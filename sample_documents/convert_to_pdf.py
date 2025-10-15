#!/usr/bin/env python3
"""
Script to convert HTML sample documents to PDF
"""

import subprocess
import os

def html_to_pdf_wkhtmltopdf(html_file, pdf_file):
    """Convert HTML to PDF using wkhtmltopdf"""
    try:
        cmd = ['wkhtmltopdf', '--enable-local-file-access', html_file, pdf_file]
        subprocess.run(cmd, check=True, capture_output=True)
        return True
    except (subprocess.CalledProcessError, FileNotFoundError):
        return False

def html_to_pdf_weasyprint(html_file, pdf_file):
    """Convert HTML to PDF using WeasyPrint"""
    try:
        from weasyprint import HTML
        HTML(html_file).write_pdf(pdf_file)
        return True
    except ImportError:
        return False

def html_to_pdf_xhtml2pdf(html_file, pdf_file):
    """Convert HTML to PDF using xhtml2pdf"""
    try:
        from xhtml2pdf import pisa
        with open(html_file, 'r', encoding='utf-8') as html:
            html_content = html.read()
        with open(pdf_file, 'wb') as pdf:
            pisa_status = pisa.CreatePDF(html_content, dest=pdf)
        return not pisa_status.err
    except ImportError:
        return False

def main():
    # Get the directory of this script
    script_dir = os.path.dirname(os.path.abspath(__file__))
    
    # List of HTML files to convert
    html_files = [
        'sc_certificate.html',
        'income_certificate.html',
        'aadhar_card.html'
    ]
    
    print("Converting HTML documents to PDF...")
    print("-" * 50)
    
    for html_file in html_files:
        html_path = os.path.join(script_dir, html_file)
        pdf_file = html_file.replace('.html', '.pdf')
        pdf_path = os.path.join(script_dir, pdf_file)
        
        if not os.path.exists(html_path):
            print(f"❌ {html_file} not found")
            continue
        
        print(f"Converting {html_file}...")
        
        # Try different conversion methods
        success = False
        
        # Method 1: wkhtmltopdf
        if html_to_pdf_wkhtmltopdf(html_path, pdf_path):
            success = True
            print(f"✅ {pdf_file} created using wkhtmltopdf")
        
        # Method 2: WeasyPrint
        elif html_to_pdf_weasyprint(html_path, pdf_path):
            success = True
            print(f"✅ {pdf_file} created using WeasyPrint")
        
        # Method 3: xhtml2pdf
        elif html_to_pdf_xhtml2pdf(html_path, pdf_path):
            success = True
            print(f"✅ {pdf_file} created using xhtml2pdf")
        
        if not success:
            print(f"⚠️  Failed to convert {html_file}")
            print("   Please install: pip install weasyprint OR pip install xhtml2pdf")
    
    print("-" * 50)
    print("Conversion complete!")

if __name__ == '__main__':
    main()
