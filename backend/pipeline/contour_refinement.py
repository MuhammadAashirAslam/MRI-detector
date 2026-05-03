"""
Stage 4 — DP Contour Refinement
Extracts contour from graph cut mask, then runs dynamic programming
to minimize curvature + gradient penalties with constrained transitions.
Complexity: O(n×k²) general, O(n×k×w) constrained with w=5
"""

import cv2
import numpy as np
import time
from .preprocessing import encode_image_to_base64


def dp_contour_refinement(
    normalized: np.ndarray,
    gc_mask: np.ndarray,
    original_color: np.ndarray,
    window: int = 5
) -> dict:
    """
    DP-based contour refinement on graph cut result.
    
    Extracts contour from graph cut mask, generates candidate positions
    along normals, then runs DP to minimize a combined energy of
    curvature penalty and image gradient magnitude.
    
    Args:
        normalized: Preprocessed grayscale image [0, 1]
        gc_mask: Binary mask from graph cut (255 = foreground)
        original_color: Original color image for overlay
        window: Constraint window size for DP transitions
    
    Returns:
        dict with final overlay image, timing, and metadata
    """
    start = time.perf_counter()

    h, w = normalized.shape

    # Find contours from graph cut mask
    contours, _ = cv2.findContours(
        gc_mask.copy(), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE
    )

    if not contours:
        # No contours found — return original with no overlay
        elapsed_ms = (time.perf_counter() - start) * 1000
        result_b64 = encode_image_to_base64(original_color)
        return {
            "name": "DP Contour Refinement",
            "image": result_b64,
            "time_ms": round(elapsed_ms, 2),
            "complexity": "O(n×k×w) with w=5",
            "description": "No contour found to refine — returning original image.",
            "_data": {"final_mask": gc_mask, "contour_points": []}
        }

    # Take the largest contour
    largest_contour = max(contours, key=cv2.contourArea)
    contour_pts = largest_contour.squeeze()

    if len(contour_pts.shape) < 2 or len(contour_pts) < 10:
        # Contour too small — skip refinement
        elapsed_ms = (time.perf_counter() - start) * 1000
        overlay = draw_contour_overlay(original_color, largest_contour)
        result_b64 = encode_image_to_base64(overlay)
        return {
            "name": "DP Contour Refinement",
            "image": result_b64,
            "time_ms": round(elapsed_ms, 2),
            "complexity": "O(n×k×w) with w=5",
            "description": "Contour too small for DP refinement — using graph cut contour directly.",
            "_data": {"final_mask": gc_mask, "contour_points": contour_pts.tolist()}
        }

    # Compute image gradient magnitude (Sobel)
    grad_x = cv2.Sobel(normalized, cv2.CV_64F, 1, 0, ksize=3)
    grad_y = cv2.Sobel(normalized, cv2.CV_64F, 0, 1, ksize=3)
    grad_mag = np.sqrt(grad_x ** 2 + grad_y ** 2)
    # Normalize gradient magnitude
    if grad_mag.max() > 0:
        grad_mag = grad_mag / grad_mag.max()

    # Subsample contour for DP efficiency (keep ~200 points max)
    n_pts = len(contour_pts)
    max_pts = 200
    if n_pts > max_pts:
        indices = np.linspace(0, n_pts - 1, max_pts, dtype=int)
        contour_pts = contour_pts[indices]
        n_pts = max_pts

    # Generate candidate positions along contour normals
    # For each contour point, generate k candidates shifted along the normal
    k = 2 * window + 1  # number of candidates per point
    candidates = generate_candidates(contour_pts, n_pts, k, h, w)

    # DP to find optimal contour
    # Energy = curvature_penalty + gradient_penalty
    # curvature_penalty: penalize deviation from straight line
    # gradient_penalty: reward high gradient (edges)
    refined_pts = dp_optimize(candidates, grad_mag, n_pts, k, window)

    # Draw refined contour on original image
    overlay = original_color.copy()

    # Draw the refined contour
    refined_contour = refined_pts.reshape((-1, 1, 2)).astype(np.int32)
    cv2.drawContours(overlay, [refined_contour], -1, (0, 220, 120), 2, cv2.LINE_AA)

    # Also draw a filled semi-transparent overlay
    mask_overlay = np.zeros_like(overlay)
    cv2.drawContours(mask_overlay, [refined_contour], -1, (0, 220, 120), -1)
    overlay = cv2.addWeighted(overlay, 1.0, mask_overlay, 0.25, 0)

    # Create the final binary mask from refined contour
    final_mask = np.zeros((h, w), dtype=np.uint8)
    cv2.drawContours(final_mask, [refined_contour], -1, 255, -1)

    elapsed_ms = (time.perf_counter() - start) * 1000
    result_b64 = encode_image_to_base64(overlay)

    return {
        "name": "DP Contour Refinement",
        "image": result_b64,
        "time_ms": round(elapsed_ms, 2),
        "complexity": "O(n×k×w) with w=5",
        "description": "Dynamic programming optimizes the contour by minimizing curvature + gradient energy with constrained transitions (window w=5).",
        "_data": {
            "final_mask": final_mask,
            "contour_points": refined_pts.tolist()
        }
    }


