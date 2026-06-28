/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { useRpa } from "../../context/RpaContext";
import { Search, Play, Pause, Download, Sliders, Sun, Moon, Sparkles, SlidersHorizontal, RotateCcw, Monitor } from "lucide-react";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onToggleFilters: () => void;
}

interface CommandItem {
  id: string;
  category: string;
  label: string;
  shortcut?: string;
  icon: React.ComponentType<any>;
  action: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, onToggleFilters }) => {
  const { state, dispatch, togglePause, exportCsv, addToast } = useRpa();
  const [search, setSearch] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSearch("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isOpen]);

  const commands: CommandItem[] = [
    {
      id: "pause_stream",
      category: "Stream Controls",
      label: "Pause Stream updates",
      shortcut: "P",
      icon: Pause,
      action: () => {
        if (!state.paused) togglePause();
        else addToast("info", "Data stream is already paused.");
      },
    },
    {
      id: "resume_stream",
      category: "Stream Controls",
      label: "Resume Stream updates",
      shortcut: "R",
      icon: Play,
      action: () => {
        if (state.paused) togglePause();
        else addToast("info", "Data stream is already active.");
      },
    },
    {
      id: "export_csv",
      category: "Data Operations",
      label: "Export current table to CSV file",
      shortcut: "E",
      icon: Download,
      action: () => exportCsv(),
    },
    {
      id: "toggle_filters",
      category: "Dashboard Layout",
      label: "Toggle advanced Filter panel",
      shortcut: "F",
      icon: SlidersHorizontal,
      action: () => onToggleFilters(),
    },
    {
      id: "reset_filters",
      category: "Data Operations",
      label: "Reset all current filters",
      icon: RotateCcw,
      action: () => dispatch({ type: "RESET_FILTERS" }),
    },
    {
      id: "theme_dark",
      category: "Aesthetics",
      label: "Switch workspace to Dark theme",
      icon: Moon,
      action: () => dispatch({ type: "UPDATE_SETTINGS", payload: { theme: "dark" } }),
    },
    {
      id: "theme_dim",
      category: "Aesthetics",
      label: "Switch workspace to Dim twilight theme",
      icon: Sparkles,
      action: () => dispatch({ type: "UPDATE_SETTINGS", payload: { theme: "dim" } }),
    },
    {
      id: "theme_light",
      category: "Aesthetics",
      label: "Switch workspace to Light mode",
      icon: Sun,
      action: () => dispatch({ type: "UPDATE_SETTINGS", payload: { theme: "light" } }),
    },
    {
      id: "density_compact",
      category: "Data Grid Density",
      label: "Change grid layout to Compact spacing",
      icon: Sliders,
      action: () => dispatch({ type: "UPDATE_SETTINGS", payload: { density: "compact" } }),
    },
    {
      id: "density_normal",
      category: "Data Grid Density",
      label: "Change grid layout to Normal spacing",
      icon: Sliders,
      action: () => dispatch({ type: "UPDATE_SETTINGS", payload: { density: "normal" } }),
    },
    {
      id: "density_spacious",
      category: "Data Grid Density",
      label: "Change grid layout to Spacious spacing",
      icon: Sliders,
      action: () => dispatch({ type: "UPDATE_SETTINGS", payload: { density: "spacious" } }),
    },
  ];

  // Filter commands by search term
  const filteredCommands = commands.filter((cmd) => {
    const term = search.toLowerCase();
    return (
      cmd.label.toLowerCase().includes(term) ||
      cmd.category.toLowerCase().includes(term)
    );
  });

  // Handle keyboard interaction inside palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % filteredCommands.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          filteredCommands[selectedIndex].action();
          onClose();
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, selectedIndex, filteredCommands]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-start justify-center z-50 p-4 pt-20 select-none">
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl w-full max-w-lg shadow-2xl flex flex-col overflow-hidden max-h-[480px]">
        {/* Search header bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-zinc-800 bg-zinc-900/40">
          <Search className="w-4.5 h-4.5 text-sky-400" />
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Type a command or category to execute..."
            className="w-full bg-transparent border-none text-sm text-zinc-100 placeholder-zinc-500 outline-none"
          />
          <span className="text-[10px] font-bold text-zinc-500 bg-zinc-800/80 px-2 py-0.5 rounded border border-zinc-700/40">
            ESC
          </span>
        </div>

        {/* Command list results */}
        <div className="flex-1 overflow-y-auto py-2">
          {filteredCommands.length === 0 ? (
            <div className="px-4 py-8 text-center text-zinc-500 text-xs">
              No actions match the index query. Try "Stream" or "Theme".
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => {
              const Icon = cmd.icon;
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={cmd.id}
                  onClick={() => {
                    cmd.action();
                    onClose();
                  }}
                  className={`
                    flex items-center justify-between px-4 py-2.5 cursor-pointer text-xs transition-colors
                    ${isSelected ? "bg-zinc-900/85 text-sky-400" : "text-zinc-300 hover:bg-zinc-900/40"}
                  `}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className={`w-4 h-4 flex-shrink-0 ${isSelected ? "text-sky-400" : "text-zinc-500"}`} />
                    <div className="flex flex-col min-w-0">
                      <span className="font-semibold truncate">{cmd.label}</span>
                      <span className="text-[9px] text-zinc-500 truncate uppercase tracking-wider mt-0.5">
                        {cmd.category}
                      </span>
                    </div>
                  </div>

                  {cmd.shortcut && (
                    <span className="text-[9px] font-mono text-zinc-500 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                      {cmd.shortcut}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Action Help instructions footer */}
        <div className="flex items-center justify-between px-4 py-2.5 border-t border-zinc-900 bg-zinc-950 text-[10px] text-zinc-600 font-mono">
          <div className="flex items-center gap-3">
            <span>↑↓ MOVE</span>
            <span>ENTER EXECUTE</span>
          </div>
          <span>COMMAND CONSOLE CONTROLLER</span>
        </div>
      </div>
    </div>
  );
};
