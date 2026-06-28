/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { LayoutDashboard, Network, BarChart3, Terminal, FileText, Settings as SettingsIcon, ChevronLeft, ChevronRight, HelpCircle, Activity } from "lucide-react";

interface SidebarProps {
  activeView: string;
  onChangeView: (view: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onChangeView,
  collapsed,
  onToggleCollapse,
}) => {
  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, desc: "Live monitoring console" },
    { id: "analytics", label: "Analytics", icon: BarChart3, desc: "Aggregated metric analytics" },
    { id: "telemetry", label: "Telemetry", icon: Terminal, desc: "Log streams & latency charts" },
    { id: "reports", label: "Reports", icon: FileText, desc: "Auditing & CSV exporter" },
  ];

  return (
    <aside
      className={`
        flex flex-col border-r border-zinc-800 bg-zinc-950/90 backdrop-blur-md h-full select-none transition-all duration-300 relative
        ${collapsed ? "w-16" : "w-64"}
      `}
    >
      {/* Sidebar Header Indicator */}
      <div className={`flex items-center p-4 border-b border-zinc-800/60 ${collapsed ? "justify-center" : "justify-between"}`}>
        {!collapsed && (
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-semibold text-zinc-300 tracking-wider">CONSOLE CONTEXT</span>
          </div>
        )}
        <button
          onClick={onToggleCollapse}
          className="p-1 hover:bg-zinc-900 rounded-md text-zinc-400 hover:text-zinc-200 cursor-pointer border border-transparent hover:border-zinc-800 transition-colors"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation list */}
      <nav className="flex-1 p-3 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onChangeView(item.id)}
              className={`
                w-full flex items-center gap-3.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group relative cursor-pointer
                ${isActive
                  ? "bg-sky-500/10 text-sky-400 border border-sky-500/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60 border border-transparent"
                }
              `}
              title={collapsed ? item.label : undefined}
            >
              <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? "text-sky-400" : "text-zinc-400 group-hover:text-zinc-200 transition-colors"}`} />
              {!collapsed && (
                <div className="flex flex-col items-start leading-tight">
                  <span className="font-semibold">{item.label}</span>
                  <span className="text-[9px] text-zinc-500 group-hover:text-zinc-400">{item.desc}</span>
                </div>
              )}
              {collapsed && (
                <div className="absolute left-18 bg-zinc-950 text-zinc-200 border border-zinc-800 text-xs py-1 px-2.5 rounded shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50 whitespace-nowrap">
                  {item.label}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {/* Collapsed view settings shortcuts or footer */}
      <div className="p-3 border-t border-zinc-800/60 space-y-1">
        <button
          onClick={() => onChangeView("settings")}
          className={`
            w-full flex items-center gap-3.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group relative cursor-pointer
            ${activeView === "settings"
              ? "bg-sky-500/10 text-sky-400 border border-sky-500/20"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60 border border-transparent"
            }
          `}
          title={collapsed ? "Configuration" : undefined}
        >
          <SettingsIcon className="w-5 h-5 text-zinc-400 group-hover:text-zinc-200" />
          {!collapsed && (
            <div className="flex flex-col items-start leading-tight">
              <span className="font-semibold">Operator Config</span>
              <span className="text-[9px] text-zinc-500">System adjustments</span>
            </div>
          )}
          {collapsed && (
            <div className="absolute left-18 bg-zinc-950 text-zinc-200 border border-zinc-800 text-xs py-1 px-2.5 rounded shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50 whitespace-nowrap">
              Configuration
            </div>
          )}
        </button>

        {!collapsed && (
          <div className="p-2.5 bg-zinc-900/40 border border-zinc-800/40 rounded-lg text-[10px] text-zinc-500 font-mono mt-3">
            <div className="flex justify-between">
              <span>DB CLUSTER:</span>
              <span className="text-zinc-400 font-bold text-emerald-500">O(1) MEM</span>
            </div>
            <div className="flex justify-between">
              <span>STABILITY:</span>
              <span className="text-zinc-400 font-bold">100.0%</span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
