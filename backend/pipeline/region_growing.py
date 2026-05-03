"""
Stage 2 — Region Growing (BFS)
BFS-based region growing with adaptive mean (Welford's online algorithm).
Complexity: O(V + E) where V = pixels in region, E = neighbor edges
"""

import numpy as np
import time
from collections import deque
from .preprocessing import encode_image_to_base64


def region_growing_bfs(
    normalized: np.ndarray,
    seed_x: int = None,
    seed_y: int = None,
    threshold: float = 0.15
) -> dict:
    """
    BFS region growing with adaptive region mean using Welford's method.
    
    Args:
        normalized: Preprocessed image normalized to [0, 1]
        seed_x: X coordinate of seed (column). Auto-detected if None.
        seed_y: Y coordinate of seed (row). Auto-detected if None.
        threshold: Intensity difference threshold for region membership.
    
    Returns:
        dict with mask image, timing, region mean trace, and metadata
    """
    start = time.perf_counter()

    h, w = normalized.shape

    # Auto-detect seed point if not provided:
    # Find the brightest region (top 0.5% pixels), then pick centroid
    if seed_x is None or seed_y is None:
        seed_y, seed_x = auto_detect_seed(normalized)

    # Clamp seed to image bounds
    seed_x = max(0, min(seed_x, w - 1))
    seed_y = max(0, min(seed_y, h - 1))

    # Initialize BFS
    visited = np.zeros((h, w), dtype=bool)
    mask = np.zeros((h, w), dtype=np.uint8)

    # Welford's online mean tracking
    region_count = 0
    region_mean = 0.0
    region_m2 = 0.0  # for variance tracking
    mean_trace = []  # track how mean evolves

    queue = deque()
    queue.append((seed_y, seed_x))
    visited[seed_y, seed_x] = True

    # 4-connectivity neighbors
    neighbors = [(-1, 0), (1, 0), (0, -1), (0, 1)]

    # Add seed to region
    seed_val = normalized[seed_y, seed_x]
    region_count = 1
    region_mean = seed_val
    region_m2 = 0.0
    mask[seed_y, seed_x] = 255
    mean_trace.append(float(region_mean))

    while queue:
        cy, cx = queue.popleft()

        for dy, dx in neighbors:
            ny, nx = cy + dy, cx + dx

            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
                visited[ny, nx] = True
                pixel_val = normalized[ny, nx]

                # Compare against adaptive region mean (Welford's)
                if abs(pixel_val - region_mean) <= threshold:
                    # Add pixel to region — update mean using Welford's
                    region_count += 1
                    delta = pixel_val - region_mean
                    region_mean += delta / region_count
                    delta2 = pixel_val - region_mean
                    region_m2 += delta * delta2

                    mask[ny, nx] = 255
                    queue.append((ny, nx))

                    # Sample mean trace every 500 pixels
                    if region_count % 500 == 0:
                        mean_trace.append(float(region_mean))

    # Final mean trace entry
    mean_trace.append(float(region_mean))

    elapsed_ms = (time.perf_counter() - start) * 1000

    # Create visualization: overlay mask on a dark background
    vis = np.zeros((h, w, 3), dtype=np.uint8)
    vis[mask > 0] = [255, 255, 255]

    result_b64 = encode_image_to_base64(vis)

    return {
        "name": "Region Growing (BFS)",
        "image": result_b64,
        "time_ms": round(elapsed_ms, 2),
        "complexity": "O(V + E)",
        "description": "BFS flood-fill from seed point using Welford's adaptive mean — grows region by comparing each neighbor to the running average intensity.",
        "_data": {
            "mask": mask,
            "region_mean": float(region_mean),
            "region_variance": float(region_m2 / region_count) if region_count > 1 else 0.0,
            "region_count": region_count,
            "mean_trace": mean_trace,
            "seed": (seed_x, seed_y)
        }
    }


def auto_detect_seed(normalized: np.ndarray) -> tuple:
    """
    Auto-detect seed point by finding the centroid of the brightest region.
    Uses the top 0.5% brightest pixels and finds their centroid.
    """
    h, w = normalized.shape

    # Find threshold for top 0.5% brightest pixels
    flat = normalized.flatten()
    thresh = np.percentile(flat, 99.5)

    bright_mask = normalized >= thresh
    coords = np.argwhere(bright_mask)

    if len(coords) == 0:
        # Fallback: center of image
        return h // 2, w // 2

    # Centroid of bright region
    centroid_y = int(np.mean(coords[:, 0]))
    centroid_x = int(np.mean(coords[:, 1]))

    return centroid_y, centroid_x
