/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useRpa } from "../../context/RpaContext";
import { Cpu, Activity, Database, Layers, RefreshCw, ChevronRight, ChevronLeft } from "lucide-react";
import { formatInteger } from "../../utils/format";

export const PerformanceWidget: React.FC = () => {
  const { state, filteredSortedRecords } = useRpa();
  const [collapsed, setCollapsed] = useState(false);

  // Approximate total active DOM elements in the table view
  const densityHeight = state.settings.density === "compact" ? 32 : state.settings.density === "spacious" ? 52 : 42;
  const poolSize = Math.min(filteredSortedRecords.length, Math.ceil(500 / densityHeight) + 12);
  const visibleColCount = Object.values(state.settings.columnVisibility).filter(Boolean).length;
  // Viewport container + headers + recycled rows * cells
  const totalApproxNodes = 6 + visibleColCount + (poolSize * (visibleColCount + 1));

  if (collapsed) {
    return (
      <button
        id="perf-widget-toggle-btn"
        onClick={() => setCollapsed(false)}
        className="fixed bottom-4 left-4 z-50 bg-zinc-950/90 border border-zinc-800 text-zinc-400 hover:text-zinc-100 p-2 rounded-xl flex items-center gap-1.5 shadow-2xl backdrop-blur-md cursor-pointer transition-all duration-300 hover:border-sky-500/50 text-[10px] font-mono font-bold"
        title="Open Developer Performance Monitor"
      >
        <Activity className="w-4 h-4 text-sky-400 animate-pulse" />
        <span className="tracking-wider">PERF</span>
        <ChevronRight className="w-3 h-3" />
      </button>
    );
  }

  return (
    <div
      id="perf-widget-container"
      className="fixed bottom-4 left-4 z-50 w-64 bg-zinc-950/95 border border-zinc-800 rounded-xl shadow-2xl backdrop-blur-md overflow-hidden font-mono text-[10px] text-zinc-400 animate-fade-in transition-all duration-300"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-zinc-900/80 border-b border-zinc-800/60 select-none">
        <div className="flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
          <span className="font-bold text-zinc-200 tracking-wider">DEV SYSTEM METRICS</span>
        </div>
        <button
          onClick={() => setCollapsed(true)}
          className="text-zinc-500 hover:text-zinc-200 p-0.5 rounded cursor-pointer"
          title="Collapse Metrics Panel"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Metrics List */}
      <div className="p-3.5 space-y-2.5">
        {/* FPS */}
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-zinc-500" />
            <span>Frame Rate (FPS):</span>
          </span>
          <strong className={state.fps >= 55 ? "text-emerald-400" : state.fps >= 30 ? "text-amber-400" : "text-rose-400"}>
            {state.fps} FPS
          </strong>
        </div>

        {/* Render Time */}
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-zinc-500" />
            <span>Filter/Sort Duration:</span>
          </span>
          <strong className="text-zinc-200">
            {state.renderTime} ms
          </strong>
        </div>

        {/* Rows Rendered */}
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-zinc-500" />
            <span>DOM Rows Rendered:</span>
          </span>
          <strong className="text-sky-400">
            {poolSize} rows
          </strong>
        </div>

        {/* DOM Node Count */}
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-zinc-500" />
            <span>Total Table DOM Nodes:</span>
          </span>
          <strong className="text-sky-400">
            {totalApproxNodes} nodes
          </strong>
        </div>

        {/* Queue Size */}
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-zinc-500" />
            <span>Paused Queue Buffer:</span>
          </span>
          <strong className={state.queueSize > 0 ? "text-amber-400 animate-pulse" : "text-zinc-400"}>
            {formatInteger(state.queueSize)} items
          </strong>
        </div>

        {/* Heap Usage */}
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-zinc-500" />
            <span>Memory Heap Usage:</span>
          </span>
          <strong className="text-zinc-200">
            {state.memoryUsage} MB
          </strong>
        </div>

        {/* Tick Counter */}
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5 text-zinc-500" />
            <span>Total Stream Ticks:</span>
          </span>
          <strong className="text-zinc-200">
            {formatInteger(state.tickCount)}
          </strong>
        </div>
      </div>

      {/* Footer Info */}
      <div className="px-3 py-1.5 bg-zinc-900/40 border-t border-zinc-800/40 text-[9px] text-zinc-600 font-bold uppercase tracking-wider text-center select-none">
        O(1) Map State Engine | ACTIVE
      </div>
    </div>
  );
};
