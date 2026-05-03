"use client";

import React from "react";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-coral to-[#C0593F] flex items-center justify-center">
              <svg
                width="18"
                height="18"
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
            <div>
              <h1 className="text-lg font-bold tracking-tight text-foreground">
                NeuroSeg
              </h1>
              <p className="text-[11px] text-muted-foreground leading-none -mt-0.5">
                MRI Segmentation Pipeline
              </p>
            </div>
          </div>

          {/* Nav */}
          <nav className="hidden sm:flex items-center gap-6">
            <a
              href="#upload-section"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Upload
            </a>
            <a
              href="#pipeline-section"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Pipeline
            </a>
            <a
              href="#algorithm-info-section"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Algorithms
            </a>
            <span className="text-xs px-2.5 py-1 rounded-full bg-sand-light text-charcoal font-medium">
              DAA Project
            </span>
          </nav>
        </div>
      </div>
    </header>
  );
}
