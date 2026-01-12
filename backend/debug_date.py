from extractor import Extractor
import json
import re
from pdf2image import convert_from_path
import pytesseract
import os

def test():
    file_path = "uploads/IMG_0961.pdf"
    if not os.path.exists(file_path):
        # Fallback to jpg if pdf not found (e.g. cleaned up)
        file_path = "uploads/user_invoice.jpg"
        if not os.path.exists(file_path):
            print("No file found to test.")
            return

    print(f"Testing Date Extraction on {file_path}")
    
    # helper to get text
    text = ""
    if file_path.endswith('.pdf'):
        images = convert_from_path(file_path, dpi=300)
        for img in images:
            text += pytesseract.image_to_string(img, config='--psm 6') + "\n"
    else:
        import PIL.Image
        img = PIL.Image.open(file_path)
        text = pytesseract.image_to_string(img, config='--psm 6')

    print("--- RAW TEXT CONTAINING NUMBERS ---")
    lines = text.split('\n')
    for line in lines:
        if re.search(r'\d', line):
            print(f"Line: {line.strip()}")

    print("\n--- DATE CANDIDATES ---")
    # Strict
    strict = re.findall(r'\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b', text)
    print(f"Strict: {strict}")
    
    # Loose (allow spaces, or l/1, S/5 mismatches?)
    # Look for anything like X/X/XX
    loose = re.findall(r'\b[\w]{1,2}\s*[/-]\s*[\w]{1,2}\s*[/-]\s*[\w]{2,4}\b', text)
    print(f"Loose (alpha-numeric): {loose}")

    # Specific check for 1/5/26 variations
    # 1 -> l, i, I, |
    # 5 -> S, s, 5
    # / -> / 
    # 26 -> 26, Z6
    fuzzy = re.findall(r'[1liI|]\s*/\s*[5Ss]\s*/\s*[2Z]6', text)
    print(f"Fuzzy 1/5/26: {fuzzy}")
    
    fuzzy_full = re.findall(r'[1liI|]\s*/\s*[5Ss]\s*/\s*2026', text)
    print(f"Fuzzy 1/5/2026: {fuzzy_full}")

if __name__ == "__main__":
    test()
