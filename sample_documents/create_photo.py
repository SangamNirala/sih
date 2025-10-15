#!/usr/bin/env python3
"""
Create a sample photo for testing
"""

from PIL import Image, ImageDraw, ImageFont
import os

def create_sample_photo():
    """Create a sample passport-style photo"""
    # Create image with light blue background
    width, height = 400, 500
    img = Image.new('RGB', (width, height), color='#E3F2FD')
    draw = ImageDraw.Draw(img)
    
    # Draw a simple face representation
    # Head (circle)
    head_center = (200, 180)
    head_radius = 80
    draw.ellipse([
        head_center[0] - head_radius,
        head_center[1] - head_radius,
        head_center[0] + head_radius,
        head_center[1] + head_radius
    ], fill='#FFDBAC', outline='#8D5524', width=3)
    
    # Eyes
    eye_y = 160
    draw.ellipse([150, eye_y, 170, eye_y + 20], fill='#2C2416', outline='#000000', width=2)
    draw.ellipse([230, eye_y, 250, eye_y + 20], fill='#2C2416', outline='#000000', width=2)
    
    # Eye pupils
    draw.ellipse([157, eye_y + 5, 163, eye_y + 15], fill='#FFFFFF')
    draw.ellipse([237, eye_y + 5, 243, eye_y + 15], fill='#FFFFFF')
    
    # Nose
    nose_points = [(200, 190), (195, 210), (205, 210)]
    draw.polygon(nose_points, fill='#FFDBAC', outline='#8D5524', width=2)
    
    # Mouth
    draw.arc([170, 210, 230, 240], start=0, end=180, fill='#8D5524', width=3)
    
    # Hair
    draw.ellipse([
        head_center[0] - head_radius,
        head_center[1] - head_radius - 30,
        head_center[0] + head_radius,
        head_center[1] - head_radius + 60
    ], fill='#2C2416')
    
    # Body (rectangle for shirt)
    body_top = head_center[1] + head_radius
    draw.rectangle([
        head_center[0] - 100,
        body_top,
        head_center[0] + 100,
        height
    ], fill='#1976D2', outline='#0D47A1', width=2)
    
    # Collar
    collar_points = [
        (head_center[0] - 30, body_top),
        (head_center[0] - 60, body_top + 40),
        (head_center[0] - 30, body_top + 40)
    ]
    draw.polygon(collar_points, fill='#FFFFFF', outline='#0D47A1', width=2)
    
    collar_points_r = [
        (head_center[0] + 30, body_top),
        (head_center[0] + 60, body_top + 40),
        (head_center[0] + 30, body_top + 40)
    ]
    draw.polygon(collar_points_r, fill='#FFFFFF', outline='#0D47A1', width=2)
    
    # Add text at bottom
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 20)
        text_font = font
    except:
        text_font = ImageFont.load_default()
    
    text = "RAJESH KUMAR SHARMA"
    # Get text bounding box for centering
    bbox = draw.textbbox((0, 0), text, font=text_font)
    text_width = bbox[2] - bbox[0]
    text_x = (width - text_width) // 2
    
    # White background for text
    draw.rectangle([10, height - 60, width - 10, height - 10], fill='#FFFFFF', outline='#1976D2', width=2)
    draw.text((text_x, height - 45), text, fill='#1976D2', font=text_font)
    
    # Border
    draw.rectangle([0, 0, width - 1, height - 1], outline='#1976D2', width=5)
    
    # Save image
    filename = 'beneficiary_photo.jpg'
    img.save(filename, 'JPEG', quality=85)
    print(f"✅ Created {filename}")

def main():
    print("Creating sample photo...")
    print("-" * 50)
    os.chdir('/app/sample_documents')
    create_sample_photo()
    print("-" * 50)
    print("✅ Sample photo created successfully!")

if __name__ == '__main__':
    main()
