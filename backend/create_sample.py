from PIL import Image, ImageDraw, ImageFont
import os

img = Image.new('RGB', (800, 1000), color='white')
d = ImageDraw.Draw(img)

# Simple Invoice
d.text((50, 50), 'INVOICE', fill='black')
d.text((50, 100), 'Vendor: Acme Corp', fill='black')
d.text((50, 150), 'Date: 2025-01-15', fill='black')
d.text((50, 200), 'Bill To: John Doe', fill='black')

d.text((50, 300), 'Description          Qty    Price    Amount', fill='black')
d.text((50, 330), 'Widget A             2      10.00    20.00', fill='black')
d.text((50, 360), 'Service B            1      50.00    50.00', fill='black')

d.text((50, 450), 'Subtotal: .00', fill='black')
d.text((50, 480), 'Tax: .00', fill='black')
d.text((50, 510), 'Total: .00', fill='black')

img.save('sample_invoice.png')
print('Created sample_invoice.png')

