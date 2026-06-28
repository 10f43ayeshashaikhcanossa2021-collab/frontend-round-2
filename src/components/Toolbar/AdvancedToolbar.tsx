/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { useRpa } from "../../context/RpaContext";
import { Search, Download, Pause, Play, RefreshCw, SlidersHorizontal, Eye, Maximize2, Minimize2, RotateCcw } from "lucide-react";

interface AdvancedToolbarProps {
  onToggleFilters: () => void;
  showFilters: boolean;
  onRefresh: () => void;
  onOpenCommandPalette: () => void;
}

export const AdvancedToolbar: React.FC<AdvancedToolbarProps> = ({
  onToggleFilters,
  showFilters,
  onRefresh,
  onOpenCommandPalette,
}) => {
  const { state, dispatch, togglePause, exportCsv } = useRpa();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showColDropdown, setShowColDropdown] = useState(false);
  const colMenuRef = useRef<HTMLDivElement>(null);

  // Close column dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (showColDropdown && colMenuRef.current && !colMenuRef.current.contains(e.target as Node)) {
        setShowColDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showColDropdown]);

  // Handle Fullscreen toggle
  const handleFullscreenToggle = () => {
    const doc = document as any;
    const docEl = document.documentElement as any;

    if (!isFullscreen) {
      if (docEl.requestFullscreen) {
        docEl.requestFullscreen().catch(() => {
          // Fallback if iframe sandbox prevents native fullscreen
          toggleLocalFullscreen();
        });
      } else {
        toggleLocalFullscreen();
      }
      setIsFullscreen(true);
    } else {
      if (doc.exitFullscreen) {
        doc.exitFullscreen().catch(() => {
          toggleLocalFullscreen();
        });
      } else {
        toggleLocalFullscreen();
      }
      setIsFullscreen(false);
    }
  };

  const toggleLocalFullscreen = () => {
    const root = document.getElementById("root");
    if (root) {
      root.classList.toggle("local-fullscreen-mode");
    }
  };

  const handleDensityChange = (density: "compact" | "normal" | "spacious") => {
    dispatch({
      type: "UPDATE_SETTINGS",
      payload: { density },
    });
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: "SET_SEARCH", payload: e.target.value });
  };

  const handleToggleColumn = (colId: string) => {
    const currentVis = { ...state.settings.columnVisibility };
    currentVis[colId as any] = !currentVis[colId as any];
    dispatch({
      type: "UPDATE_SETTINGS",
      payload: { columnVisibility: currentVis },
    });
  };

  const hasActiveFilters = () => {
    const f = state.filters;
    return (
      f.departments.length > 0 ||
      f.countries.length > 0 ||
      f.industries.length > 0 ||
      f.markets.length > 0 ||
      f.companies.length > 0 ||
      f.status.length > 0 ||
      f.minRevenue > 0 ||
      f.maxRevenue < 1500000 ||
      f.minEmployees > 0 ||
      f.maxEmployees < 50000 ||
      f.minMarketShare > 0 ||
      f.maxMarketShare < 100
    );
  };

  const columnLabels: Record<string, string> = {
    id: "Job ID",
    status: "Status Badge",
    robotName: "Robot Name",
    projectName: "Project Workflow",
    companyName: "Company Name",
    department: "Department",
    country: "Country",
    industry: "Industry",
    revenueContribution: "Revenue Saved",
    employeeCount: "Employee Count",
    marketShare: "Market Share",
    customersCount: "Customers Impacted",
    duration: "Duration Seconds",
    lastUpdated: "Last Updated Time",
    anomaly: "Anomaly Trigger",
  };

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 flex flex-col md:flex-row items-center justify-between gap-3 shadow-xl">
      {/* Search Input Box */}
      <div className="relative w-full md:w-96 flex items-center">
        <Search className="absolute left-3 w-4 h-4 text-zinc-500" />
        <input
          type="text"
          value={state.searchQuery}
          onChange={handleSearchChange}
          placeholder="Global fuzzy token search across all nodes..."
          className="w-full bg-zinc-900 border border-zinc-800 focus:border-sky-500 hover:border-zinc-700/80 rounded-lg pl-9 pr-4 py-1.5 text-xs text-zinc-200 outline-none transition-all placeholder-zinc-500 font-medium"
        />
        {state.searchQuery && (
          <button
            onClick={() => dispatch({ type: "SET_SEARCH", payload: "" })}
            className="absolute right-3 text-xs text-zinc-500 hover:text-zinc-300 font-bold"
          >
            Clear
          </button>
        )}
      </div>

      {/* Toolbar controls */}
      <div className="flex items-center flex-wrap gap-2.5 justify-end w-full md:w-auto select-none">
        
        {/* Toggle Filters panel button */}
        <button
          onClick={onToggleFilters}
          className={`
            flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border transition-all
            ${showFilters || hasActiveFilters()
              ? "bg-sky-500/10 text-sky-400 border-sky-500/30"
              : "bg-zinc-900 text-zinc-300 border-zinc-800 hover:bg-zinc-800 hover:text-zinc-100"
            }
          `}
          title="Toggle search filters and range selectors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>FILTERS</span>
          {hasActiveFilters() && (
            <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />
          )}
        </button>

        {/* Reset active filters button */}
        {hasActiveFilters() && (
          <button
            onClick={() => dispatch({ type: "RESET_FILTERS" })}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-950/20 text-rose-400 border border-rose-900/30 hover:bg-rose-900/20 cursor-pointer transition-all"
            title="Reset all range sliders and checkbox selections"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>RESET</span>
          </button>
        )}

        {/* Custom CSV Exporter */}
        <button
          onClick={exportCsv}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 text-zinc-300 border border-zinc-800 hover:bg-zinc-800 hover:text-zinc-100 rounded-lg text-xs font-semibold cursor-pointer transition-all"
          title="Export current filtered data to local CSV"
        >
          <Download className="w-3.5 h-3.5" />
          <span>EXPORT CSV</span>
        </button>

        {/* Refresh core database button */}
        <button
          onClick={onRefresh}
          className="p-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-800 rounded-lg cursor-pointer transition-all"
          title="Regenerate full 100,000 baseline descriptors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>

        {/* Density Selector */}
        <div className="bg-zinc-900/60 border border-zinc-800 p-0.5 rounded-lg flex items-center">
          {(["compact", "normal", "spacious"] as const).map((d) => (
            <button
              key={d}
              onClick={() => handleDensityChange(d)}
              className={`
                px-2.5 py-1 rounded text-[10px] font-bold tracking-wide uppercase transition-all cursor-pointer
                ${state.settings.density === d
                  ? "bg-zinc-800 text-sky-400 shadow-sm"
                  : "text-zinc-500 hover:text-zinc-300"
                }
              `}
            >
              {d.substring(0, 3)}
            </button>
          ))}
        </div>

        {/* Column visibility drop toggler */}
        <div className="relative" ref={colMenuRef}>
          <button
            onClick={() => setShowColDropdown(!showColDropdown)}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs font-semibold hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer transition-all
              ${showColDropdown ? "text-sky-400 border-sky-500/20 bg-zinc-800" : "text-zinc-300"}
            `}
            title="Toggle grid column visibility"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>COLUMNS</span>
          </button>

          {showColDropdown && (
            <div className="absolute right-0 top-9 w-52 bg-zinc-950 border border-zinc-800 rounded-lg shadow-xl p-2 z-50 max-h-80 overflow-y-auto">
              <div className="text-[10px] text-zinc-500 font-bold mb-1.5 px-2">TOGGLE VISIBILITY</div>
              {Object.keys(columnLabels).map((colId) => (
                <label
                  key={colId}
                  className="flex items-center gap-2 px-2 py-1 hover:bg-zinc-900 rounded text-xs text-zinc-300 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={state.settings.columnVisibility[colId as any] !== false}
                    onChange={() => handleToggleColumn(colId)}
                    className="rounded border-zinc-800 text-sky-500 focus:ring-0"
                  />
                  <span>{columnLabels[colId]}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Fullscreen view */}
        <button
          onClick={handleFullscreenToggle}
          className="p-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-800 rounded-lg cursor-pointer transition-all"
          title={isFullscreen ? "Minimize view" : "Maximize fullscreen dashboard"}
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>

      </div>
    </div>
  );
};
