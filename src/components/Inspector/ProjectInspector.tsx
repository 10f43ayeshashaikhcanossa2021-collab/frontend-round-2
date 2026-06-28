/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from "react";
import { RpaRecord, RpaStatus } from "../../types";
import { 
  X, Copy, Check, Download, FileJson, Search, ChevronDown, ChevronRight, 
  Building, Globe, Cpu, DollarSign, Percent, Users, TrendingUp, Info, 
  Activity, AlertTriangle, FileSpreadsheet, Clock, MapPin, Layers, Shield, Zap, Eye, Database
} from "lucide-react";
import { formatCurrency, formatPercent, formatInteger } from "../../utils/format";

interface ProjectInspectorProps {
  isOpen: boolean;
  project: RpaRecord | null;
  onClose: () => void;
  addToast: (type: "info" | "success" | "warning" | "error" | "anomaly", message: string) => void;
  addLog: (type: "system" | "anomaly" | "action", message: string) => void;
}

// Helper to highlight search matches in labels or values
interface HighlightTextProps {
  text: string;
  query: string;
}
const HighlightText: React.FC<HighlightTextProps> = ({ text, query }) => {
  if (!query) return <>{text}</>;
  const escapedQuery = query.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escapedQuery})`, "gi"));
  return (
    <>
      {parts.map((part, i) => 
        part.toLowerCase() === query.toLowerCase() ? (
          <mark key={i} className="bg-amber-500/30 text-amber-200 px-0.5 rounded border border-amber-500/20 font-semibold">
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </>
  );
};

// Simple visual row with an integrated Copy button and search-based highlighting
interface InspectorRowProps {
  label: string;
  value: string | number | boolean | null | undefined;
  formattedValue: React.ReactNode;
  searchQuery: string;
  onCopy: (val: string, label: string) => void;
}
const InspectorRow: React.FC<InspectorRowProps> = ({ label, value, formattedValue, searchQuery, onCopy }) => {
  const [copied, setCopied] = useState(false);
  const textValue = String(value ?? "");

  const handleCopyClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCopy(textValue, label);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div 
      className="group flex items-center justify-between py-2 px-2.5 hover:bg-zinc-900/40 rounded-lg border border-transparent hover:border-zinc-800/40 transition-all text-xs"
      id={`inspector-row-${label.toLowerCase().replace(/\s+/g, "-")}`}
    >
      <span className="text-zinc-400 select-none">
        <HighlightText text={label} query={searchQuery} />
      </span>
      <div className="flex items-center gap-2 max-w-[65%] text-right font-medium">
        <span className="text-zinc-100 truncate">
          {typeof formattedValue === "string" ? (
            <HighlightText text={formattedValue} query={searchQuery} />
          ) : (
            formattedValue
          )}
        </span>
        <button
          onClick={handleCopyClick}
          className="opacity-0 group-hover:opacity-100 p-1 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 rounded transition-all cursor-pointer"
          title={`Copy ${label}`}
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
        </button>
      </div>
    </div>
  );
};

export const ProjectInspector: React.FC<ProjectInspectorProps> = React.memo(({ 
  isOpen, 
  project, 
  onClose, 
  addToast, 
  addLog 
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"overview" | "metrics" | "json">("overview");
  
  // Section collapse states
  const [sections, setSections] = useState({
    general: true,
    financial: true,
    automation: true,
    bi: true,
    metadata: true
  });

  // Track the previously focused element to return focus on close (Accessibility)
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement;
      // Focus the search input on open
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    } else {
      previousFocusRef.current?.focus();
    }
  }, [isOpen]);

  // Handle ESC closes panel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Handle outside click closes panel
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  // Accessibility Focus Trap: Keep focus inside the panel when tabbed
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !panelRef.current) return;
    
    const focusableElements = panelRef.current.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    if (focusableElements.length === 0) return;
    
    const firstElement = focusableElements[0] as HTMLElement;
    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;
    
    if (e.shiftKey) {
      if (document.activeElement === firstElement) {
        lastElement.focus();
        e.preventDefault();
      }
    } else {
      if (document.activeElement === lastElement) {
        firstElement.focus();
        e.preventDefault();
      }
    }
  };

  // Safe fallback utility
  const formatVal = (v: any): string => (v !== null && v !== undefined && v !== "") ? String(v) : "N/A";

  // Derive dynamic deterministic properties from the cloned snapshot
  const derivedData = useMemo(() => {
    if (!project) return null;

    const idHash = project.id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
    
    // 1. General Information
    const partnerList = [
      "Apex Robotic Solutions", "Global Integration Partners", 
      "Cognizant Automation Labs", "Synergy Process Systems", 
      "InnoWave Consulting", "NovaFlow Systems"
    ];
    const partner = project.partner || partnerList[idHash % partnerList.length];
    const founded = project.foundedYear || 2012 + (idHash % 10);

    // 2. Financial Metrics
    const growth = Number(((idHash % 250) / 10 - 5).toFixed(1)); // -5% to +20%
    const budget = Math.round(project.revenueContribution * 0.28);
    const savings = Math.round(project.revenueContribution * 1.6);
    const roi = budget > 0 ? Math.round(((savings - budget) / budget) * 100) : 0;

    // 3. Automation Metrics
    const autoTypes = [
      "Legacy ERP Synchronization", "Intelligent Document Processing (IDP)", 
      "API Orchestration Engine", "Customer Portal Verification RPA",
      "Cross-Platform Database Ingestion", "Compliance Monitoring Bot"
    ];
    const autoType = autoTypes[idHash % autoTypes.length];

    const deployments = ["Google Cloud Run", "On-Premises Hyper-V Container", "Hybrid Cloud (AWS Transit)", "Private OpenShift Cluster"];
    const deployment = deployments[idHash % deployments.length];

    const platforms = ["UiPath Orchestrator Suite", "Microsoft Power Automate Engine", "Blue Prism Server Suite", "Custom Node.js Service Daemon"];
    const platform = platforms[idHash % platforms.length];

    const efficiency = Number((91.2 + (idHash % 80) / 10).toFixed(1)); // 91.2% to 99.2%

    // 4. Business Intelligence derived stats
    const revPerEmp = project.employeeCount > 0 ? Math.round(project.revenueContribution / project.employeeCount) : 0;
    const custPerEmp = project.employeeCount > 0 ? Number((project.customersCount / project.employeeCount).toFixed(3)) : 0;
    
    let marketPosition = "Niche Market Challenger";
    if (project.marketShare >= 15) marketPosition = "Dominant Market Leader";
    else if (project.marketShare >= 6) marketPosition = "Major Competitor";

    let growthCategory = "Consolidation Phase";
    if (growth >= 12) growthCategory = "Hyper Growth Scale-Up";
    else if (growth > 0) growthCategory = "Stable Systematic Expansion";

    let riskScore = 12;
    let riskLabel = "NOMINAL (STABLE)";
    if (project.anomaly) {
      riskScore = 96;
      riskLabel = "CRITICAL FAILURE RISK";
    } else if (project.status === "Failed") {
      riskScore = 84;
      riskLabel = "HIGH PERFORMANCE FAILURE";
    } else if (project.status === "Blocked") {
      riskScore = 58;
      riskLabel = "ELEVATED CONFLICT RISK";
    } else if (project.status === "Idle") {
      riskScore = 24;
      riskLabel = "LOW ACTIVITY DRIFT";
    }

    let companySize = "SMB Enterprise";
    if (project.employeeCount > 8000) companySize = "Global Conglomerate";
    else if (project.employeeCount > 2000) companySize = "Major Scale Enterprise";
    else if (project.employeeCount > 500) companySize = "Mid-Market Corporate";

    let marketTier = "Tier 3 Emerging Project";
    if (project.revenueContribution > 800000) marketTier = "Tier 1 Mission-Critical Core";
    else if (project.revenueContribution > 250000) marketTier = "Tier 2 Mainstream Asset";

    let maturity = "Initial Implementation";
    if (project.duration < 120 && project.status === "Success") maturity = "Highly Optimized Workflow";
    else if (project.status === "Success" || project.status === "Running") maturity = "Established Workflow";

    return {
      partner,
      founded,
      growth,
      budget,
      savings,
      roi,
      autoType,
      deployment,
      platform,
      efficiency,
      revPerEmp,
      custPerEmp,
      marketPosition,
      growthCategory,
      riskScore,
      riskLabel,
      companySize,
      marketTier,
      maturity
    };
  }, [project]);

  // Clipboard Copier with enterprise Toast Alerts and Logs
  const handleCopyText = (val: string, label: string) => {
    navigator.clipboard.writeText(val);
    addToast("success", `Copied ${label} ("${val}") to clipboard.`);
    addLog("action", `Copied project attribute [${label}] to clipboard.`);
  };

  const handleCopyFullJson = () => {
    if (!project) return;
    const fullObj = { ...project, derivedAnalytics: derivedData };
    navigator.clipboard.writeText(JSON.stringify(fullObj, null, 2));
    addToast("success", `Copied complete Project JSON to clipboard.`);
    addLog("action", `Copied complete raw JSON configuration for job: ${project.id}.`);
  };

  // Export File System Triggers
  const handleExportJson = () => {
    if (!project) return;
    const fullObj = { ...project, derivedAnalytics: derivedData };
    const jsonStr = JSON.stringify(fullObj, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Project_Snapshot_${project.id}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast("success", `Exported JSON file Project_Snapshot_${project.id}.json`);
    addLog("action", `Exported JSON file Project_Snapshot_${project.id}.json`);
  };

  const handleExportSingleCsv = () => {
    if (!project || !derivedData) return;
    const headers = [
      "UID", "Robot Name", "Project Name", "Company", "Department", "Country", "Industry", "Market",
      "Status", "Revenue Contribution", "Employee Count", "Market Share", "Customer Count", "Duration",
      "Anomaly", "Anomaly Reason", "Automation Type", "Deployment Platform", "Robotic Platform", 
      "Process Efficiency", "Partner Vendor", "ROI Rate", "Risk Factor"
    ];
    const values = [
      project.id, project.robotName, project.projectName, project.companyName, project.department, 
      project.country, project.industry, project.market, project.status, project.revenueContribution, 
      project.employeeCount, project.marketShare, project.customersCount, project.duration, 
      project.anomaly ? "True" : "False", project.anomalyReason || "N/A", derivedData.autoType, 
      derivedData.deployment, derivedData.platform, `${derivedData.efficiency}%`, derivedData.partner, 
      `${derivedData.roi}%`, `${derivedData.riskScore}% (${derivedData.riskLabel})`
    ];

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), values.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Project_Profile_${project.id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast("success", `Exported project Profile CSV: Project_Profile_${project.id}.csv`);
    addLog("action", `Downloaded individual profile report CSV for ID: ${project.id}.`);
  };

  // Search filter checker to see if a row should remain visible or be highlighted
  const isMatch = (label: string, value: any): boolean => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase().trim();
    return label.toLowerCase().includes(query) || String(value ?? "").toLowerCase().includes(query);
  };

  // Renders beautiful circular indicator for Risk/Maturity indexes
  const renderProgressIndicator = (score: number, max: number, label: string, colorClass: string) => {
    const pct = Math.min(100, Math.round((score / max) * 100));
    return (
      <div className="flex flex-col items-center bg-zinc-900/20 border border-zinc-900 rounded-xl p-3 text-center">
        <div className="relative w-12 h-12 flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-90">
            <circle cx="24" cy="24" r="20" stroke="#1f1f22" strokeWidth="3" fill="transparent" />
            <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="3" fill="transparent"
              strokeDasharray={125.6}
              strokeDashoffset={125.6 - (125.6 * pct) / 100}
              className={`${colorClass} transition-all duration-500`}
            />
          </svg>
          <span className="absolute text-[10px] font-bold text-zinc-100">{pct}%</span>
        </div>
        <span className="mt-2 text-[9px] text-zinc-500 font-bold uppercase tracking-wider">{label}</span>
      </div>
    );
  };

  // Standard Badges matching status colorways
  const renderStatusBadge = (status: RpaStatus) => {
    switch (status) {
      case "Running":
        return <span className="bg-emerald-950/70 border border-emerald-800 text-emerald-400 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> {status}
        </span>;
      case "Success":
        return <span className="bg-sky-950/40 border border-sky-800/60 text-sky-400 px-2 py-0.5 rounded-md text-[10px] font-medium uppercase tracking-wider">{status}</span>;
      case "Failed":
        return <span className="bg-rose-950/80 border border-rose-800/80 text-rose-400 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 animate-pulse">
          <AlertTriangle className="w-3 h-3 text-rose-400" /> {status}
        </span>;
      case "Blocked":
        return <span className="bg-amber-950/70 border border-amber-800/80 text-amber-400 px-2 py-0.5 rounded-md text-[10px] font-medium uppercase tracking-wider">{status}</span>;
      default:
        return <span className="bg-zinc-800 border border-zinc-700 text-zinc-400 px-2 py-0.5 rounded-md text-[10px] font-medium uppercase tracking-wider">{status}</span>;
    }
  };

  // Section visibility checks based on searches
  const sectionHasMatches = (sectionKey: keyof typeof sections, rows: { label: string; value: any }[]) => {
    if (!searchQuery) return true;
    return rows.some(r => isMatch(r.label, r.value));
  };

  // Render our sections
  const rowsGeneral = project && derivedData ? [
    { label: "Company Name", value: project.companyName, formatted: formatVal(project.companyName) },
    { label: "Project Designation", value: project.projectName, formatted: formatVal(project.projectName) },
    { label: "Country / Hub", value: project.country, formatted: formatVal(project.country) },
    { label: "Industry Classification", value: project.industry, formatted: formatVal(project.industry) },
    { label: "Enterprise Department", value: project.department, formatted: formatVal(project.department) },
    { label: "Integration Partner", value: derivedData.partner, formatted: derivedData.partner },
    { label: "Founded Year", value: derivedData.founded, formatted: String(derivedData.founded) }
  ] : [];

  const rowsFinancial = project && derivedData ? [
    { label: "Annual Revenue Equivalent", value: project.revenueContribution, formatted: formatCurrency(project.revenueContribution) },
    { label: "Market Share Index", value: project.marketShare, formatted: formatPercent(project.marketShare) },
    { label: "Employee Baseline Count", value: project.employeeCount, formatted: formatInteger(project.employeeCount) },
    { label: "Customers Served baseline", value: project.customersCount, formatted: formatInteger(project.customersCount) },
    { label: "Projected Annual Growth", value: derivedData.growth, formatted: `${derivedData.growth > 0 ? "+" : ""}${derivedData.growth}%` },
    { label: "Budget Allocated ($)", value: derivedData.budget, formatted: formatCurrency(derivedData.budget) },
    { label: "Calculated Hard Savings ($)", value: derivedData.savings, formatted: formatCurrency(derivedData.savings) },
    { label: "Financial ROI Efficiency", value: derivedData.roi, formatted: `${formatInteger(derivedData.roi)}%` }
  ] : [];

  const rowsAutomation = project && derivedData ? [
    { label: "Primary Robots Involved", value: project.robotName, formatted: formatVal(project.robotName) },
    { label: "Automation Process Type", value: derivedData.autoType, formatted: derivedData.autoType },
    { label: "Infrastructure Deployment", value: derivedData.deployment, formatted: derivedData.deployment },
    { label: "Robotic Execution Platform", value: derivedData.platform, formatted: derivedData.platform },
    { label: "Operational Execution Time", value: project.duration, formatted: `${formatInteger(project.duration)} seconds` },
    { label: "Operational Efficiency Index", value: derivedData.efficiency, formatted: `${derivedData.efficiency}%` }
  ] : [];

  const rowsBi = project && derivedData ? [
    { label: "Estimated Revenue Per Employee", value: derivedData.revPerEmp, formatted: formatCurrency(derivedData.revPerEmp) },
    { label: "Customers Served Per Employee", value: derivedData.custPerEmp, formatted: String(derivedData.custPerEmp) },
    { label: "Estimated Market Standing", value: derivedData.marketPosition, formatted: derivedData.marketPosition },
    { label: "Expansion Phase Classification", value: derivedData.growthCategory, formatted: derivedData.growthCategory },
    { label: "Risk Coefficient Score", value: derivedData.riskScore, formatted: `${derivedData.riskScore}% (${derivedData.riskLabel})` },
    { label: "Enterprise Size Classification", value: derivedData.companySize, formatted: derivedData.companySize },
    { label: "Financial Core Asset Tier", value: derivedData.marketTier, formatted: derivedData.marketTier },
    { label: "Workflow Maturity Tier", value: derivedData.maturity, formatted: derivedData.maturity }
  ] : [];

  const rowsMetadata = project && derivedData ? [
    { label: "Internal UID Code", value: project.id, formatted: project.id },
    { label: "Baseline Imported From CSV", value: "Yes", formatted: "Yes" },
    { label: "Latest Server Sync Timestamp", value: project.lastUpdated, formatted: new Date(project.lastUpdated).toISOString() },
    { label: "Distributed Stream Version", value: "v2.1.4-LTS", formatted: "v2.1.4-LTS" }
  ] : [];

  const toggleSection = (key: keyof typeof sections) => {
    setSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Beautiful syntax highlighting custom tree JSON component
  const InteractiveJson = ({ data }: { data: any }) => {
    const [collapsed, setCollapsed] = useState(false);
    return (
      <div className="font-mono text-xs text-zinc-300 leading-relaxed overflow-x-auto p-4 bg-zinc-950/80 border border-zinc-900 rounded-xl max-h-[600px]">
        <div className="flex items-center justify-between mb-2 text-zinc-500 text-[10px] uppercase font-bold border-b border-zinc-900 pb-1.5 select-none">
          <span>PARSED SNAPSHOT OBJECT</span>
          <button 
            onClick={() => setCollapsed(!collapsed)} 
            className="text-sky-400 hover:text-sky-300 flex items-center gap-0.5 text-[9px] cursor-pointer"
          >
            {collapsed ? "Expand Root" : "Collapse Root"}
          </button>
        </div>
        {!collapsed ? (
          <div>
            <span className="text-zinc-500 font-semibold">{"{"}</span>
            <div className="pl-4 space-y-1">
              {Object.entries(data).map(([k, v]) => {
                let formattedVal: React.ReactNode;
                if (v === null || v === undefined) {
                  formattedVal = <span className="text-zinc-600 font-bold">null</span>;
                } else if (typeof v === "object") {
                  formattedVal = <span className="text-zinc-500">{"{...}"}</span>;
                } else if (typeof v === "number") {
                  formattedVal = <span className="text-amber-400 font-semibold">{v}</span>;
                } else if (typeof v === "boolean") {
                  formattedVal = <span className="text-rose-400 font-bold">{String(v)}</span>;
                } else {
                  formattedVal = <span className="text-emerald-400">"{String(v)}"</span>;
                }
                return (
                  <div key={k} className="group flex items-center justify-between hover:bg-zinc-900/30 px-1 rounded">
                    <div>
                      <span className="text-indigo-300">"{k}"</span>
                      <span className="text-zinc-500">: </span>
                      {formattedVal}
                      <span className="text-zinc-500">,</span>
                    </div>
                    <button
                      onClick={() => handleCopyText(typeof v === "object" ? JSON.stringify(v) : String(v), k)}
                      className="opacity-0 group-hover:opacity-100 p-0.5 text-zinc-600 hover:text-zinc-300 rounded cursor-pointer"
                      title="Copy field value"
                    >
                      <Copy className="w-2.5 h-2.5" />
                    </button>
                  </div>
                );
              })}
            </div>
            <span className="text-zinc-500 font-semibold">{"}"}</span>
          </div>
        ) : (
          <span className="text-zinc-500">{"{ ... }"}</span>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Backdrop with blur - Fade transition */}
      <div 
        onClick={handleBackdropClick}
        className={`
          fixed inset-0 z-50 bg-black/60 backdrop-blur-[3px] transition-opacity duration-200 ease-in-out
          ${isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}
        `}
      />

      {/* Main Slide-over Panel Container */}
      <div 
        id="project-inspector-panel"
        ref={panelRef}
        onKeyDown={handleKeyDown}
        className={`
          fixed top-0 right-0 z-50 h-screen bg-zinc-950 border-l border-zinc-900 shadow-2xl flex flex-col
          transition-transform duration-200 ease-in-out select-text
          w-full sm:w-[520px]
          ${isOpen ? "translate-x-0" : "translate-x-full"}
        `}
      >
        {/* Panel Header block */}
        <div className="flex flex-col border-b border-zinc-900/85 p-5 bg-zinc-900/25">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0 pr-4">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest block mb-1">
                SYSTEM OPERATIONAL SNAPSHOT
              </span>
              <h2 id="inspector-title" className="text-lg font-extrabold text-zinc-50 tracking-tight leading-snug truncate" title={project?.projectName}>
                {project ? project.projectName : "No Project Inspected"}
              </h2>
              <div className="flex items-center gap-2 mt-1 truncate">
                <span className="text-xs text-zinc-400 font-semibold truncate flex items-center gap-1">
                  <Building className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                  {project?.companyName}
                </span>
                <span className="text-zinc-700 font-bold select-none">•</span>
                <span className="text-[10px] font-mono text-zinc-500 uppercase select-all bg-zinc-900 px-1.5 py-0.5 rounded">
                  UID: {project?.id}
                </span>
              </div>
            </div>
            <button 
              id="inspector-close-btn"
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 rounded-lg transition-all border border-transparent hover:border-zinc-800 cursor-pointer shadow-sm"
              title="Close panel (ESC)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick status headers chips row */}
          {project && derivedData && (
            <div className="flex flex-wrap gap-2 mt-4 items-center">
              {renderStatusBadge(project.status)}
              <span className="bg-zinc-900 border border-zinc-800/80 text-zinc-300 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                <Cpu className="w-3 h-3 text-sky-400" />
                {derivedData.autoType.split(" ")[0]} Process
              </span>
              {project.anomaly && (
                <span className="bg-rose-950/90 border border-rose-800/80 text-rose-300 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-widest flex items-center gap-1 animate-pulse">
                  <Shield className="w-3.5 h-3.5 text-rose-400" /> ANOMALOUS CELL
                </span>
              )}
            </div>
          )}
        </div>

        {/* Search & Tabs Toolbar block */}
        <div className="px-5 py-3 border-b border-zinc-900 bg-zinc-950 flex flex-col gap-3 select-none">
          {/* Quick inline search inside inspector attributes */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
            <input 
              id="inspector-search-input"
              ref={searchInputRef}
              type="text"
              placeholder="Search / jump attributes (e.g. 'Revenue', 'ROI')..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-900/65 border border-zinc-800 rounded-xl pl-9 pr-8 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-sky-500/50 focus:border-sky-500/50 transition-all"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-2 p-0.5 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 rounded cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Tabs row */}
          <div className="flex border-b border-zinc-900">
            <button
              onClick={() => setActiveTab("overview")}
              className={`flex-1 py-2 text-center text-xs font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === "overview" 
                  ? "border-sky-500 text-sky-400" 
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab("metrics")}
              className={`flex-1 py-2 text-center text-xs font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === "metrics" 
                  ? "border-sky-500 text-sky-400" 
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Metrics Hub
            </button>
            <button
              onClick={() => setActiveTab("json")}
              className={`flex-1 py-2 text-center text-xs font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === "json" 
                  ? "border-sky-500 text-sky-400" 
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Raw JSON
            </button>
          </div>
        </div>

        {/* Scrollable attributes container */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {project && derivedData ? (
            <>
              {activeTab === "overview" && (
                <>
                  {/* Circular visual KPIs for quick view */}
                  <div className="grid grid-cols-3 gap-3">
                    {renderProgressIndicator(derivedData.efficiency, 100, "Efficiency", "text-emerald-400")}
                    {renderProgressIndicator(derivedData.riskScore, 100, "Risk Factor", "text-rose-400")}
                    {renderProgressIndicator(Math.min(100, derivedData.roi), 100, "ROI Index", "text-sky-400")}
                  </div>

                  {/* SECTION 1: General Information */}
                  {sectionHasMatches("general", rowsGeneral) && (
                    <div className="bg-zinc-900/10 border border-zinc-900/60 rounded-xl overflow-hidden shadow-md">
                      <button 
                        onClick={() => toggleSection("general")}
                        className="w-full flex items-center justify-between px-4 py-3 bg-zinc-900/25 hover:bg-zinc-900/45 border-b border-zinc-900 text-xs font-bold text-zinc-200 transition-all select-none cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Building className="w-4 h-4 text-zinc-400" />
                          General Corporate Information
                        </span>
                        {sections.general ? <ChevronDown className="w-4 h-4 text-zinc-400" /> : <ChevronRight className="w-4 h-4 text-zinc-400" />}
                      </button>
                      
                      {sections.general && (
                        <div className="p-2 space-y-0.5 animate-fade-in bg-zinc-950/20">
                          {rowsGeneral.map(r => isMatch(r.label, r.value) && (
                            <InspectorRow 
                              key={r.label}
                              label={r.label}
                              value={r.value}
                              formattedValue={r.formatted}
                              searchQuery={searchQuery}
                              onCopy={handleCopyText}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* SECTION 3: Automation Metrics */}
                  {sectionHasMatches("automation", rowsAutomation) && (
                    <div className="bg-zinc-900/10 border border-zinc-900/60 rounded-xl overflow-hidden shadow-md">
                      <button 
                        onClick={() => toggleSection("automation")}
                        className="w-full flex items-center justify-between px-4 py-3 bg-zinc-900/25 hover:bg-zinc-900/45 border-b border-zinc-900 text-xs font-bold text-zinc-200 transition-all select-none cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Cpu className="w-4 h-4 text-zinc-400" />
                          Robotic automation Metrics
                        </span>
                        {sections.automation ? <ChevronDown className="w-4 h-4 text-zinc-400" /> : <ChevronRight className="w-4 h-4 text-zinc-400" />}
                      </button>
                      
                      {sections.automation && (
                        <div className="p-2 space-y-0.5 animate-fade-in bg-zinc-950/20">
                          {rowsAutomation.map(r => isMatch(r.label, r.value) && (
                            <InspectorRow 
                              key={r.label}
                              label={r.label}
                              value={r.value}
                              formattedValue={r.formatted}
                              searchQuery={searchQuery}
                              onCopy={handleCopyText}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* SECTION 5: Metadata */}
                  {sectionHasMatches("metadata", rowsMetadata) && (
                    <div className="bg-zinc-900/10 border border-zinc-900/60 rounded-xl overflow-hidden shadow-md">
                      <button 
                        onClick={() => toggleSection("metadata")}
                        className="w-full flex items-center justify-between px-4 py-3 bg-zinc-900/25 hover:bg-zinc-900/45 border-b border-zinc-900 text-xs font-bold text-zinc-200 transition-all select-none cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Database className="w-4 h-4 text-zinc-400" />
                          Security & System Metadata
                        </span>
                        {sections.metadata ? <ChevronDown className="w-4 h-4 text-zinc-400" /> : <ChevronRight className="w-4 h-4 text-zinc-400" />}
                      </button>
                      
                      {sections.metadata && (
                        <div className="p-2 space-y-0.5 animate-fade-in bg-zinc-950/20">
                          {rowsMetadata.map(r => isMatch(r.label, r.value) && (
                            <InspectorRow 
                              key={r.label}
                              label={r.label}
                              value={r.value}
                              formattedValue={r.formatted}
                              searchQuery={searchQuery}
                              onCopy={handleCopyText}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {activeTab === "metrics" && (
                <>
                  {/* Financial & Business Intelligence cards */}
                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="bg-zinc-900/20 border border-zinc-900 rounded-xl p-4 flex flex-col justify-between">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">ANNUAL VALUE SAVINGS</span>
                        <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                      </div>
                      <div>
                        <strong className="text-sm font-black text-emerald-400">{formatCurrency(project.revenueContribution)}</strong>
                        <span className="block text-[9px] text-zinc-500 font-semibold mt-1">ROI: {derivedData.roi}% (approx)</span>
                      </div>
                    </div>

                    <div className="bg-zinc-900/20 border border-zinc-900 rounded-xl p-4 flex flex-col justify-between">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">MARKET POSITION</span>
                        <TrendingUp className="w-3.5 h-3.5 text-sky-400" />
                      </div>
                      <div>
                        <strong className="text-xs font-black text-zinc-200 truncate block">{derivedData.marketPosition}</strong>
                        <span className="block text-[9px] text-zinc-500 font-semibold mt-1">Share: {formatPercent(project.marketShare)}</span>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 2: Financial Metrics */}
                  {sectionHasMatches("financial", rowsFinancial) && (
                    <div className="bg-zinc-900/10 border border-zinc-900/60 rounded-xl overflow-hidden shadow-md">
                      <button 
                        onClick={() => toggleSection("financial")}
                        className="w-full flex items-center justify-between px-4 py-3 bg-zinc-900/25 hover:bg-zinc-900/45 border-b border-zinc-900 text-xs font-bold text-zinc-200 transition-all select-none cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <DollarSign className="w-4 h-4 text-zinc-400" />
                          Detailed Financial Metrics
                        </span>
                        {sections.financial ? <ChevronDown className="w-4 h-4 text-zinc-400" /> : <ChevronRight className="w-4 h-4 text-zinc-400" />}
                      </button>
                      
                      {sections.financial && (
                        <div className="p-2 space-y-0.5 animate-fade-in bg-zinc-950/20">
                          {rowsFinancial.map(r => isMatch(r.label, r.value) && (
                            <InspectorRow 
                              key={r.label}
                              label={r.label}
                              value={r.value}
                              formattedValue={r.formatted}
                              searchQuery={searchQuery}
                              onCopy={handleCopyText}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* SECTION 4: Business Intelligence Derived stats */}
                  {sectionHasMatches("bi", rowsBi) && (
                    <div className="bg-zinc-900/10 border border-zinc-900/60 rounded-xl overflow-hidden shadow-md">
                      <button 
                        onClick={() => toggleSection("bi")}
                        className="w-full flex items-center justify-between px-4 py-3 bg-zinc-900/25 hover:bg-zinc-900/45 border-b border-zinc-900 text-xs font-bold text-zinc-200 transition-all select-none cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Zap className="w-4 h-4 text-zinc-400" />
                          Enterprise Business Intelligence
                        </span>
                        {sections.bi ? <ChevronDown className="w-4 h-4 text-zinc-400" /> : <ChevronRight className="w-4 h-4 text-zinc-400" />}
                      </button>
                      
                      {sections.bi && (
                        <div className="p-2 space-y-0.5 animate-fade-in bg-zinc-950/20">
                          {rowsBi.map(r => isMatch(r.label, r.value) && (
                            <InspectorRow 
                              key={r.label}
                              label={r.label}
                              value={r.value}
                              formattedValue={r.formatted}
                              searchQuery={searchQuery}
                              onCopy={handleCopyText}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {activeTab === "json" && (
                <div className="space-y-4">
                  <InteractiveJson data={{ ...project, derivedAnalytics: derivedData }} />
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-48 text-zinc-500 font-medium">
              <Activity className="w-8 h-8 text-zinc-600 mb-2 animate-pulse" />
              <span>Select a project from the table view</span>
            </div>
          )}
        </div>

        {/* Panel Action Footer block */}
        <div className="border-t border-zinc-900 p-4 bg-zinc-950 select-none">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              id="inspector-copy-json-btn"
              onClick={handleCopyFullJson}
              className="flex items-center justify-center gap-1.5 px-3 py-2 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-zinc-100 text-xs font-bold rounded-lg transition-all cursor-pointer shadow"
              title="Copy absolute project dataset as raw JSON"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy snapshot JSON
            </button>
            <button
              id="inspector-export-json-btn"
              onClick={handleExportJson}
              className="flex items-center justify-center gap-1.5 px-3 py-2 bg-sky-950/40 hover:bg-sky-950/65 border border-sky-900/60 hover:border-sky-850 text-sky-400 hover:text-sky-300 text-xs font-bold rounded-lg transition-all cursor-pointer shadow"
              title="Download local JSON artifact snapshot"
            >
              <FileJson className="w-3.5 h-3.5" />
              Download JSON
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 mt-2">
            <button
              id="inspector-export-csv-btn"
              onClick={handleExportSingleCsv}
              className="col-span-2 flex items-center justify-center gap-1.5 px-3 py-2 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-zinc-100 text-xs font-bold rounded-lg transition-all cursor-pointer shadow"
              title="Download separate individual profile CSV report"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Export Project Profile (CSV)
            </button>
          </div>

          <div className="mt-3.5 flex items-center justify-center gap-1 text-[9px] text-zinc-600 font-bold uppercase tracking-widest">
            <Clock className="w-3 h-3" /> Flipped Snapshot Frozen | {project?.id}
          </div>
        </div>
      </div>
    </>
  );
});

ProjectInspector.displayName = "ProjectInspector";
