"use client";

import React from "react";
import { Separator } from "@/components/ui/separator";

interface Props {
  finalMask: string;
  diceScore: number;
  iouScore: number;
  totalTimeMs: number;
  originalImage: string | null;
}

export default function ResultsPanel({ finalMask, diceScore, iouScore, totalTimeMs, originalImage }: Props) {
  return (
    <div className="animate-fade-in-up">
      <div className="flex items-center gap-3 mb-8">
        <div className="h-px flex-1 bg-border" />
        <h2 className="text-lg font-bold text-foreground tracking-tight">Results</h2>
        <div className="h-px flex-1 bg-border" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Final Image */}
        <div className="lg:col-span-3">
          <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
            <div className="p-4 border-b border-border">
              <h3 className="text-sm font-bold text-foreground">Final Segmentation</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Contour overlay on original MRI scan</p>
            </div>

            <div className="p-4">
              {/* Show last stage output (contour overlay) */}
              <div className="image-container">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`data:image/png;base64,${finalMask}`}
                  alt="Final segmentation mask"
                  className="w-full max-h-[400px] object-contain bg-[#1a1a1a]"
                />
              </div>
            </div>

            {/* Before / After toggle */}
            {originalImage && (
              <div className="px-4 pb-4">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2 font-semibold">Original Input</p>
                <div className="image-container max-h-[160px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={originalImage}
                    alt="Original MRI"
                    className="w-full max-h-[160px] object-contain opacity-70"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Scores */}
        <div className="lg:col-span-2 space-y-5">
          {/* Dice Score */}
          <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
            <div className="flex items-center justify-between mb-1">
              <h4 className="text-sm font-bold text-foreground">Dice Score</h4>
              <span className="text-2xl font-bold text-coral">{(diceScore * 100).toFixed(1)}%</span>
            </div>
            <p className="text-[11px] text-muted-foreground mb-3">vs. Otsu baseline</p>
            <div className="score-bar">
              <div
                className="score-bar-fill coral animate-progress-fill"
                style={{ width: `${diceScore * 100}%` }}
              />
            </div>
          </div>

          {/* IoU Score */}
          <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
            <div className="flex items-center justify-between mb-1">
              <h4 className="text-sm font-bold text-foreground">IoU Score</h4>
              <span className="text-2xl font-bold text-sage">{(iouScore * 100).toFixed(1)}%</span>
            </div>
            <p className="text-[11px] text-muted-foreground mb-3">vs. Otsu baseline</p>
            <div className="score-bar">
              <div
                className="score-bar-fill sage animate-progress-fill"
                style={{ width: `${iouScore * 100}%` }}
              />
            </div>
          </div>

          {/* Total Time */}
          <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-foreground">Total Pipeline Time</h4>
                <p className="text-[11px] text-muted-foreground mt-0.5">All 4 stages combined</p>
              </div>
              <span className="text-2xl font-bold font-mono text-charcoal">
                {totalTimeMs < 1000
                  ? `${totalTimeMs.toFixed(0)}ms`
                  : `${(totalTimeMs / 1000).toFixed(2)}s`}
              </span>
            </div>
          </div>

          <Separator />

          {/* Legend */}
          <div className="p-4 rounded-xl bg-muted/40 text-xs text-muted-foreground space-y-1.5">
            <p className="font-semibold text-foreground/80">📊 Score Methodology</p>
            <p>Dice and IoU scores are computed against an Otsu thresholding baseline since no ground truth mask is provided.</p>
            <p className="italic">Higher scores indicate stronger agreement with the global threshold baseline.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