def generate_candidates(contour_pts, n_pts, k, h, w):
    """
    Generate k candidate positions for each contour point,
    displaced along the estimated normal direction.
    """
    candidates = np.zeros((n_pts, k, 2), dtype=np.int32)
    half_k = k // 2

    for i in range(n_pts):
        # Estimate normal from neighboring points
        prev_idx = (i - 1) % n_pts
        next_idx = (i + 1) % n_pts

        tangent = contour_pts[next_idx].astype(float) - contour_pts[prev_idx].astype(float)
        length = np.linalg.norm(tangent)
        if length < 1e-6:
            normal = np.array([0.0, 1.0])
        else:
            tangent /= length
            # Normal is perpendicular to tangent
            normal = np.array([-tangent[1], tangent[0]])

        for j in range(k):
            offset = j - half_k
            cx = int(contour_pts[i][0] + offset * normal[0])
            cy = int(contour_pts[i][1] + offset * normal[1])
            # Clamp to image bounds
            cx = max(0, min(cx, w - 1))
            cy = max(0, min(cy, h - 1))
            candidates[i, j] = [cx, cy]

    return candidates


def dp_optimize(candidates, grad_mag, n_pts, k, window):
    """
    DP optimization over contour candidates.
    
    Minimize: sum of (curvature_penalty + gradient_penalty)
    With constrained transitions: each point can only transition to
    candidates within a window of w positions.
    """
    # Cost tables
    cost = np.full((n_pts, k), np.inf, dtype=np.float64)
    backtrack = np.zeros((n_pts, k), dtype=np.int32)

    half_w = window // 2

    # Initialize first point costs (gradient penalty only)
    for j in range(k):
        cx, cy = candidates[0, j]
        # Gradient penalty: reward high gradient (negate for minimization)
        cost[0, j] = 1.0 - grad_mag[cy, cx]

    # Fill DP table
    for i in range(1, n_pts):
        for j in range(k):
            cx, cy = candidates[i, j]
            grad_penalty = 1.0 - grad_mag[cy, cx]

            best_cost = np.inf
            best_prev = 0

            # Search within constrained window
            j_min = max(0, j - half_w)
            j_max = min(k, j + half_w + 1)

            for jp in range(j_min, j_max):
                # Curvature penalty: distance between candidate positions
                if i >= 2:
                    # Three-point curvature approximation
                    prev_prev = candidates[i - 2, backtrack[i - 1, jp]] if i >= 2 else candidates[i - 1, jp]
                    prev_pt = candidates[i - 1, jp]
                    curr_pt = candidates[i, j]

                    v1 = prev_pt.astype(float) - prev_prev.astype(float)
                    v2 = curr_pt.astype(float) - prev_pt.astype(float)
                    curvature = np.sum((v2 - v1) ** 2)
                    curvature_penalty = curvature * 0.5
                else:
                    curvature_penalty = 0.0

                total = cost[i - 1, jp] + grad_penalty + curvature_penalty

                if total < best_cost:
                    best_cost = total
                    best_prev = jp

            cost[i, j] = best_cost
            backtrack[i, j] = best_prev

    # Backtrack to find optimal path
    result = np.zeros((n_pts, 2), dtype=np.int32)
    best_final = np.argmin(cost[n_pts - 1])
    result[n_pts - 1] = candidates[n_pts - 1, best_final]

    current = best_final
    for i in range(n_pts - 2, -1, -1):
        current = backtrack[i + 1, current]
        result[i] = candidates[i, current]

    return result


def draw_contour_overlay(original_color, contour):
    """Draw a simple contour overlay on the original image."""
    overlay = original_color.copy()
    cv2.drawContours(overlay, [contour], -1, (0, 220, 120), 2, cv2.LINE_AA)
    return overlay
