# NeuroSeg — MRI Segmentation Pipeline

A full-stack web application implementing an AI-based MRI image segmentation pipeline, built as a **Design and Analysis of Algorithms (DAA)** course project.

![NeuroSeg](https://img.shields.io/badge/DAA-Course_Project-E07A5F?style=flat-square)
![Python](https://img.shields.io/badge/Python-3.11+-81B29A?style=flat-square)
![Next.js](https://img.shields.io/badge/Next.js-14-3D405B?style=flat-square)

---

## What It Does

Upload an MRI brain scan image, and the app runs a **four-stage segmentation pipeline**:

| Stage | Algorithm | Complexity |
|-------|-----------|------------|
| 1. Preprocessing | Gaussian Blur + Histogram Equalization | O(n) with fixed kernel |
| 2. Region Growing | BFS with Welford's Adaptive Mean | O(V + E) |
| 3. Graph Cut | Min-Cut / Max-Flow (Boykov-Kolmogorov) | O(V²√E) worst; near-linear on grids |
| 4. Contour Refinement | Dynamic Programming | O(n×k×w) with w=5 |

Each stage returns its output image, execution time, and complexity annotation. Final results include **Dice** and **IoU** scores computed against an Otsu thresholding baseline.

---

## Tech Stack

- **Frontend**: Next.js 14 (App Router) + Tailwind CSS + shadcn/ui
- **Backend**: FastAPI (Python)
- **Image Processing**: OpenCV, NumPy, SciPy, PyMaxflow
- **No database required**

---

## Project Structure

```
CEP-DAA/
├── backend/
│   ├── main.py                  # FastAPI app with /segment and /health
│   ├── pipeline/
│   │   ├── preprocessing.py     # Stage 1: Grayscale, blur, normalize
│   │   ├── region_growing.py    # Stage 2: BFS with Welford's mean
│   │   ├── graph_cut.py         # Stage 3: Min-cut via PyMaxflow
│   │   └── contour_refinement.py # Stage 4: DP contour optimization
│   ├── generate_sample.py       # Synthetic MRI generator
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx             # Main single-page app
│   │   └── globals.css          # Warm light theme
│   ├── components/
│   │   ├── header.tsx
│   │   ├── upload-zone.tsx      # Drag-drop + seed point + controls
│   │   ├── pipeline-visualization.tsx
│   │   ├── results-panel.tsx
│   │   ├── algorithm-info.tsx
│   │   └── footer.tsx
│   └── public/
│       └── sample-mri.jpg       # Built-in test image
└── README.md
```

---

## Local Setup

### Prerequisites
- Python 3.11+
- Node.js 18+
- npm

### Backend

```bash
cd backend
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
python generate_sample.py      # generates sample MRI in frontend/public/
uvicorn main:app --reload --port 10000
```

The API will be at `http://localhost:10000`. Check health at `http://localhost:10000/health`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. The frontend calls the backend at `http://localhost:10000` by default.

To change the API URL, create `.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:10000
```

---

## API Endpoints

### `GET /health`
Health check for deployment platforms.

### `POST /segment`
Run the full segmentation pipeline.

**Request body:**
```json
{
  "image": "<base64 encoded image>",
  "seed_x": 150,
  "seed_y": 120,
  "threshold": 0.15
}
```

**Response:**
```json
{
  "stages": [
    {
      "name": "Preprocessing",
      "image": "<base64>",
      "time_ms": 12.5,
      "complexity": "O(n·k²) → O(n) with fixed kernel",
      "description": "..."
    }
  ],
  "final_mask": "<base64>",
  "dice_score": 0.82,
  "iou_score": 0.71,
  "total_time_ms": 245.3
}
```

---

## Deployment

### Frontend → Vercel
```bash
cd frontend
vercel deploy
```
Set environment variable: `NEXT_PUBLIC_API_URL` → your backend URL

### Backend → Render / Railway
- Use the included `Dockerfile`, or
- Set build command: `pip install -r requirements.txt`
- Set start command: `uvicorn main:app --host 0.0.0.0 --port 10000`

---

## Algorithm Details

### Stage 1: Preprocessing
Gaussian blur (5×5 fixed kernel) + histogram equalization + normalization to [0,1]. Fixed kernel makes the per-pixel cost constant → **O(n)**.

### Stage 2: Region Growing (BFS)
BFS flood-fill from a seed point. Uses **Welford's online algorithm** to maintain the running region mean — each new pixel is compared to the adaptive mean, not the original seed intensity. This prevents drift artifacts.

### Stage 3: Graph Cut (Min-Cut / Max-Flow)
Constructs a pixel adjacency graph where:
- Terminal weights encode BFS mask membership (foreground prior)
- Edge weights encode intensity similarity via Gaussian kernel

Solved using the Boykov-Kolmogorov max-flow algorithm via PyMaxflow.

### Stage 4: DP Contour Refinement
Extracts contour from graph cut result, generates candidate positions along normals, then runs DP to minimize **curvature + gradient energy** with constrained transitions (window w=5).

---

## Scoring

Dice and IoU scores are computed against an **Otsu thresholding baseline** (clearly labeled as "vs. Otsu baseline" in the UI). This provides a reference comparison without requiring ground truth masks.
