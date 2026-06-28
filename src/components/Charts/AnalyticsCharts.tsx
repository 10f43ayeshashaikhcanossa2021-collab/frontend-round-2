/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from "react";
import { useRpa } from "../../context/RpaContext";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
} from "recharts";
import { formatCurrencyCompact, formatInteger, formatPercent, formatNumberCompact } from "../../utils/format";
import { BarChart3, PieChart as PieIcon, TrendingUp, Sparkles } from "lucide-react";

export const AnalyticsCharts: React.FC = () => {
  const { filteredSortedRecords } = useRpa();

  // Optimized single-pass aggregation of active records (capped at first 5000 for chart latency safety)
  const chartData = useMemo(() => {
    const dataSlice = filteredSortedRecords.slice(0, 5000);
    
    const industryMap: Record<string, { name: string; revenue: number; count: number }> = {};
    const countryMap: Record<string, { name: string; shareSum: number; count: number }> = {};
    const companyMap: Record<string, { name: string; revenue: number; employees: number }> = {};
    const revenueTrend: { time: string; revenue: number; customers: number }[] = [];

    // Setup revenue trend by slicing chronologically (last 10 items)
    const recentJobs = filteredSortedRecords.slice(0, 15).reverse();
    recentJobs.forEach((job, idx) => {
      revenueTrend.push({
        time: job.id,
        revenue: job.revenueContribution,
        customers: job.customersCount,
      });
    });

    for (let i = 0; i < dataSlice.length; i++) {
      const r = dataSlice[i];
      
      // Group by Industry
      if (!industryMap[r.industry]) {
        industryMap[r.industry] = { name: r.industry, revenue: 0, count: 0 };
      }
      industryMap[r.industry].revenue += r.revenueContribution;
      industryMap[r.industry].count++;

      // Group by Country
      if (!countryMap[r.country]) {
        countryMap[r.country] = { name: r.country, shareSum: 0, count: 0 };
      }
      countryMap[r.country].shareSum += r.marketShare;
      countryMap[r.country].count++;

      // Group by Company
      if (!companyMap[r.companyName]) {
        companyMap[r.companyName] = { name: r.companyName, revenue: 0, employees: 0 };
      }
      companyMap[r.companyName].revenue += r.revenueContribution;
      companyMap[r.companyName].employees += r.employeeCount;
    }

    // Convert groups to sorted lists
    const industryData = Object.values(industryMap).sort((a, b) => b.revenue - a.revenue).slice(0, 8);
    const countryData = Object.values(countryMap).map(c => ({
      name: c.name,
      value: Number((c.shareSum / c.count).toFixed(2)),
    })).sort((a, b) => b.value - a.value).slice(0, 6);

    const companyData = Object.values(companyMap).sort((a, b) => b.revenue - a.revenue).slice(0, 7);

    return {
      industryData,
      countryData,
      companyData,
      revenueTrend,
    };
  }, [filteredSortedRecords]);

  const COLORS = ["#0284c7", "#6366f1", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#14b8a6", "#f43f5e"];

  const CustomTooltip = ({ active, payload, label, formatter }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-zinc-950/95 border border-zinc-800 p-3 rounded-lg shadow-2xl font-mono text-xs">
          <p className="font-semibold text-zinc-300 mb-1">{label}</p>
          {payload.map((p: any, i: number) => (
            <p key={i} style={{ color: p.color }}>
              {p.name}: <span className="font-bold">{formatter ? formatter(p.value) : p.value}</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      {/* Chart 1: Real-time Revenue & Impact Trend */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col h-80 shadow-lg">
        <div className="flex items-center gap-2 border-b border-zinc-900 pb-2.5 mb-4 justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-bold text-zinc-300 tracking-wider uppercase">JOB VALUE REALIZATION CHRONOLOGY</span>
          </div>
          <span className="text-[10px] text-zinc-500 font-mono">LATEST 15 EXECUTED THREADS</span>
        </div>
        <div className="flex-1 w-full h-full min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData.revenueTrend} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.4} />
              <XAxis dataKey="time" stroke="#52525b" fontSize={9} fontClassName="font-mono" />
              <YAxis yAxisId="left" stroke="#10b981" fontSize={9} fontClassName="font-mono" tickFormatter={(v) => `$${v / 1000}K`} />
              <YAxis yAxisId="right" orientation="right" stroke="#0284c7" fontSize={9} fontClassName="font-mono" tickFormatter={(v) => `${v}`} />
              <Tooltip content={<CustomTooltip formatter={(v: number) => formatInteger(v)} />} />
              <Legend wrapperStyle={{ fontSize: 10, fontFamily: "monospace" }} />
              <Line yAxisId="left" type="monotone" dataKey="revenue" name="Rev Saved" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              <Line yAxisId="right" type="monotone" dataKey="customers" name="Cust Saved" stroke="#0284c7" strokeWidth={1.5} strokeDasharray="4 4" dot={{ r: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Top Companies by Saved Revenue */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col h-80 shadow-lg">
        <div className="flex items-center gap-2 border-b border-zinc-900 pb-2.5 mb-4 justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-bold text-zinc-300 tracking-wider uppercase">TOP CLIENT COMPANIES (REVENUE SAVED)</span>
          </div>
          <span className="text-[10px] text-zinc-500 font-mono">CAPPED TO TOP 7</span>
        </div>
        <div className="flex-1 w-full h-full min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData.companyData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.3} />
              <XAxis dataKey="name" stroke="#52525b" fontSize={9} />
              <YAxis stroke="#52525b" fontSize={9} tickFormatter={(v) => `$${v / 1000}K`} />
              <Tooltip content={<CustomTooltip formatter={(v: number) => formatCurrencyCompact(v)} />} />
              <Bar dataKey="revenue" name="Revenue Saved" fill="#6366f1" radius={[4, 4, 0, 0]}>
                {chartData.companyData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 3: Revenue Distribution by Industry */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col h-80 shadow-lg">
        <div className="flex items-center gap-2 border-b border-zinc-900 pb-2.5 mb-4 justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-bold text-zinc-300 tracking-wider uppercase">REVENUE REALIZED BY INDUSTRY</span>
          </div>
          <span className="text-[10px] text-zinc-500 font-mono">SINGLE-PASS ACCUMULATOR</span>
        </div>
        <div className="flex-1 w-full h-full min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData.industryData} layout="vertical" margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.3} />
              <XAxis type="number" stroke="#52525b" fontSize={9} tickFormatter={(v) => `$${v / 1000}K`} />
              <YAxis dataKey="name" type="category" stroke="#52525b" fontSize={9} width={75} />
              <Tooltip content={<CustomTooltip formatter={(v: number) => formatCurrencyCompact(v)} />} />
              <Bar dataKey="revenue" name="Total Revenue" fill="#10b981" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 4: Country Distribution by Avg Market Share */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col h-80 shadow-lg">
        <div className="flex items-center gap-2 border-b border-zinc-900 pb-2.5 mb-4 justify-between">
          <div className="flex items-center gap-2">
            <PieIcon className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-bold text-zinc-300 tracking-wider uppercase">MARKET SHARE BY GEOGRAPHY</span>
          </div>
          <span className="text-[10px] text-zinc-500 font-mono">AVG DOMINANCE %</span>
        </div>
        <div className="flex-1 w-full h-full min-h-0 flex items-center justify-center">
          <div className="w-1/2 h-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData.countryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {chartData.countryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip formatter={(v: number) => formatPercent(v)} />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {/* Pie Legends */}
          <div className="w-1/2 flex flex-col gap-2 pl-4">
            {chartData.countryData.map((entry, index) => (
              <div key={entry.name} className="flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="text-zinc-400 font-semibold truncate max-w-[100px]">{entry.name}</span>
                </div>
                <span className="text-zinc-200 font-bold">{formatPercent(entry.value)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
