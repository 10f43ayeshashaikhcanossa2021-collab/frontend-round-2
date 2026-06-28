/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from "react";
import { RpaProvider, useRpa } from "./context/RpaContext";
import { RpaRecord } from "./types";
import { Header } from "./components/Layout/Header";
import { Sidebar } from "./components/Layout/Sidebar";
import { KpiGrid } from "./components/KPIs/KpiGrid";
import { AdvancedToolbar } from "./components/Toolbar/AdvancedToolbar";
import { FilterPanel } from "./components/Filters/FilterPanel";
import { VirtualTable } from "./components/Table/VirtualTable";
import { AnalyticsCharts } from "./components/Charts/AnalyticsCharts";
import { ActivityFeed } from "./components/Dashboard/ActivityFeed";
import { ToastContainer } from "./components/Notifications/ToastContainer";
import { PerformanceWidget } from "./components/Developer/PerformanceWidget";
import { ProjectInspector } from "./components/Inspector/ProjectInspector";
import { SettingsModal } from "./components/Modals/SettingsModal";
import { CommandPalette } from "./components/Modals/CommandPalette";
import { generateBaseRecords } from "./services/RpaStreamService";
import { formatInteger, formatFullDateTime } from "./utils/format";
import { Terminal, ShieldCheck, Activity, AlertTriangle, Play, Pause, Database, Download } from "lucide-react";

