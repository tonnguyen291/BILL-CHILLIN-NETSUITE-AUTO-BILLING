
import os
import glob
from extractor import Extractor
import json

# Setup
import google.generativeai as genai
api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    genai.configure(api_key=api_key)

target_file = os.path.join("uploads", "IMG_0960.pdf")
print(f"Target file: {target_file}")

# Run Extraction
print("\n--- Running Extractor ---")
extractor = Extractor()
# Ensure AI is ON (it should be via env var)
print(f"AI Enabled: {extractor.use_ai}")
print(f"Provider: {getattr(extractor, 'ai_provider', 'None')}")

try:
    result = extractor.extract(target_file)
    print("\n--- Extraction Result ---")
    print(json.dumps(result, indent=2))
except Exception as e:
    print(f"Error: {e}")
