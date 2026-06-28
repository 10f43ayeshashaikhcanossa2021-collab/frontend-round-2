/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from "react";
import { useRpa } from "../../context/RpaContext";
import { formatTime } from "../../utils/format";
import { Terminal, ShieldAlert, CheckCircle2, Info, Activity } from "lucide-react";

export const ActivityFeed: React.FC = () => {
  const { state } = useRpa();
  const { auditLogs } = state;

  // Filter logs for anomalies vs system logs
  const anomalyTimeline = useMemo(() => {
    return auditLogs.filter((log) => log.type === "anomaly").slice(0, 15);
  }, [auditLogs]);

  const operationalLogs = useMemo(() => {
    return auditLogs.filter((log) => 
      log.type === "action" || 
      log.message.includes("Activated") || 
      log.message.includes("Updated") || 
      log.message.includes("Changed") || 
      log.message.includes("Completed") || 
      log.message.includes("Added") || 
      log.message.includes("Opened")
    ).slice(0, 100);
  }, [auditLogs]);

  const renderLogIcon = (type: string) => {
    switch (type) {
      case "anomaly":
        return <ShieldAlert className="w-3.5 h-3.5 text-rose-400 animate-pulse" />;
      case "action":
        return <CheckCircle2 className="w-3.5 h-3.5 text-sky-400" />;
      case "system":
      default:
        return <Info className="w-3.5 h-3.5 text-zinc-500" />;
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
      {/* 1. Live Activity Feed (2 cols) */}
      <div className="xl:col-span-2 bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col h-80 shadow-lg">
        <div className="flex items-center gap-2 border-b border-zinc-900 pb-2.5 mb-3 justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-bold text-zinc-300 tracking-wider uppercase">LIVE ACTIVITY FEED</span>
          </div>
          <span className="text-[10px] text-zinc-500 font-mono">LIVE BUFFER: {operationalLogs.length} EVENTS</span>
        </div>
        
        <div className="flex-1 overflow-y-auto font-mono text-[11px] space-y-2 pr-1 select-text">
          {operationalLogs.length === 0 ? (
            <div className="h-full flex items-center justify-center text-zinc-600">
              No activity feeds captured. Waiting for stream updates...
            </div>
          ) : (
            operationalLogs.map((log) => (
              <div
                key={log.id}
                className={`
                  flex items-start gap-2.5 py-1 px-2 rounded transition-colors hover:bg-zinc-900/40
                  ${log.type === "anomaly" ? "bg-rose-950/20 border-l-2 border-rose-600 text-rose-200" : "text-zinc-400"}
                `}
              >
                <span className="text-zinc-600 flex-shrink-0">
                  [{log.timestamp.toLocaleTimeString()}]
                </span>
                <span className="flex-shrink-0 mt-0.5">{renderLogIcon(log.type)}</span>
                <span className="flex-1 leading-normal truncate-2-lines">{log.message}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 2. Anomaly Timeline (1 col) */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col h-80 shadow-lg">
        <div className="flex items-center gap-2 border-b border-zinc-900 pb-2.5 mb-3 justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-rose-500" />
            <span className="text-xs font-bold text-zinc-300 tracking-wider uppercase">ANOMALY TIMELINE</span>
          </div>
          <span className="text-[10px] text-zinc-500 font-mono bg-rose-950/30 text-rose-400 px-1.5 rounded">ALARM</span>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {anomalyTimeline.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-zinc-600 text-center px-4 gap-1.5">
              <CheckCircle2 className="w-6 h-6 text-emerald-500" />
              <p className="text-xs font-semibold text-zinc-400">All Nodes Stable</p>
              <p className="text-[10px]">No active critical exception flags in heap buffer.</p>
            </div>
          ) : (
            anomalyTimeline.map((item, index) => (
              <div key={item.id} className="relative pl-4 border-l border-zinc-800 pb-1 last:pb-0">
                {/* Timeline node circle */}
                <div className="absolute -left-[4.5px] top-1.5 w-2.5 h-2.5 rounded-full bg-rose-500 border border-zinc-950 shadow-[0_0_8px_rgba(239,68,68,0.5)] animate-pulse" />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-zinc-500">
                    {item.timestamp.toTimeString().split(" ")[0]}
                  </span>
                  <span className="text-[9px] font-bold text-rose-400 bg-rose-950/40 border border-rose-900/50 px-1 rounded uppercase">CRITICAL</span>
                </div>
                <p className="text-xs font-medium text-zinc-200 mt-0.5 leading-normal truncate-2-lines">{item.message}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
