/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useRpa } from "../../context/RpaContext";
import { formatFullDateTime } from "../../utils/format";
import { Activity, ShieldAlert, Cpu, Settings, Play, Pause, RefreshCw, Sun, Moon, Sparkles, User } from "lucide-react";

interface HeaderProps {
  onOpenSettings: () => void;
  onOpenCommandPalette: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenSettings, onOpenCommandPalette }) => {
  const { state, togglePause, dispatch } = useRpa();
  const { theme, performanceMode } = state.settings;
  const [currentTime, setCurrentTime] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleThemeChange = () => {
    const nextTheme = theme === "dark" ? "dim" : theme === "dim" ? "light" : "dark";
    dispatch({ type: "UPDATE_SETTINGS", payload: { theme: nextTheme } });
    
    // Set theme class on body
    const root = document.documentElement;
    root.classList.remove("dark", "theme-dim", "theme-light");
    if (nextTheme === "dark") root.classList.add("dark");
    else if (nextTheme === "dim") root.classList.add("theme-dim");
    else root.classList.add("theme-light");
  };

  return (
    <header className="flex items-center justify-between px-6 py-3 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-40">
      {/* Brand Logo & Title */}
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-tr from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/10">
          <Cpu className="w-5 h-5" />
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-semibold text-zinc-100 tracking-tight">O(1) RPA STREAM-GRID</h1>
            <span className="bg-sky-500/10 text-sky-400 text-[9px] font-bold px-1.5 py-0.5 rounded border border-sky-500/20">ENTERPRISE</span>
          </div>
          <span className="text-[10px] text-zinc-500 font-mono tracking-wider">ROBOTIC PROCESS AUTOMATION ENGINE</span>
        </div>
      </div>

      {/* Realtime Stream telemetry */}
      <div className="hidden md:flex items-center gap-6">
        {/* Stream Status indicator */}
        <div className="flex items-center gap-3 bg-zinc-900/60 border border-zinc-800/80 px-3 py-1.5 rounded-lg">
          <div className="relative flex h-2 w-2">
            {!state.paused ? (
              <>
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
              </>
            ) : (
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
            )}
          </div>
          <div className="flex flex-col text-[11px] leading-tight">
            <span className="text-zinc-400 font-medium">
              {!state.paused ? "STREAMING LIVE" : "STREAM QUEUED"}
            </span>
            <span className="text-[9px] text-zinc-500 font-mono">
              {!state.paused ? `${state.streamUpdatesPerSec} updates / sec` : "Paused - Buffer Active"}
            </span>
          </div>
        </div>

        {/* Dynamic Frame Rate Indicator */}
        <div className="flex items-center gap-1.5 font-mono text-xs text-zinc-500">
          <Activity className="w-4 h-4 text-zinc-500" />
          <span>FPS: <strong className={state.fps >= 55 ? "text-emerald-400" : "text-amber-400"}>{state.fps}</strong></span>
        </div>

        {/* Memory Consumption Indicator */}
        <div className="flex items-center gap-1.5 font-mono text-xs text-zinc-500">
          <Cpu className="w-4 h-4 text-zinc-500" />
          <span>MEM: <strong className="text-zinc-300">{state.memoryUsage} MB</strong></span>
        </div>

        {/* Current Operator Clock */}
        <div className="text-right font-mono text-[11px] text-zinc-500 hidden lg:block">
          <div>OPERATOR TIMESTAMP (UTC)</div>
          <div className="text-zinc-300">{currentTime.toUTCString().substring(17, 25)}</div>
        </div>
      </div>

      {/* Control Actions */}
      <div className="flex items-center gap-3">
        {/* Quick Pause/Resume buttons */}
        <button
          onClick={togglePause}
          className={`
            flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all
            ${!state.paused
              ? "bg-amber-950/50 hover:bg-amber-900/40 text-amber-300 border border-amber-800/40"
              : "bg-emerald-950/60 hover:bg-emerald-900/50 text-emerald-300 border border-emerald-800/50"
            }
          `}
          title={!state.paused ? "Pause real-time RPA stream" : "Resume stream and flush updates"}
        >
          {!state.paused ? (
            <>
              <Pause className="w-3.5 h-3.5" />
              <span>PAUSE</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" />
              <span>RESUME</span>
            </>
          )}
        </button>

        {/* Shortcut hint button */}
        <button
          onClick={onOpenCommandPalette}
          className="hidden sm:flex items-center gap-1.5 px-2 py-1.5 bg-zinc-900 hover:bg-zinc-800/80 text-zinc-400 hover:text-zinc-200 border border-zinc-800 rounded-lg text-xs font-mono transition-colors"
          title="Open Command Palette (⌘K)"
        >
          <span>⌘K</span>
        </button>

        {/* Theme Toggler */}
        <button
          onClick={handleThemeChange}
          className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-200 transition-colors"
          title={`Cycle theme: ${theme === "dark" ? "Dim" : theme === "dim" ? "Light" : "Dark"}`}
        >
          {theme === "dark" ? (
            <Moon className="w-4 h-4 text-indigo-400" />
          ) : theme === "dim" ? (
            <Sparkles className="w-4 h-4 text-amber-400" />
          ) : (
            <Sun className="w-4 h-4 text-sky-500" />
          )}
        </button>

        {/* Operator Controls Button */}
        <button
          onClick={onOpenSettings}
          className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-200 transition-colors"
          title="Operator Configuration"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Profile Avatar / Operator */}
        <div className="flex items-center gap-2 pl-2 border-l border-zinc-800">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold border border-zinc-800 cursor-pointer shadow-md shadow-black/40 hover:opacity-95">
            <User className="w-4 h-4" />
          </div>
        </div>
      </div>
    </header>
  );
};
