"""
MRI Segmentation Pipeline — FastAPI Backend
DAA Course Project

Runs a four-stage segmentation pipeline:
    1. Preprocessing (Gaussian blur, histogram equalization)
    2. Region Growing (BFS with Welford's adaptive mean)
    3. Graph Cut (Min-Cut / Max-Flow via PyMaxflow)
    4. DP Contour Refinement
"""

import base64
import time
import numpy as np
import cv2
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List

from pipeline.preprocessing import preprocess, encode_image_to_base64
from pipeline.region_growing import region_growing_bfs
from pipeline.graph_cut import graph_cut_segmentation
from pipeline.contour_refinement import dp_contour_refinement

app = FastAPI(
    title="MRI Segmentation Pipeline",
    description="AI-based MRI image segmentation using BFS, Graph Cut, and DP",
    version="1.0.0"
)

# CORS — allow all origins for development, restrict in production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SegmentRequest(BaseModel):
    image: str = Field(..., description="Base64-encoded image string")
    seed_x: Optional[int] = Field(None, description="Seed X coordinate (column)")
    seed_y: Optional[int] = Field(None, description="Seed Y coordinate (row)")
    threshold: Optional[float] = Field(0.15, description="BFS threshold (0.05–0.40)")


class StageResult(BaseModel):
    name: str
    image: str
    time_ms: float
    complexity: str
    description: str


class SegmentResponse(BaseModel):
    stages: List[StageResult]
    final_mask: str
    dice_score: float
    iou_score: float
    total_time_ms: float


@app.get("/health")
async def health_check():
    """Health check endpoint for deployment platforms."""
    return {"status": "healthy", "service": "mri-segmentation-pipeline"}


@app.post("/segment", response_model=SegmentResponse)
async def segment_image(request: SegmentRequest):
    """
    Run the full four-stage segmentation pipeline on an uploaded MRI image.
    """
    total_start = time.perf_counter()

    try:
        # Decode base64 image
        image_bytes = base64.b64decode(request.image)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid base64 image data")

    stages = []

    # ──────────────────────────────────────
    # Stage 1: Preprocessing
    # ──────────────────────────────────────
    try:
        stage1 = preprocess(image_bytes)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    stages.append(StageResult(
        name=stage1["name"],
        image=stage1["image"],
        time_ms=stage1["time_ms"],
        complexity=stage1["complexity"],
        description=stage1["description"]
    ))

    normalized = stage1["_data"]["normalized"]
    original_color = stage1["_data"]["original_color"]

    # ──────────────────────────────────────
    # Stage 2: Region Growing (BFS)
    # ──────────────────────────────────────
    stage2 = region_growing_bfs(
        normalized,
        seed_x=request.seed_x,
        seed_y=request.seed_y,
        threshold=request.threshold or 0.15
    )

    stages.append(StageResult(
        name=stage2["name"],
        image=stage2["image"],
        time_ms=stage2["time_ms"],
        complexity=stage2["complexity"],
        description=stage2["description"]
    ))

    bfs_mask = stage2["_data"]["mask"]

    # ──────────────────────────────────────
    # Stage 3: Graph Cut
    # ──────────────────────────────────────
    stage3 = graph_cut_segmentation(normalized, bfs_mask)

    stages.append(StageResult(
        name=stage3["name"],
        image=stage3["image"],
        time_ms=stage3["time_ms"],
        complexity=stage3["complexity"],
        description=stage3["description"]
    ))

    gc_mask = stage3["_data"]["mask"]

    # ──────────────────────────────────────
    # Stage 4: DP Contour Refinement
    # ──────────────────────────────────────
    stage4 = dp_contour_refinement(
        normalized, gc_mask, original_color, window=5
    )

    stages.append(StageResult(
        name=stage4["name"],
        image=stage4["image"],
        time_ms=stage4["time_ms"],
        complexity=stage4["complexity"],
        description=stage4["description"]
    ))

    final_mask = stage4["_data"]["final_mask"]

    # ──────────────────────────────────────
    # Compute Dice & IoU vs Otsu baseline
    # ──────────────────────────────────────
    gray_uint8 = (normalized * 255).astype(np.uint8)
    _, otsu_mask = cv2.threshold(gray_uint8, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

    dice = compute_dice(final_mask, otsu_mask)
    iou = compute_iou(final_mask, otsu_mask)

    final_mask_b64 = encode_image_to_base64(final_mask)

    total_ms = (time.perf_counter() - total_start) * 1000

    return SegmentResponse(
        stages=stages,
        final_mask=final_mask_b64,
        dice_score=round(dice, 4),
        iou_score=round(iou, 4),
        total_time_ms=round(total_ms, 2)
    )


def compute_dice(mask_a: np.ndarray, mask_b: np.ndarray) -> float:
    """Compute Dice coefficient between two binary masks."""
    a = (mask_a > 0).astype(np.float64)
    b = (mask_b > 0).astype(np.float64)
    intersection = np.sum(a * b)
    total = np.sum(a) + np.sum(b)
    if total == 0:
        return 1.0
    return 2.0 * intersection / total


def compute_iou(mask_a: np.ndarray, mask_b: np.ndarray) -> float:
    """Compute Intersection over Union between two binary masks."""
    a = (mask_a > 0).astype(np.float64)
    b = (mask_b > 0).astype(np.float64)
    intersection = np.sum(a * b)
    union = np.sum(np.clip(a + b, 0, 1))
    if union == 0:
        return 1.0
    return intersection / union


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=10000)
