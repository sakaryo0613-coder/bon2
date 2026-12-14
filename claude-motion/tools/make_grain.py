#!/usr/bin/env python3
"""Static 1920x1080 dither texture (soft-light overlay) that breaks up 8-bit banding in dark gradients."""
import os
import numpy as np
from PIL import Image

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(1110)
g = np.clip(rng.normal(0.5, 0.16, (1080, 1920)), 0, 1)
Image.fromarray((g * 255).astype(np.uint8), "L").save(os.path.join(root, "public", "grain.png"), optimize=True)
print("wrote public/grain.png")
