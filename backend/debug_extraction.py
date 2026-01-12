from extractor import Extractor
import json
import re

def test():
    e = Extractor()
    # Read the file and print raw text first
    from PIL import Image
    import pytesseract
    
    file_path = "uploads/user_invoice.jpg"
    img = Image.open(file_path)
    text = pytesseract.image_to_string(img)
    print("----- RAW TEXT -----")
    print(text)
    print("--------------------")

    data = e.extract(file_path)
    print("----- EXTRACTED -----")
    print(json.dumps(data, indent=2))

if __name__ == "__main__":
    test()
