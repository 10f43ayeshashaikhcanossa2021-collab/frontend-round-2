/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useRef } from "react";
import { useRpa } from "../../context/RpaContext";
import { formatCurrencyCompact, formatInteger, formatPercent, formatNumberCompact } from "../../utils/format";
import { ShieldAlert, Cpu, Heart, Coins, Users, Building2, Workflow, Globe, Zap, Layers, Activity } from "lucide-react";

interface KpiCardProps {
  label: string;
  value: string | number;
  icon: React.ComponentType<any>;
  colorClass: string;
  textColorClass: string;
  sparklineData?: number[];
  subtext?: string;
}

const KpiCard: React.FC<KpiCardProps> = React.memo(({
  label,
  value,
  icon: Icon,
  colorClass,
  textColorClass,
  subtext,
}) => {
  const [pulse, setPulse] = useState(false);
  const prevValueRef = useRef(value);

  useEffect(() => {
    if (prevValueRef.current !== value) {
      setPulse(true);
      const timer = setTimeout(() => setPulse(false), 800);
      prevValueRef.current = value;
      return () => clearTimeout(timer);
    }
  }, [value]);

  return (
    <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-xl p-4 flex flex-col justify-between hover:border-zinc-700/60 hover:bg-zinc-900/30 transition-all select-none">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-zinc-400 tracking-tight">{label}</span>
        <div className={`p-1.5 rounded-lg bg-zinc-900 border border-zinc-800/80 ${textColorClass}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      
      <div className="mt-2.5">
        <span
          className={`
            text-lg font-bold tracking-tight block transition-all duration-300
            ${pulse ? "text-sky-400 scale-[1.03] drop-shadow-[0_0_8px_rgba(56,189,248,0.3)]" : "text-zinc-100"}
          `}
        >
          {value}
        </span>
        {subtext && (
          <span className="text-[10px] text-zinc-500 font-mono mt-0.5 block truncate">
            {subtext}
          </span>
        )}
      </div>
    </div>
  );
});

KpiCard.displayName = "KpiCard";

export const KpiGrid: React.FC = () => {
  const { state, totalStats } = useRpa();
  const { totalProjects, totalCompanies, activeRobots, annualRevenue, employeeCount, customerCount, averageMarketShare } = totalStats;

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 xl:grid-cols-10 gap-3">
      <KpiCard
        label="Total Projects"
        value={formatInteger(totalProjects)}
        icon={Workflow}
        colorClass="sky"
        textColorClass="text-sky-400"
        subtext="Workflows deployed"
      />
      <KpiCard
        label="Total Companies"
        value={formatInteger(totalCompanies)}
        icon={Building2}
        colorClass="indigo"
        textColorClass="text-indigo-400"
        subtext="Enterprise clients"
      />
      <KpiCard
        label="Active Robots"
        value={formatInteger(activeRobots)}
        icon={Cpu}
        colorClass="emerald"
        textColorClass="text-emerald-400"
        subtext="Executing threads"
      />
      <KpiCard
        label="Annual Savings"
        value={formatCurrencyCompact(annualRevenue)}
        icon={Coins}
        colorClass="yellow"
        textColorClass="text-amber-400"
        subtext="Estimated savings/yr"
      />
      <KpiCard
        label="Robots Deployed"
        value={formatNumberCompact(employeeCount)}
        icon={Users}
        colorClass="pink"
        textColorClass="text-pink-400"
        subtext="Active workforce"
      />
      <KpiCard
        label="Hours Saved"
        value={formatNumberCompact(customerCount)}
        icon={Heart}
        colorClass="rose"
        textColorClass="text-rose-400"
        subtext="Impacted users"
      />
      <KpiCard
        label="Avg ROI %"
        value={formatPercent(averageMarketShare)}
        icon={Globe}
        colorClass="violet"
        textColorClass="text-violet-400"
        subtext="Market dominance"
      />
      <KpiCard
        label="Throughput / sec"
        value={formatInteger(state.streamUpdatesPerSec)}
        icon={Zap}
        colorClass="teal"
        textColorClass="text-teal-400"
        subtext={`${state.tickCount} total ticks`}
      />
      <KpiCard
        label="Memory Usage"
        value={`${state.memoryUsage} MB`}
        icon={Layers}
        colorClass="orange"
        textColorClass="text-orange-400"
        subtext="Cluster heap size"
      />
      <KpiCard
        label="Rendering Rate"
        value={`${state.fps} FPS`}
        icon={Activity}
        colorClass="green"
        textColorClass="text-emerald-400"
        subtext={`${state.renderTime} ms render latency`}
      />
    </div>
  );
};
