/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { useRpa } from "../../context/RpaContext";
import { X, Sliders, ShieldCheck, Eye, EyeOff, Info, RefreshCw } from "lucide-react";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { state, dispatch, addToast } = useRpa();
  const { settings } = state;

  if (!isOpen) return null;

  const handleToggleSetting = (key: "animationEnabled" | "performanceMode" | "compactMode") => {
    dispatch({
      type: "UPDATE_SETTINGS",
      payload: { [key]: !settings[key] },
    });
    addToast("info", `Performance preference updated: [${key} -> ${!settings[key]}]`);
  };

  const handleOverscanChange = (value: number) => {
    const nextVal = Math.min(100, Math.max(1, value));
    dispatch({
      type: "UPDATE_SETTINGS",
      payload: { virtualizationOverscan: nextVal },
    });
  };

  const handleRestoreDefaults = () => {
    localStorage.removeItem("rpa_settings");
    dispatch({
      type: "UPDATE_SETTINGS",
      payload: {
        theme: "dark",
        animationEnabled: true,
        performanceMode: false,
        compactMode: false,
        virtualizationOverscan: 15,
        density: "normal",
        columnVisibility: {
          id: true,
          robotName: true,
          projectName: true,
          companyName: true,
          department: true,
          country: true,
          industry: true,
          market: false,
          status: true,
          revenueContribution: true,
          employeeCount: true,
          marketShare: true,
          customersCount: false,
          duration: true,
          lastUpdated: true,
          anomaly: true,
        },
      },
    });
    addToast("success", "Restored all monitoring workspace preferences to factory defaults.");
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 select-none animate-fade-in">
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Sliders className="w-4.5 h-4.5 text-sky-400" />
            <span className="text-sm font-bold text-zinc-100 uppercase tracking-wider">WORKSPACE CONFIGURATION</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-zinc-900 rounded-lg text-zinc-500 hover:text-zinc-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-6 overflow-y-auto max-h-[75vh]">
          {/* Section 1: Performance Engines */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">HYPER-RENDERING ENGINE</h3>
            </div>
            
            <div className="space-y-4 pt-1 bg-zinc-900/40 border border-zinc-900 rounded-xl p-4">
              {/* Performance mode */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-semibold text-zinc-200">System High Performance Mode</span>
                  <p className="text-[10px] text-zinc-500 leading-normal">
                    Disables non-essential state computations and dampens grid highlights to maximize DOM rendering speeds under ultra-dense queues.
                  </p>
                </div>
                <button
                  onClick={() => handleToggleSetting("performanceMode")}
                  className={`
                    w-10 h-5.5 rounded-full p-1 transition-colors relative cursor-pointer
                    ${settings.performanceMode ? "bg-emerald-500" : "bg-zinc-800"}
                  `}
                >
                  <span
                    className={`
                      w-3.5 h-3.5 rounded-full bg-white block shadow-md transform transition-transform duration-200
                      ${settings.performanceMode ? "translate-x-4.5" : "translate-x-0"}
                    `}
                  />
                </button>
              </div>

              {/* CSS transitions */}
              <div className="flex items-start justify-between gap-4 border-t border-zinc-800/60 pt-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-semibold text-zinc-200">Enable Transitions & Glow Effects</span>
                  <p className="text-[10px] text-zinc-500 leading-normal">
                    Permits CSS fade-out triggers and gradient text transformations when cells update on-screen. Disabling saves GPU execution cycles.
                  </p>
                </div>
                <button
                  onClick={() => handleToggleSetting("animationEnabled")}
                  className={`
                    w-10 h-5.5 rounded-full p-1 transition-colors relative cursor-pointer
                    ${settings.animationEnabled ? "bg-sky-500" : "bg-zinc-800"}
                  `}
                >
                  <span
                    className={`
                      w-3.5 h-3.5 rounded-full bg-white block shadow-md transform transition-transform duration-200
                      ${settings.animationEnabled ? "translate-x-4.5" : "translate-x-0"}
                    `}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Section 2: Virtualization Settings */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">CUSTOM ROW BUFFER (OVERSCAN)</h3>
            <div className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-zinc-300 font-mono">
                <span>VIRTUAL OVERSCAN ROW SHADOW:</span>
                <span className="text-sky-400 font-bold">{settings.virtualizationOverscan} ROWS</span>
              </div>
              <p className="text-[10px] text-zinc-500 leading-normal">
                Determines how many extra rows are cached above and below the visible viewport to eliminate visual tearing during ultra-high velocity scrolling.
              </p>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="3"
                  max="60"
                  step="1"
                  value={settings.virtualizationOverscan}
                  onChange={(e) => handleOverscanChange(Number(e.target.value))}
                  className="w-full accent-sky-500 h-1 bg-zinc-800 rounded-lg cursor-pointer"
                />
                <input
                  type="number"
                  min="3"
                  max="60"
                  value={settings.virtualizationOverscan}
                  onChange={(e) => handleOverscanChange(Number(e.target.value))}
                  className="w-14 bg-zinc-950 border border-zinc-800 focus:border-sky-500 rounded px-1.5 py-0.5 text-xs text-center text-zinc-200 outline-none font-mono"
                />
              </div>
            </div>
          </div>

          {/* Technical workspace notice */}
          <div className="bg-sky-950/20 border border-sky-900/30 p-4 rounded-xl flex items-start gap-3 text-[11px] text-sky-300">
            <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-sky-400" />
            <p className="leading-normal font-medium">
              These operational directives are synchronized with local browser cache memory. All parameters persist dynamically between active console boots and stream reconnects.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-4 border-t border-zinc-800 bg-zinc-900/40 flex items-center justify-between">
          <button
            onClick={handleRestoreDefaults}
            className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-zinc-200 hover:underline cursor-pointer transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Restore Factory Defaults
          </button>
          
          <button
            onClick={onClose}
            className="px-4 py-2 bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-bold rounded-lg cursor-pointer transition-all shadow-md"
          >
            CONFIRM PARAMETERS
          </button>
        </div>
      </div>
    </div>
  );
};
