"""Tile still frames into one labelled contact sheet: python3 tools/contact.py out.png cols f1.png f2.png ..."""
import sys
from PIL import Image, ImageDraw, ImageFont
out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
w, h = 960, 540
rows = (len(files) + cols - 1) // cols
sheet = Image.new("RGB", (cols * w + (cols - 1) * 8, rows * h + (rows - 1) * 8), (40, 40, 40))
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 22)
for i, f in enumerate(files):
    im = Image.open(f).convert("RGB").resize((w, h), Image.LANCZOS)
    d = ImageDraw.Draw(im)
    label = f.split("/")[-1].replace(".png", "")
    frame = int(label[1:])
    d.rectangle([0, 0, 190, 30], fill=(0, 0, 0))
    d.text((6, 3), f"{label} {frame/60:.2f}s", fill=(255, 255, 0), font=font)
    sheet.paste(im, ((i % cols) * (w + 8), (i // cols) * (h + 8)))
sheet.save(out)