function MainDashboardContent() {
  const { state, dispatch, togglePause, exportCsv, masterRecords, addToast, addLog } = useRpa();
  const [activeView, setActiveView] = useState("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      const saved = localStorage.getItem("rpa_sidebar_collapsed");
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });
  const [showFilters, setShowFilters] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCmdPaletteOpen, setIsCmdPaletteOpen] = useState(false);

  const [inspectedProject, setInspectedProject] = useState<RpaRecord | null>(null);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);

  const handleRowInspect = useCallback((record: RpaRecord) => {
    setInspectedProject({ ...record });
    setIsInspectorOpen(true);
    addLog("action", "Inspector Opened");
  }, [addLog]);

  // Bind global keyboard shortcuts
  useEffect(() => {
    const handleShortcuts = (e: KeyboardEvent) => {
      // Ignore shortcuts if writing in an input/textarea
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA")) {
        return;
      }

      // Command palette trigger (⌘K or Ctrl+K)
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsCmdPaletteOpen(true);
      }

      // Pause/Resume (P / R keys)
      if (e.key === "p" || e.key === "P") {
        e.preventDefault();
        if (!state.paused) togglePause();
      }
      if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        if (state.paused) togglePause();
      }

      // Export CSV (E key)
      if (e.key === "e" || e.key === "E") {
        e.preventDefault();
        exportCsv();
      }

      // Toggle filters panel (F key)
      if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        setShowFilters(!showFilters);
      }
    };

    window.addEventListener("keydown", handleShortcuts);
    return () => window.removeEventListener("keydown", handleShortcuts);
  }, [state.paused, showFilters]);

  // Sync document root classes with current theme settings on load/change
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("dark", "theme-dim", "theme-light");
    if (state.settings.theme === "dark") root.classList.add("dark");
    else if (state.settings.theme === "dim") root.classList.add("theme-dim");
    else root.classList.add("theme-light");
  }, [state.settings.theme]);

  // Handle refresh/regeneration of data baseline
  const handleRegenerateBaseline = () => {
    addLog("system", "Regenerating base robotic process indices...");
    
    // Regenerate base records
    const nextBase = generateBaseRecords(100000);
    // Overwrite the mutable master records array in-place
    masterRecords.length = 0;
    masterRecords.push(...nextBase);
    
    // Trigger tick change to notify context
    dispatch({
      type: "SET_METRICS",
      payload: { tickCount: state.tickCount + 1 },
    });
    
    addToast("success", "Successfully re-seeded 100,000 baseline robotic transaction records.");
    addLog("system", "Master RPA dataset re-seeded with refreshed execution streams.");
  };

  const renderActiveWorkspace = () => {
    switch (activeView) {
      case "analytics":
        return (
          <div className="space-y-4 animate-fade-in">
            {/* Top KPIs overview */}
            <KpiGrid />
            {/* Analytics Recharts Grid */}
            <AnalyticsCharts />
          </div>
        );

      case "telemetry":
        return (
          <div className="space-y-4 animate-fade-in">
            <KpiGrid />
            {/* Extended logs & timelines */}
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 shadow-xl">
              <div className="flex items-center gap-2 border-b border-zinc-900 pb-3 mb-4 justify-between">
                <div className="flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-sky-400" />
                  <span className="text-sm font-bold text-zinc-200 tracking-wider">EXPANDED ROBOT TELEMETRY STREAM</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400"></span>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500 font-bold uppercase">LIVE CLUSTER FEED</span>
                </div>
              </div>
              <ActivityFeed />
            </div>
          </div>
        );

      case "reports":
        return (
          <div className="space-y-4 animate-fade-in">
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 shadow-xl space-y-4">
              <div className="border-b border-zinc-900 pb-3.5 flex items-center justify-between">
                <div className="flex flex-col">
                  <h2 className="text-sm font-bold text-zinc-200 tracking-wider">ENTERPRISE AUDITING & REPORT MANAGER</h2>
                  <span className="text-[10px] text-zinc-500 mt-0.5">Generate, audit, and audit-trail operational logs.</span>
                </div>
                <button
                  onClick={exportCsv}
                  className="flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-zinc-950 text-xs font-bold rounded-lg transition-all shadow-lg cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Generate Consolidated CSV Report
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-zinc-900/40 p-4 rounded-xl border border-zinc-900">
                  <span className="text-[10px] font-bold text-zinc-500 block uppercase">TOTAL EXPORT CAPACITY</span>
                  <span className="text-lg font-bold text-zinc-100 block mt-1">100,000 Records</span>
                  <p className="text-[10px] text-zinc-500 mt-1 leading-normal">
                    CSV extraction covers full heap storage indices including error logs, duration tallies, and client IDs.
                  </p>
                </div>
                <div className="bg-zinc-900/40 p-4 rounded-xl border border-zinc-900">
                  <span className="text-[10px] font-bold text-zinc-500 block uppercase">AUDITED EVENTS</span>
                  <span className="text-lg font-bold text-zinc-100 block mt-1">{state.auditLogs.length} Events Logged</span>
                  <p className="text-[10px] text-zinc-500 mt-1 leading-normal">
                    Captures all manual controls, filtering parameters, and system anomalies in chronological detail.
                  </p>
                </div>
                <div className="bg-zinc-900/40 p-4 rounded-xl border border-zinc-900">
                  <span className="text-[10px] font-bold text-zinc-500 block uppercase">ANOMALY EXCEPTION RATIO</span>
                  <span className="text-lg font-bold text-rose-400 block mt-1">
                    {formatInteger(state.auditLogs.filter(l => l.type === "anomaly").length)} Flags
                  </span>
                  <p className="text-[10px] text-zinc-500 mt-1 leading-normal">
                    Identifies critical timeout alerts, host network anomalies, and memory saturation events.
                  </p>
                </div>
              </div>

              <div className="bg-zinc-900/20 rounded-xl p-4 border border-zinc-900 font-mono text-xs text-zinc-400 space-y-1">
                <div className="text-[10px] font-bold text-zinc-500 mb-1">SYSTEM SYSTEM INFO:</div>
                <div>HOST ADDRESS: {typeof window !== "undefined" ? window.location.hostname : "localhost"}</div>
                <div>PORT TARGET: 3000</div>
                <div>SECURE CRYPTO CHANNEL: ACTIVE</div>
                <div>DESCRIPTORS RESOLUTION: O(1) MAP INDICES</div>
              </div>
            </div>
          </div>
        );

      case "settings":
        return (
          <div className="space-y-4 animate-fade-in">
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 shadow-xl space-y-5">
              <div className="border-b border-zinc-900 pb-3">
                <h2 className="text-sm font-bold text-zinc-200 tracking-wider">OPERATOR WORKSPACE CONFIGURATION</h2>
                <span className="text-[10px] text-zinc-500">Fine tune rendering engines, row caches, and parameters.</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-zinc-900/20 p-5 rounded-xl border border-zinc-900/60 space-y-4">
                  <h3 className="text-xs font-bold text-zinc-400 tracking-wider">RENDERING PARAMETERS</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-zinc-300">High-Performance Mode:</span>
                      <button
                        onClick={() => dispatch({ type: "UPDATE_SETTINGS", payload: { performanceMode: !state.settings.performanceMode } })}
                        className={`w-10 h-5.5 rounded-full p-1 transition-colors relative cursor-pointer ${state.settings.performanceMode ? "bg-emerald-500" : "bg-zinc-800"}`}
                      >
                        <span className={`w-3.5 h-3.5 rounded-full bg-white block shadow transform transition-transform ${state.settings.performanceMode ? "translate-x-4.5" : "translate-x-0"}`} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-zinc-300">Subtle Transitions & Highlights:</span>
                      <button
                        onClick={() => dispatch({ type: "UPDATE_SETTINGS", payload: { animationEnabled: !state.settings.animationEnabled } })}
                        className={`w-10 h-5.5 rounded-full p-1 transition-colors relative cursor-pointer ${state.settings.animationEnabled ? "bg-sky-500" : "bg-zinc-800"}`}
                      >
                        <span className={`w-3.5 h-3.5 rounded-full bg-white block shadow transform transition-transform ${state.settings.animationEnabled ? "translate-x-4.5" : "translate-x-0"}`} />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="bg-zinc-900/20 p-5 rounded-xl border border-zinc-900/60 space-y-4">
                  <h3 className="text-xs font-bold text-zinc-400 tracking-wider">GRID ROW BUFFER</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-zinc-300">
                      <span>Overscan Cache Limit:</span>
                      <span className="text-sky-400 font-bold font-mono">{state.settings.virtualizationOverscan} ROWS</span>
                    </div>
                    <input
                      type="range"
                      min="3"
                      max="60"
                      value={state.settings.virtualizationOverscan}
                      onChange={(e) => dispatch({ type: "UPDATE_SETTINGS", payload: { virtualizationOverscan: Number(e.target.value) } })}
                      className="w-full accent-sky-500 h-1 bg-zinc-800 rounded-lg cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-zinc-900 pt-4 flex justify-end gap-3">
                <button
                  onClick={() => {
                    localStorage.removeItem("rpa_settings");
                    window.location.reload();
                  }}
                  className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-bold rounded-lg border border-zinc-800 cursor-pointer transition-all"
                >
                  Reset Defaults
                </button>
              </div>
            </div>
          </div>
        );

      case "dashboard":
      default:
        return (
          <div className="space-y-4 flex-1 flex flex-col min-h-0 animate-fade-in">
            {/* Advanced Filters section, expands below Toolbar */}
            {showFilters && <FilterPanel />}

            {/* Main Interactive Table Grid Component */}
            <div className="flex-1 min-h-[460px] h-[580px]">
              <VirtualTable onRowInspect={handleRowInspect} />
            </div>

            {/* Visual Charts section summarizing Telemetry */}
            <AnalyticsCharts />

            {/* Collapsed Activity Event Feed */}
            <ActivityFeed />
          </div>
        );
    }
  };

  return (
    <div className={`flex flex-col h-screen overflow-hidden ${state.settings.theme === "light" ? "bg-zinc-100 text-zinc-900" : state.settings.theme === "dim" ? "bg-zinc-950 text-zinc-100" : "bg-zinc-950 text-zinc-100"}`}>
      
      {/* Dynamic Header */}
      <Header
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenCommandPalette={() => setIsCmdPaletteOpen(true)}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* Collapsible sidebar */}
        <Sidebar
          activeView={activeView}
          onChangeView={setActiveView}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => {
            const nextVal = !sidebarCollapsed;
            setSidebarCollapsed(nextVal);
            try {
              localStorage.setItem("rpa_sidebar_collapsed", JSON.stringify(nextVal));
            } catch (e) {}
          }}
        />

        {/* Primary View Container */}
        <main className="flex-1 overflow-y-auto p-5 space-y-4 flex flex-col min-h-0">
          
          {/* Subheader controls (Only in primary view tab) */}
          {activeView === "dashboard" && (
            <div className="flex flex-col gap-4">
              {/* KPI grid cards section */}
              <KpiGrid />

              {/* Inline Toolbar */}
              <AdvancedToolbar
                onToggleFilters={() => setShowFilters(!showFilters)}
                showFilters={showFilters}
                onRefresh={handleRegenerateBaseline}
                onOpenCommandPalette={() => setIsCmdPaletteOpen(true)}
              />
            </div>
          )}

          {/* Core dynamic workspace */}
          {renderActiveWorkspace()}
        </main>
      </div>

      {/* Slide-in toast alerts notifications layer */}
      <ToastContainer />

      {/* Developer Performance Overlay Widget */}
      <PerformanceWidget />

      {/* Slide-over Project Details Inspector Panel */}
      <ProjectInspector
        isOpen={isInspectorOpen}
        project={inspectedProject}
        onClose={() => setIsInspectorOpen(false)}
        addToast={addToast}
        addLog={addLog}
      />

      {/* Operators Settings configuration modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* Operator Command center input prompt */}
      <CommandPalette
        isOpen={isCmdPaletteOpen}
        onClose={() => setIsCmdPaletteOpen(false)}
        onToggleFilters={() => setShowFilters(!showFilters)}
      />
    </div>
  );
}

export default function App() {
  return (
    <RpaProvider>
      <MainDashboardContent />
    </RpaProvider>
  );
}
