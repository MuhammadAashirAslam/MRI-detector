"use client";

import React from "react";

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-card/50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-md bg-gradient-to-br from-coral to-[#C0593F] flex items-center justify-center">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10" />
                <path d="M12 2a15 15 0 0 0-4 10 15 15 0 0 0 4 10" />
                <path d="M2 12h20" />
              </svg>
            </div>
            <span className="text-sm font-semibold text-foreground">NeuroSeg</span>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            Design &amp; Analysis of Algorithms — Course Project &middot; MRI Brain Tumor Segmentation Pipeline
          </p>

          <div className="flex items-center gap-4">
            <span className="text-[10px] text-muted-foreground">
              BFS &middot; Graph Cut &middot; DP
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
