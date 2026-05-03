"use client";

import React, { useState } from "react";

interface Stage {
  title: string;
  algo: string;
  complexity: string;
  complexityNote?: string;
  description: string;
  details: string[];
}

const stages: Stage[] = [
  {
    title: "Stage 1 — Preprocessing",
    algo: "Gaussian Blur + Histogram Equalization",
    complexity: "O(n·k²) → O(n) with fixed kernel",
    complexityNote: "With a fixed 5×5 kernel, the per-pixel cost is constant, reducing the effective complexity to O(n) where n is the total pixel count.",
    description: "Converts the raw MRI image into a clean, normalized representation suitable for segmentation.",
    details: [
      "Convert to grayscale (single channel)",
      "Apply 5×5 Gaussian blur to reduce noise",
      "Histogram equalization (cv2.equalizeHist) to improve contrast",
      "Normalize pixel values to [0, 1] floating point range",
    ],
  },
  {
    title: "Stage 2 — Region Growing (BFS)",
    algo: "Breadth-First Search with Welford's Online Mean",
    complexity: "O(V + E)",
    description: "Grows a candidate tumor region outward from a seed point using adaptive intensity matching.",
    details: [
      "Auto-detect seed as centroid of top 0.5% brightest pixels, or use user-provided seed",
      "BFS with 4-connectivity (up, down, left, right neighbors)",
      "Compare each neighbor to the running region mean — NOT the original seed intensity",
      "Region mean updated using Welford's online algorithm for numerical stability",
      "Configurable threshold T (default 0.15) controls region growth aggressiveness",
    ],
  },
  {
    title: "Stage 3 — Graph Cut (Min-Cut / Max-Flow)",
    algo: "Max-Flow / Min-Cut via PyMaxflow (Boykov-Kolmogorov)",
    complexity: "O(V²√E) worst case; near-linear on grid graphs",
    description: "Refines the BFS candidate mask by finding an optimal binary partition using graph theory.",
    details: [
      "Build pixel adjacency graph with source (foreground) and sink (background) terminals",
      "Source weights: high for BFS candidate pixels, low otherwise",
      "Sink weights: inverse of source weights",
      "Edge weights: Gaussian kernel on intensity difference — exp(-|I(p)-I(q)|² / 2σ²)",
      "Solves max-flow to find min-cut, partitioning pixels into foreground/background",
    ],
  },
  {
    title: "Stage 4 — DP Contour Refinement",
    algo: "Dynamic Programming on Contour Candidates",
    complexity: "O(n×k×w) with w=5",
    complexityNote: "General DP is O(n×k²). Constrained transitions with window w=5 reduce this to O(n×k×w).",
    description: "Smooths and optimizes the segmentation boundary using dynamic programming.",
    details: [
      "Extract contour from graph cut mask using cv2.findContours",
      "Generate k candidate positions per contour point along estimated normals",
      "DP minimizes combined energy: curvature penalty + gradient magnitude penalty",
      "Constrained transitions: each point considers only w=5 nearest candidates from previous point",
      "Backtrack through DP table to recover optimal contour path",
    ],
  },
];

export default function AlgorithmInfo() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  const toggle = (idx: number) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="h-px flex-1 bg-border" />
        <h2 className="text-lg font-bold text-foreground tracking-tight">Algorithm Reference</h2>
        <div className="h-px flex-1 bg-border" />
      </div>

      <div className="space-y-3">
        {stages.map((stage, idx) => (
          <div
            key={idx}
            className="bg-card rounded-xl border border-border overflow-hidden transition-shadow hover:shadow-sm"
          >
            {/* Header (clickable) */}
            <button
              onClick={() => toggle(idx)}
              className="w-full flex items-center justify-between p-4 text-left hover:bg-muted/30 transition-colors"
              id={`algo-toggle-${idx}`}
            >
              <div className="flex items-center gap-3">
                <div className="stage-number text-xs">{idx + 1}</div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">{stage.title}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{stage.algo}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline text-[10px] font-mono text-coral bg-coral/10 px-2 py-0.5 rounded-full">
                  {stage.complexity}
                </span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className={`text-muted-foreground transition-transform duration-200 ${openIdx === idx ? "rotate-180" : ""}`}
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </div>
            </button>

            {/* Collapsible Content */}
            {openIdx === idx && (
              <div className="px-4 pb-4 animate-fade-in">
                <div className="pl-11 border-l-2 border-coral/20 ml-4">
                  <p className="text-sm text-foreground/80 mb-3">{stage.description}</p>

                  <ul className="space-y-1.5 mb-3">
                    {stage.details.map((d, i) => (
                      <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                        <span className="text-coral mt-0.5">•</span>
                        {d}
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap gap-2">
                    <span className="text-[10px] font-mono bg-muted px-2 py-1 rounded text-muted-foreground">
                      Complexity: {stage.complexity}
                    </span>
                    {stage.complexityNote && (
                      <span className="text-[10px] bg-sand/20 px-2 py-1 rounded text-charcoal/70 italic">
                        {stage.complexityNote}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
