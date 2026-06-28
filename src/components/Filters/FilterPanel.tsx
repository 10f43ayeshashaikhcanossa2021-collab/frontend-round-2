/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { useRpa } from "../../context/RpaContext";
import { RpaStatus } from "../../types";
import { formatCurrencyCompact, formatInteger, formatPercent } from "../../utils/format";
import { Filter, Sliders, CheckSquare, Square } from "lucide-react";

export const FilterPanel: React.FC = () => {
  const { state, dispatch, addLog } = useRpa();
  const filters = state.filters;

  // Discrete dimension options
  const DEPARTMENTS = ["Finance", "HR", "Operations", "Legal", "IT", "Supply Chain", "Sales", "Customer Care"];
  const COUNTRIES = ["United States", "United Kingdom", "Germany", "Japan", "India", "Canada", "Australia", "France", "Brazil", "Singapore"];
  const INDUSTRIES = ["Banking", "Healthcare", "Energy", "Tech", "Retail", "Automotive", "Telecom", "Aerospace"];
  const MARKETS = ["North America", "Europe", "APAC", "LATAM", "Global"];
  const STATUSES: RpaStatus[] = ["Running", "Success", "Failed", "Idle", "Blocked"];

  const handleCheckboxToggle = (
    key: "departments" | "countries" | "industries" | "markets" | "status",
    value: string
  ) => {
    const list = [...(filters[key] as string[])];
    const idx = list.indexOf(value);
    
    if (idx > -1) {
      list.splice(idx, 1);
    } else {
      list.push(value);
    }
    
    dispatch({
      type: "SET_FILTERS",
      payload: { [key]: list },
    });
    addLog("action", `Toggled filter constraint: [${key} -> ${value}]`);
  };

  const handleSliderChange = (
    key: "minRevenue" | "maxRevenue" | "minEmployees" | "maxEmployees" | "minMarketShare" | "maxMarketShare",
    value: number
  ) => {
    dispatch({
      type: "SET_FILTERS",
      payload: { [key]: value },
    });
  };

  const isChecked = (key: "departments" | "countries" | "industries" | "markets" | "status", value: string) => {
    return (filters[key] as string[]).includes(value);
  };

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 shadow-2xl space-y-5">
      {/* Header section of Filters */}
      <div className="flex items-center gap-2 border-b border-zinc-800/60 pb-3">
        <Filter className="w-4 h-4 text-sky-400" />
        <span className="text-xs font-bold text-zinc-300 tracking-wider uppercase">ADVANCED DATA SUBSET FILTERING</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        
        {/* Discrete Dimensions (Checkbox Lists) */}
        
        {/* 1. Departments */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase">DEPARTMENTS</label>
          <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
            {DEPARTMENTS.map((dept) => (
              <button
                key={dept}
                onClick={() => handleCheckboxToggle("departments", dept)}
                className="w-full text-left flex items-center gap-2 py-1 px-1.5 rounded hover:bg-zinc-900 transition-colors text-xs text-zinc-300"
              >
                {isChecked("departments", dept) ? (
                  <CheckSquare className="w-3.5 h-3.5 text-sky-400" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-zinc-600" />
                )}
                <span>{dept}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 2. Countries */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase">COUNTRIES</label>
          <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
            {COUNTRIES.map((c) => (
              <button
                key={c}
                onClick={() => handleCheckboxToggle("countries", c)}
                className="w-full text-left flex items-center gap-2 py-1 px-1.5 rounded hover:bg-zinc-900 transition-colors text-xs text-zinc-300"
              >
                {isChecked("countries", c) ? (
                  <CheckSquare className="w-3.5 h-3.5 text-sky-400" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-zinc-600" />
                )}
                <span>{c}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 3. Industries */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase">INDUSTRIES</label>
          <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
            {INDUSTRIES.map((ind) => (
              <button
                key={ind}
                onClick={() => handleCheckboxToggle("industries", ind)}
                className="w-full text-left flex items-center gap-2 py-1 px-1.5 rounded hover:bg-zinc-900 transition-colors text-xs text-zinc-300"
              >
                {isChecked("industries", ind) ? (
                  <CheckSquare className="w-3.5 h-3.5 text-sky-400" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-zinc-600" />
                )}
                <span>{ind}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 4. Markets */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase">MARKET GEOGRAPHIES</label>
          <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
            {MARKETS.map((m) => (
              <button
                key={m}
                onClick={() => handleCheckboxToggle("markets", m)}
                className="w-full text-left flex items-center gap-2 py-1 px-1.5 rounded hover:bg-zinc-900 transition-colors text-xs text-zinc-300"
              >
                {isChecked("markets", m) ? (
                  <CheckSquare className="w-3.5 h-3.5 text-sky-400" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-zinc-600" />
                )}
                <span>{m}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 5. Job Status */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase">THREAD STATUS</label>
          <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
            {STATUSES.map((s) => (
              <button
                key={s}
                onClick={() => handleCheckboxToggle("status", s)}
                className="w-full text-left flex items-center gap-2 py-1 px-1.5 rounded hover:bg-zinc-900 transition-colors text-xs text-zinc-300"
              >
                {isChecked("status", s) ? (
                  <CheckSquare className="w-3.5 h-3.5 text-sky-400" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-zinc-600" />
                )}
                <span>{s}</span>
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* CONTINUOUS RANGE SLIDERS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-3 border-t border-zinc-900">
        
        {/* Sliders 1. Revenue Saved Range */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-[10px] font-bold text-zinc-500 tracking-wider uppercase">
            <span>ANNUAL REVENUE SAVED</span>
            <span className="text-sky-400 font-mono">
              {formatCurrencyCompact(filters.minRevenue)} - {formatCurrencyCompact(filters.maxRevenue)}
            </span>
          </div>
          <div className="space-y-1.5">
            <input
              type="range"
              min="0"
              max="1500000"
              step="50000"
              value={filters.minRevenue}
              onChange={(e) => handleSliderChange("minRevenue", Number(e.target.value))}
              className="w-full accent-sky-500 h-1 bg-zinc-800 rounded-lg cursor-pointer"
            />
            <input
              type="range"
              min="0"
              max="1500000"
              step="50000"
              value={filters.maxRevenue}
              onChange={(e) => handleSliderChange("maxRevenue", Number(e.target.value))}
              className="w-full accent-sky-500 h-1 bg-zinc-800 rounded-lg cursor-pointer"
            />
          </div>
        </div>

        {/* Sliders 2. Employee Count Saved Range */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-[10px] font-bold text-zinc-500 tracking-wider uppercase">
            <span>EMPLOYEES COUNT</span>
            <span className="text-sky-400 font-mono">
              {formatInteger(filters.minEmployees)} - {formatInteger(filters.maxEmployees)}
            </span>
          </div>
          <div className="space-y-1.5">
            <input
              type="range"
              min="0"
              max="50000"
              step="1000"
              value={filters.minEmployees}
              onChange={(e) => handleSliderChange("minEmployees", Number(e.target.value))}
              className="w-full accent-sky-500 h-1 bg-zinc-800 rounded-lg cursor-pointer"
            />
            <input
              type="range"
              min="0"
              max="50000"
              step="1000"
              value={filters.maxEmployees}
              onChange={(e) => handleSliderChange("maxEmployees", Number(e.target.value))}
              className="w-full accent-sky-500 h-1 bg-zinc-800 rounded-lg cursor-pointer"
            />
          </div>
        </div>

        {/* Sliders 3. Market Share Saved Range */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-[10px] font-bold text-zinc-500 tracking-wider uppercase">
            <span>MARKET SHARE %</span>
            <span className="text-sky-400 font-mono">
              {formatPercent(filters.minMarketShare)} - {formatPercent(filters.maxMarketShare)}
            </span>
          </div>
          <div className="space-y-1.5">
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={filters.minMarketShare}
              onChange={(e) => handleSliderChange("minMarketShare", Number(e.target.value))}
              className="w-full accent-sky-500 h-1 bg-zinc-800 rounded-lg cursor-pointer"
            />
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={filters.maxMarketShare}
              onChange={(e) => handleSliderChange("maxMarketShare", Number(e.target.value))}
              className="w-full accent-sky-500 h-1 bg-zinc-800 rounded-lg cursor-pointer"
            />
          </div>
        </div>

      </div>
    </div>
  );
};
