"""
Stage 3 — Graph Cut (Min-Cut / Max-Flow)
Builds a pixel adjacency graph with terminal weights from BFS prior,
then runs max-flow min-cut using PyMaxflow.
Complexity: O(V²√E) worst case; near-linear on grid graphs
"""

import numpy as np
import maxflow
import time
from .preprocessing import encode_image_to_base64


def graph_cut_segmentation(
    normalized: np.ndarray,
    bfs_mask: np.ndarray,
    sigma: float = 0.1
) -> dict:
    """
    Graph cut segmentation using the BFS mask as source-side prior.
    
    Args:
        normalized: Preprocessed image [0, 1]
        bfs_mask: Binary mask from BFS stage (255 = candidate)
        sigma: Gaussian kernel sigma for edge weight computation
    
    Returns:
        dict with segmentation mask, timing, and metadata
    """
    start = time.perf_counter()

    h, w = normalized.shape

    # Create graph
    g = maxflow.Graph[float]()
    node_ids = g.add_grid_nodes((h, w))

    # Terminal weights based on BFS candidate membership
    # Source (foreground) weights: high if in BFS mask, low if not
    # Sink (background) weights: inverse
    bfs_binary = (bfs_mask > 0).astype(np.float64)

    # Compute probability-like weights
    fg_weight = bfs_binary * 10.0 + (1.0 - bfs_binary) * 0.5
    bg_weight = (1.0 - bfs_binary) * 10.0 + bfs_binary * 0.5

    # Add terminal edges (source and sink)
    for y in range(h):
        for x in range(w):
            g.add_tedge(node_ids[y, x], fg_weight[y, x], bg_weight[y, x])

    # Add neighbor edges (4-connectivity)
    # Edge weight = exp(-|I(p) - I(q)|² / (2σ²))
    # This encourages cuts along intensity boundaries
    two_sigma_sq = 2.0 * sigma * sigma

    # Horizontal edges
    for y in range(h):
        for x in range(w - 1):
            diff = float(normalized[y, x] - normalized[y, x + 1])
            weight = np.exp(-(diff * diff) / two_sigma_sq)
            # Minimum weight to avoid zero-weight edges
            weight = max(weight, 1e-6)
            g.add_edge(node_ids[y, x], node_ids[y, x + 1], weight, weight)

    # Vertical edges
    for y in range(h - 1):
        for x in range(w):
            diff = float(normalized[y, x] - normalized[y + 1, x])
            weight = np.exp(-(diff * diff) / two_sigma_sq)
            weight = max(weight, 1e-6)
            g.add_edge(node_ids[y, x], node_ids[y + 1, x], weight, weight)

    # Run max-flow / min-cut
    g.maxflow()

    # Get segmentation labels
    segments = g.get_grid_segments(node_ids)
    # segments: True = source (foreground), False = sink (background)
    result_mask = np.uint8(segments) * 255

    elapsed_ms = (time.perf_counter() - start) * 1000

    # Visualization
    vis = np.zeros((h, w, 3), dtype=np.uint8)
    vis[result_mask > 0] = [255, 255, 255]

    result_b64 = encode_image_to_base64(vis)

    return {
        "name": "Graph Cut (Max-Flow / Min-Cut)",
        "image": result_b64,
        "time_ms": round(elapsed_ms, 2),
        "complexity": "O(V²√E) worst case; near-linear on grid graphs",
        "description": "Min-cut / max-flow on a pixel adjacency graph using BFS candidate mask as foreground prior and intensity-based edge weights.",
        "_data": {
            "mask": result_mask
        }
    }
