"""
Generate a synthetic brain MRI-like test image.
Run: python generate_sample.py
Output: ../frontend/public/sample-mri.jpg
"""

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import os

def generate_synthetic_mri(size=256):
    """Create a realistic-looking synthetic brain MRI slice."""
    img = np.zeros((size, size), dtype=np.float64)
    center = size // 2

    # Create skull outline (bright ellipse ring)
    y, x = np.ogrid[:size, :size]
    
    # Outer skull boundary
    skull_outer = ((x - center)**2 / (105**2) + (y - center)**2 / (120**2)) <= 1
    skull_inner = ((x - center)**2 / (95**2) + (y - center)**2 / (110**2)) <= 1
    skull_ring = skull_outer & ~skull_inner
    img[skull_ring] = 0.85 + np.random.random(np.sum(skull_ring)) * 0.1

    # Brain tissue (gray matter — medium intensity)
    brain_mask = ((x - center)**2 / (90**2) + (y - center)**2 / (105**2)) <= 1
    img[brain_mask] = 0.45 + np.random.random(np.sum(brain_mask)) * 0.15

    # White matter (brighter inner region)
    wm_mask = ((x - center)**2 / (60**2) + (y - center)**2 / (70**2)) <= 1
    img[wm_mask] = 0.6 + np.random.random(np.sum(wm_mask)) * 0.12

    # Ventricles (dark CSF-filled cavities)
    # Left ventricle
    lv = ((x - (center - 15))**2 / (12**2) + (y - (center + 5))**2 / (25**2)) <= 1
    img[lv] = 0.1 + np.random.random(np.sum(lv)) * 0.05
    # Right ventricle
    rv = ((x - (center + 15))**2 / (12**2) + (y - (center + 5))**2 / (25**2)) <= 1
    img[rv] = 0.1 + np.random.random(np.sum(rv)) * 0.05

    # Simulate a bright lesion / tumor region (for segmentation to find)
    tumor_cx, tumor_cy = center + 30, center - 20
    tumor_mask = ((x - tumor_cx)**2 / (18**2) + (y - tumor_cy)**2 / (15**2)) <= 1
    img[tumor_mask] = 0.82 + np.random.random(np.sum(tumor_mask)) * 0.1

    # Tumor core (brighter center)
    core_mask = ((x - tumor_cx)**2 / (10**2) + (y - tumor_cy)**2 / (8**2)) <= 1
    img[core_mask] = 0.9 + np.random.random(np.sum(core_mask)) * 0.08

    # Add some sulci/gyri texture
    for _ in range(8):
        angle = np.random.random() * 2 * np.pi
        length = 30 + np.random.random() * 40
        sx = int(center + np.cos(angle) * 40)
        sy = int(center + np.sin(angle) * 40)
        ex = int(sx + np.cos(angle) * length)
        ey = int(sy + np.sin(angle) * length)
        rr = np.linspace(sy, ey, 50).astype(int)
        cc = np.linspace(sx, ex, 50).astype(int)
        valid = (rr >= 0) & (rr < size) & (cc >= 0) & (cc < size)
        rr, cc = rr[valid], cc[valid]
        if len(rr) > 0 and np.all(brain_mask[rr, cc]):
            img[rr, cc] *= 0.7

    # Add realistic noise
    noise = np.random.normal(0, 0.03, (size, size))
    img = np.clip(img + noise, 0, 1)

    # Convert to uint8
    img_uint8 = (img * 255).astype(np.uint8)
    
    # Apply slight blur for realism
    pil_img = Image.fromarray(img_uint8, mode='L')
    pil_img = pil_img.filter(ImageFilter.GaussianBlur(radius=1.2))
    
    return pil_img


if __name__ == "__main__":
    img = generate_synthetic_mri(256)
    
    # Save to frontend public dir
    out_dir = os.path.join(os.path.dirname(__file__), "..", "frontend", "public")
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, "sample-mri.jpg")
    img.save(out_path, "JPEG", quality=95)
    print(f"Sample MRI saved to {out_path}")
