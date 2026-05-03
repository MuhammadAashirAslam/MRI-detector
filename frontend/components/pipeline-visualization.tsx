"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { StageResult } from "@/app/page";

interface Props {
  stages: StageResult[];
  isProcessing: boolean;
}

const colors = [
  { bg: "bg-sand/20", border: "border-sand/40" },
  { bg: "bg-coral/10", border: "border-coral/30" },
  { bg: "bg-sage/10", border: "border-sage/30" },
  { bg: "bg-charcoal/10", border: "border-charcoal/20" },
];

const tooltipExtras = [
  "O(n·k²) → O(n) with fixed kernel size",
  "",
  "Near-linear in practice on grid graphs",
  "O(n×k²) general; O(n×k×w) constrained with w=5",
];

export default function PipelineVisualization({ stages, isProcessing }: Props) {
  return (
    <div>
      <div className="flex items-center gap-3 mb-8">
        <div className="h-px flex-1 bg-border" />
        <h2 className="text-lg font-bold text-foreground tracking-tight">Pipeline Output</h2>
        <div className="h-px flex-1 bg-border" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {[0, 1, 2, 3].map((idx) => {
          const stage = stages[idx];
          const c = colors[idx];
          if (!stage && !isProcessing) return null;

          return (
            <div
              key={idx}
              className={`stage-card bg-card rounded-2xl border ${c.border} overflow-hidden`}
              style={{ opacity: stage ? 1 : 0.5 }}
            >
              {stage ? (
                <div className="animate-fade-in-up" style={{ animationDelay: `${idx * 200}ms` }}>
                  <div className="p-4 pb-3 flex items-center gap-3">
                    <div className="stage-number">{idx + 1}</div>
                    <div>
                      <h3 className="text-sm font-bold text-foreground">{stage.name}</h3>
                      <p className="text-[11px] text-muted-foreground mt-0.5 max-w-[220px] truncate">
                        {stage.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-4">
                    <div className="image-container aspect-square">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`data:image/png;base64,${stage.image}`}
                        alt={`${stage.name} output`}
                        className="w-full h-full object-contain bg-[#1a1a1a]"
                      />
                    </div>
                  </div>

                  <div className="p-4 pt-3 flex items-center justify-between">
                    <Tooltip>
                      <TooltipTrigger>
                        <Badge variant="secondary" className={`text-[10px] font-mono cursor-help ${c.bg} border-none`}>
                          {stage.complexity}
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="max-w-[280px]">
                        <p className="text-xs">{stage.description}</p>
                        {tooltipExtras[idx] && (
                          <p className="text-xs mt-1 text-muted-foreground italic">{tooltipExtras[idx]}</p>
                        )}
                      </TooltipContent>
                    </Tooltip>
                    <span className="text-xs font-mono text-muted-foreground">{stage.time_ms.toFixed(1)}ms</span>
                  </div>
                </div>
              ) : (
                <div className="p-4">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-8 h-8 rounded-full animate-shimmer" />
                    <div className="space-y-2 flex-1">
                      <div className="h-3 w-24 rounded animate-shimmer" />
                      <div className="h-2 w-40 rounded animate-shimmer" />
                    </div>
                  </div>
                  <div className="aspect-square rounded-xl animate-shimmer" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
