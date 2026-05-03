"use client";

import React, { useCallback, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface UploadZoneProps {
  onImageUpload: (file: File) => void;
  onUseSample: () => void;
  imagePreview: string | null;
  seedPoint: { x: number; y: number } | null;
  onSeedClick: (xPercent: number, yPercent: number) => void;
  threshold: number;
  onThresholdChange: (value: number) => void;
  onRunSegmentation: () => void;
  isProcessing: boolean;
  hasImage: boolean;
}

export default function UploadZone({
  onImageUpload,
  onUseSample,
  imagePreview,
  seedPoint,
  onSeedClick,
  threshold,
  onThresholdChange,
  onRunSegmentation,
  isProcessing,
  hasImage,
}: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageContainerRef = useRef<HTMLDivElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file && (file.type === "image/png" || file.type === "image/jpeg")) {
        onImageUpload(file);
      }
    },
    [onImageUpload]
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        onImageUpload(file);
      }
    },
    [onImageUpload]
  );

  const handleImageClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!imageContainerRef.current) return;
      const rect = imageContainerRef.current.getBoundingClientRect();
      const xPercent = (e.clientX - rect.left) / rect.width;
      const yPercent = (e.clientY - rect.top) / rect.height;
      onSeedClick(xPercent, yPercent);
    },
    [onSeedClick]
  );

  return (
    <div className="animate-fade-in-up">
      {/* Section Heading */}
      <div className="text-center mb-8">
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
          MRI Brain Scan Analysis
        </h2>
        <p className="mt-3 text-muted-foreground max-w-xl mx-auto text-[15px] leading-relaxed">
          Upload an MRI scan to run our four-stage algorithmic segmentation
          pipeline. Each stage uses a distinct algorithm from graph theory and
          dynamic programming.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Upload / Preview Area */}
        <div className="lg:col-span-3">
          {!imagePreview ? (
            <div
              className={`upload-zone p-12 flex flex-col items-center justify-center min-h-[340px] cursor-pointer ${
                isDragging ? "drag-active" : ""
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              id="drop-zone"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg"
                className="hidden"
                onChange={handleFileChange}
                id="file-input"
              />

              {/* Upload Icon */}
              <div className="w-16 h-16 rounded-2xl bg-coral/10 flex items-center justify-center mb-5">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  className="text-coral"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </div>

              <p className="text-foreground font-semibold text-base mb-1">
                Drop your MRI scan here
              </p>
              <p className="text-muted-foreground text-sm mb-5">
                or click to browse — PNG, JPG supported
              </p>

              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground">or</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUseSample();
                  }}
                  className="text-xs border-coral/30 text-coral hover:bg-coral/5 hover:text-coral"
                  id="use-sample-btn"
                >
                  Use Sample MRI
                </Button>
              </div>
            </div>
          ) : (
            <div className="animate-fade-in">
              <div
                ref={imageContainerRef}
                className="image-container relative bg-warm-gray"
                id="image-preview-container"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagePreview}
                  alt="MRI scan preview"
                  className="w-full max-h-[420px] object-contain"
                />

                {/* Clickable overlay for seed point */}
                <div
                  className="crosshair-overlay"
                  onClick={handleImageClick}
                  title="Click to set seed point"
                />

                {/* Seed point marker */}
                {seedPoint && imageContainerRef.current && (
                  <div
                    className="seed-marker"
                    style={{
                      left: `${(seedPoint.x / (imageContainerRef.current.querySelector("img")?.naturalWidth || 1)) * 100}%`,
                      top: `${(seedPoint.y / (imageContainerRef.current.querySelector("img")?.naturalHeight || 1)) * 100}%`,
                    }}
                  />
                )}
              </div>

              {/* Hint */}
              <div className="flex items-center justify-between mt-3">
                <p className="text-xs text-muted-foreground">
                  💡 Click on the image to set a custom seed point for region
                  growing
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    fileInputRef.current?.click();
                  }}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Change image
                </Button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          )}
        </div>

        {/* Controls Panel */}
        <div className="lg:col-span-2">
          <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
            <h3 className="text-sm font-semibold text-foreground mb-5 uppercase tracking-wide">
              Pipeline Controls
            </h3>

            {/* Threshold Slider */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <Tooltip>
                  <TooltipTrigger className="text-sm font-medium text-foreground cursor-help border-b border-dashed border-muted-foreground/40 p-0 h-auto bg-transparent border-t-0 border-l-0 border-r-0 rounded-none">
                    BFS Threshold
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-[240px]">
                    <p className="text-xs">
                      Controls how aggressively the BFS region growing expands.
                      Lower values = tighter region, higher = more inclusive.
                    </p>
                  </TooltipContent>
                </Tooltip>
                <span className="text-sm font-mono font-semibold text-coral">
                  {threshold.toFixed(2)}
                </span>
              </div>
              <Slider
                value={[threshold]}
                onValueChange={(v) => onThresholdChange(v[0])}
                min={0.05}
                max={0.4}
                step={0.01}
                className="w-full"
                id="threshold-slider"
              />
              <div className="flex justify-between mt-1">
                <span className="text-[10px] text-muted-foreground">
                  Tight (0.05)
                </span>
                <span className="text-[10px] text-muted-foreground">
                  Loose (0.40)
                </span>
              </div>
            </div>

            {/* Seed Point Info */}
            <div className="mb-6 p-3 rounded-xl bg-muted/50">
              <p className="text-xs font-medium text-muted-foreground mb-1">
                Seed Point
              </p>
              {seedPoint ? (
                <p className="text-sm font-mono text-foreground">
                  ({seedPoint.x}, {seedPoint.y})
                </p>
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  Auto-detect (brightest region)
                </p>
              )}
            </div>

            {/* Run Button */}
            <Button
              onClick={onRunSegmentation}
              disabled={!hasImage || isProcessing}
              className="w-full h-12 text-sm font-semibold bg-gradient-to-r from-coral to-[#D0654A] hover:from-[#D0654A] hover:to-coral text-white shadow-lg shadow-coral/20 transition-all duration-300 disabled:opacity-40 disabled:shadow-none"
              id="run-segmentation-btn"
            >
              {isProcessing ? (
                <span className="flex items-center gap-2">
                  <svg
                    className="animate-spin h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                    />
                  </svg>
                  Processing…
                </span>
              ) : (
                "Run Segmentation"
              )}
            </Button>

            {!hasImage && (
              <p className="text-xs text-muted-foreground text-center mt-3">
                Upload an image to get started
              </p>
            )}

            {/* Pipeline Summary */}
            <div className="mt-6 pt-5 border-t border-border">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                Pipeline Stages
              </p>
              <div className="space-y-2.5">
                {[
                  { num: 1, name: "Preprocessing", color: "bg-sand" },
                  { num: 2, name: "Region Growing", color: "bg-coral" },
                  { num: 3, name: "Graph Cut", color: "bg-sage" },
                  { num: 4, name: "Contour Refinement", color: "bg-charcoal" },
                ].map((stage) => (
                  <div key={stage.num} className="flex items-center gap-2.5">
                    <div
                      className={`w-2 h-2 rounded-full ${stage.color}`}
                    />
                    <span className="text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground/80">
                        {stage.num}.
                      </span>{" "}
                      {stage.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
