"use client";

import React, { useState, useRef, useCallback } from "react";
import Header from "@/components/header";
import UploadZone from "@/components/upload-zone";
import PipelineVisualization from "@/components/pipeline-visualization";
import ResultsPanel from "@/components/results-panel";
import AlgorithmInfo from "@/components/algorithm-info";
import Footer from "@/components/footer";

export interface StageResult {
  name: string;
  image: string;
  time_ms: number;
  complexity: string;
  description: string;
}

export interface SegmentationResult {
  stages: StageResult[];
  final_mask: string;
  dice_score: number;
  iou_score: number;
  total_time_ms: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:10000";

export default function Home() {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [seedPoint, setSeedPoint] = useState<{ x: number; y: number } | null>(
    null
  );
  const [threshold, setThreshold] = useState(0.15);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<SegmentationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{
    w: number;
    h: number;
  } | null>(null);

  const resultsRef = useRef<HTMLDivElement>(null);

  // Keep-alive ping for Render backend
  React.useEffect(() => {
    const pingBackend = async () => {
      try {
        await fetch(`${API_URL}/health`);
        console.log("Pinged backend to keep it awake");
      } catch (err) {
        console.error("Failed to ping backend", err);
      }
    };

    // Ping immediately on load, then every 10 minutes (600,000 ms)
    pingBackend();
    const interval = setInterval(pingBackend, 10 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const handleImageUpload = useCallback((file: File) => {
    setError(null);
    setResult(null);
    setSeedPoint(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setImagePreview(dataUrl);
      // Extract base64 part (after "data:image/...;base64,")
      const b64 = dataUrl.split(",")[1];
      setImageBase64(b64);

      // Get natural dimensions
      const img = new Image();
      img.onload = () => {
        setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }, []);

  const handleSeedClick = useCallback(
    (xPercent: number, yPercent: number) => {
      if (!naturalSize) return;
      const x = Math.round(xPercent * naturalSize.w);
      const y = Math.round(yPercent * naturalSize.h);
      setSeedPoint({ x, y });
    },
    [naturalSize]
  );

  const handleRunSegmentation = useCallback(async () => {
    if (!imageBase64) return;

    setIsProcessing(true);
    setError(null);
    setResult(null);

    try {
      const body: Record<string, unknown> = {
        image: imageBase64,
        threshold,
      };

      if (seedPoint) {
        body.seed_x = seedPoint.x;
        body.seed_y = seedPoint.y;
      }

      const response = await fetch(`${API_URL}/segment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(
          errData?.detail || `Server error: ${response.status}`
        );
      }

      const data: SegmentationResult = await response.json();
      setResult(data);

      // Scroll to results
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 300);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred"
      );
    } finally {
      setIsProcessing(false);
    }
  }, [imageBase64, threshold, seedPoint]);

  const handleUseSample = useCallback(async () => {
    setError(null);
    setResult(null);
    setSeedPoint(null);

    try {
      const res = await fetch("/sample-mri.jpg");
      const blob = await res.blob();
      const file = new File([blob], "sample-mri.jpg", {
        type: "image/jpeg",
      });
      handleImageUpload(file);
    } catch {
      setError("Failed to load sample image");
    }
  }, [handleImageUpload]);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        {/* Upload Section */}
        <section className="pt-8 pb-12" id="upload-section">
          <UploadZone
            onImageUpload={handleImageUpload}
            onUseSample={handleUseSample}
            imagePreview={imagePreview}
            seedPoint={seedPoint}
            onSeedClick={handleSeedClick}
            threshold={threshold}
            onThresholdChange={setThreshold}
            onRunSegmentation={handleRunSegmentation}
            isProcessing={isProcessing}
            hasImage={!!imageBase64}
          />
        </section>

        {/* Error Display */}
        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm animate-fade-in-up">
            <span className="font-semibold">Error:</span> {error}
          </div>
        )}

        {/* Pipeline Visualization */}
        {(result || isProcessing) && (
          <section ref={resultsRef} id="pipeline-section">
            <PipelineVisualization
              stages={result?.stages || []}
              isProcessing={isProcessing}
            />
          </section>
        )}

        {/* Results Panel */}
        {result && (
          <section className="mt-12" id="results-section">
            <ResultsPanel
              finalMask={result.final_mask}
              diceScore={result.dice_score}
              iouScore={result.iou_score}
              totalTimeMs={result.total_time_ms}
              originalImage={imagePreview}
            />
          </section>
        )}

        {/* Algorithm Info */}
        <section className="mt-16" id="algorithm-info-section">
          <AlgorithmInfo />
        </section>
      </main>

      <Footer />
    </div>
  );
}
