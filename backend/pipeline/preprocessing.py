"""
Stage 1 — Preprocessing
Convert to grayscale, Gaussian blur, normalize, histogram equalization.
Complexity: O(n·k²) → O(n) with fixed kernel
"""

import cv2
import numpy as np
import time
import base64
from io import BytesIO
from PIL import Image


def preprocess(image_bytes: bytes) -> dict:
    """
    Full preprocessing pipeline for MRI image.
    
    Steps:
        1. Decode image from bytes
        2. Convert to grayscale
        3. Apply Gaussian blur (5x5 fixed kernel)
        4. Normalize pixel values to [0, 1]
        5. Apply histogram equalization
    
    Returns:
        dict with preprocessed image (base64), timing, and metadata
    """
    start = time.perf_counter()

    # Decode image bytes to numpy array
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img is None:
        raise ValueError("Could not decode the uploaded image.")

    original_shape = img.shape[:2]

    # Step 1: Convert to grayscale
    if len(img.shape) == 3:
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    else:
        gray = img.copy()

    # Step 2: Gaussian blur with fixed 5x5 kernel
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)

    # Step 3: Histogram equalization (on uint8)
    equalized = cv2.equalizeHist(blurred)

    # Step 4: Normalize to [0, 1] float
    normalized = equalized.astype(np.float64) / 255.0

    elapsed_ms = (time.perf_counter() - start) * 1000

    # Encode result image as base64
    result_uint8 = (normalized * 255).astype(np.uint8)
    result_b64 = encode_image_to_base64(result_uint8)

    return {
        "name": "Preprocessing",
        "image": result_b64,
        "time_ms": round(elapsed_ms, 2),
        "complexity": "O(n·k²) → O(n) with fixed kernel",
        "description": "Grayscale conversion, Gaussian blur, histogram equalization, and normalization to prepare the MRI scan for segmentation.",
        "_data": {
            "normalized": normalized,
            "gray_original": gray,
            "original_color": img,
            "shape": original_shape
        }
    }


def encode_image_to_base64(img_array: np.ndarray) -> str:
    """Encode a numpy image array to a base64 PNG string."""
    if len(img_array.shape) == 2:
        pil_img = Image.fromarray(img_array, mode='L')
    else:
        # Convert BGR to RGB for PIL
        rgb = cv2.cvtColor(img_array, cv2.COLOR_BGR2RGB)
        pil_img = Image.fromarray(rgb, mode='RGB')

    buffer = BytesIO()
    pil_img.save(buffer, format="PNG")
    return base64.b64encode(buffer.getvalue()).decode("utf-8")
