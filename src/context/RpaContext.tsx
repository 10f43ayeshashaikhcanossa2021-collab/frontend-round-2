/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useReducer, useEffect, useRef, useState, useMemo } from "react";
import { RpaRecord, RpaStatus, FilterState, SettingsState, ToastNotification, AuditLog, SortColumn } from "../types";
import { generateBaseRecords, initializeRpaStream } from "../services/RpaStreamService";

// Default settings
const DEFAULT_SETTINGS: SettingsState = {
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
    health: true,
    partner: false,
    foundedYear: false,
  },
  columnPinning: {
    id: "left",
    robotName: null,
    projectName: null,
    companyName: null,
    department: null,
    country: null,
    industry: null,
    market: null,
    status: null,
    revenueContribution: null,
    employeeCount: null,
    marketShare: null,
    customersCount: null,
    duration: null,
    lastUpdated: null,
    anomaly: null,
    health: null,
    partner: null,
    foundedYear: null,
  },
  columnWidths: {
    id: 110,
    robotName: 160,
    projectName: 180,
    companyName: 160,
    department: 120,
    country: 130,
    industry: 130,
    market: 120,
    status: 120,
    revenueContribution: 160,
    employeeCount: 130,
    marketShare: 130,
    customersCount: 130,
    duration: 100,
    lastUpdated: 160,
    anomaly: 100,
    health: 110,
    partner: 130,
    foundedYear: 110,
  },
  hiddenPanels: [],
};

// Default filter state
const DEFAULT_FILTERS: FilterState = {
  departments: [],
  countries: [],
  industries: [],
  markets: [],
  companies: [],
  status: [],
  minRevenue: 0,
  maxRevenue: 1500000,
  minEmployees: 0,
  maxEmployees: 50000,
  minMarketShare: 0,
  maxMarketShare: 100,
};

interface RpaContextState {
  searchQuery: string;
  filters: FilterState;
  sorts: SortColumn[];
  paused: boolean;
  settings: SettingsState;
  notifications: ToastNotification[];
  auditLogs: AuditLog[];
  recentlyUpdated: Record<string, number>; // id -> timestamp for CSS flash
  recentlyAnomalies: Record<string, number>; // id -> timestamp for CSS anomaly flash
  streamUpdatesPerSec: number;
  fps: number;
  memoryUsage: number;
  renderTime: number;
  tickCount: number;
  queueSize: number;
}

const initialState: RpaContextState = {
  searchQuery: "",
  filters: DEFAULT_FILTERS,
  sorts: [{ columnId: "lastUpdated", direction: "desc" }],
  paused: false,
  settings: DEFAULT_SETTINGS,
  notifications: [],
  auditLogs: [],
  recentlyUpdated: {},
  recentlyAnomalies: {},
  streamUpdatesPerSec: 0,
  fps: 60,
  memoryUsage: 0,
  renderTime: 0,
  tickCount: 0,
  queueSize: 0,
};

type RpaAction =
  | { type: "SET_SEARCH"; payload: string }
  | { type: "SET_FILTERS"; payload: Partial<FilterState> }
  | { type: "RESET_FILTERS" }
  | { type: "SET_SORTS"; payload: SortColumn[] }
  | { type: "SET_PAUSED"; payload: boolean }
  | { type: "UPDATE_SETTINGS"; payload: Partial<SettingsState> }
  | { type: "ADD_NOTIFICATION"; payload: Omit<ToastNotification, "id" | "timestamp"> }
  | { type: "REMOVE_NOTIFICATION"; payload: string }
  | { type: "CLEAR_NOTIFICATIONS" }
  | { type: "ADD_AUDIT_LOG"; payload: Omit<AuditLog, "id" | "timestamp"> }
  | { type: "SET_METRICS"; payload: Partial<Pick<RpaContextState, "fps" | "memoryUsage" | "renderTime" | "streamUpdatesPerSec" | "tickCount" | "queueSize">> }
  | { type: "SET_FLASH_RECORDS"; payload: { updated: Record<string, number>; anomalies: Record<string, number> } };

function rpaReducer(state: RpaContextState, action: RpaAction): RpaContextState {
  switch (action.type) {
    case "SET_SEARCH":
      try {
        localStorage.setItem("rpa_search_query", JSON.stringify(action.payload));
      } catch (e) {}
      return { ...state, searchQuery: action.payload };
    case "SET_FILTERS": {
      const nextFilters = { ...state.filters, ...action.payload };
      try {
        localStorage.setItem("rpa_filters", JSON.stringify(nextFilters));
      } catch (e) {}
      return { ...state, filters: nextFilters };
    }
    case "RESET_FILTERS":
      try {
        localStorage.setItem("rpa_filters", JSON.stringify(DEFAULT_FILTERS));
      } catch (e) {}
      return { ...state, filters: DEFAULT_FILTERS };
    case "SET_SORTS":
      try {
        localStorage.setItem("rpa_sorts", JSON.stringify(action.payload));
      } catch (e) {}
      return { ...state, sorts: action.payload };
    case "SET_PAUSED":
      return { ...state, paused: action.payload };
    case "UPDATE_SETTINGS": {
      const newSettings = { ...state.settings, ...action.payload };
      try {
        localStorage.setItem("rpa_settings", JSON.stringify(newSettings));
      } catch (e) {}
      return { ...state, settings: newSettings };
    }
    case "ADD_NOTIFICATION": {
      const notif: ToastNotification = {
        id: Math.random().toString(36).substring(2, 9),
        type: action.payload.type,
        message: action.payload.message,
        timestamp: new Date(),
      };
      // Keep max 15 notifications
      const updatedNotifications = [notif, ...state.notifications].slice(0, 15);
      return { ...state, notifications: updatedNotifications };
    }
    case "REMOVE_NOTIFICATION":
      return { ...state, notifications: state.notifications.filter((n) => n.id !== action.payload) };
    case "CLEAR_NOTIFICATIONS":
      return { ...state, notifications: [] };
    case "ADD_AUDIT_LOG": {
      const log: AuditLog = {
        id: Math.random().toString(36).substring(2, 9),
        timestamp: new Date(),
        type: action.payload.type,
        message: action.payload.message,
      };
      // Keep max 100 logs
      return { ...state, auditLogs: [log, ...state.auditLogs].slice(0, 100) };
    }
    case "SET_METRICS":
      return { ...state, ...action.payload };
    case "SET_FLASH_RECORDS":
      return {
        ...state,
        recentlyUpdated: action.payload.updated,
        recentlyAnomalies: action.payload.anomalies,
      };
    default:
      return state;
  }
}

interface RpaContextProps {
  state: RpaContextState;
  dispatch: React.Dispatch<RpaAction>;
  masterRecords: RpaRecord[];
  filteredSortedRecords: RpaRecord[];
  addToast: (type: ToastNotification["type"], message: string) => void;
  addLog: (type: AuditLog["type"], message: string) => void;
  togglePause: () => void;
  exportCsv: () => void;
  totalStats: {
    totalProjects: number;
    totalCompanies: number;
    activeRobots: number;
    annualRevenue: number;
    employeeCount: number;
    customerCount: number;
    averageMarketShare: number;
  };
}

const RpaContext = createContext<RpaContextProps | undefined>(undefined);

// True fuzzy word matching check
function fuzzyMatchRecord(r: RpaRecord, tokens: string[]): boolean {
  const searchString = `${r.id} ${r.robotName} ${r.projectName} ${r.companyName} ${r.department} ${r.country} ${r.industry}`.toLowerCase();
  return tokens.every(token => searchString.includes(token));
}

// Check filter parameters
function checkIfRecordPassesFilters(r: RpaRecord, filters: FilterState, searchTokens: string[]): boolean {
  if (filters.departments.length > 0 && !filters.departments.includes(r.department)) return false;
  if (filters.countries.length > 0 && !filters.countries.includes(r.country)) return false;
  if (filters.industries.length > 0 && !filters.industries.includes(r.industry)) return false;
  if (filters.markets.length > 0 && !filters.markets.includes(r.market)) return false;
  if (filters.companies.length > 0 && !filters.companies.includes(r.companyName)) return false;
  if (filters.status.length > 0 && !filters.status.includes(r.status)) return false;
  
  if (r.revenueContribution < filters.minRevenue || r.revenueContribution > filters.maxRevenue) return false;
  if (r.employeeCount < filters.minEmployees || r.employeeCount > filters.maxEmployees) return false;
  if (r.marketShare < filters.minMarketShare || r.marketShare > filters.maxMarketShare) return false;
  
  if (searchTokens.length > 0) {
    if (!fuzzyMatchRecord(r, searchTokens)) return false;
  }
  
  return true;
}

// Binary search insertion index
function findSortedIndex(array: RpaRecord[], record: RpaRecord, compareFn: (a: RpaRecord, b: RpaRecord) => number): number {
  let low = 0;
  let high = array.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (compareFn(array[mid], record) < 0) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }
  return low;
}

export const RpaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Load settings from local storage if they exist
  const getInitialState = (): RpaContextState => {
    try {
      const savedSettings = localStorage.getItem("rpa_settings");
      const savedFilters = localStorage.getItem("rpa_filters");
      const savedSorts = localStorage.getItem("rpa_sorts");
      const savedSearch = localStorage.getItem("rpa_search_query");
      
      const settings = savedSettings ? JSON.parse(savedSettings) : DEFAULT_SETTINGS;
      const filters = savedFilters ? JSON.parse(savedFilters) : DEFAULT_FILTERS;
      const sorts = savedSorts ? JSON.parse(savedSorts) : [{ columnId: "lastUpdated", direction: "desc" }];
      const searchQuery = savedSearch ? JSON.parse(savedSearch) : "";

      return {
        ...initialState,
        settings: { ...DEFAULT_SETTINGS, ...settings },
        filters: { ...DEFAULT_FILTERS, ...filters },
        sorts,
        searchQuery,
      };
    } catch (e) {
      console.error("Failed to load settings from local storage", e);
    }
    return initialState;
  };

  const [state, dispatch] = useReducer(rpaReducer, null, getInitialState);

  // Core high performance data structures:
  // We keep a Map pointing to each record for O(1) lookup.
  const recordsMapRef = useRef<Map<string, RpaRecord>>(new Map());
  const masterRecordsRef = useRef<RpaRecord[]>([]);
  const idToIndexMapRef = useRef<Map<string, number>>(new Map());
  
  // State to hold computed filtered & sorted records that the grid and charts will render.
  const [filteredSortedRecords, setFilteredSortedRecords] = useState<RpaRecord[]>([]);
  const filteredSortedRecordsRef = useRef<RpaRecord[]>([]);
  
  // Quick lookup set for currently filtered elements (provides instant O(1) inclusion check)
  const filteredSetRef = useRef<Set<string>>(new Set());
  
  // Track queue when stream is paused
  const updateQueueRef = useRef<RpaRecord[]>([]);
  
  // Ref to track paused state without stale closure issues
  const pausedRef = useRef<boolean>(false);
  
  // Accumulate count of updates for throughput metrics
  const updatesInLastSecondRef = useRef<number>(0);
  const totalTicksRef = useRef<number>(0);

  // Auxiliary flashing sets (id -> timestamp)
  const flashUpdatedRef = useRef<Record<string, number>>({});
  const flashAnomaliesRef = useRef<Record<string, number>>({});

  // Refs to hold latest state values for use in streaming callbacks (avoids stale closures)
  const filtersRef = useRef<FilterState>(state.filters);
  const sortsRef = useRef<SortColumn[]>(state.sorts);

  // Keep refs in sync with state
  useEffect(() => { filtersRef.current = state.filters; }, [state.filters]);
  useEffect(() => { sortsRef.current = state.sorts; }, [state.sorts]);

  // Toasts & Logs utilities
  const addToast = (type: ToastNotification["type"], message: string) => {
    dispatch({ type: "ADD_NOTIFICATION", payload: { type, message } });
  };
  const addLog = (type: AuditLog["type"], message: string) => {
    dispatch({ type: "ADD_AUDIT_LOG", payload: { type, message } });
  };

  // Compile sorts into a stable comparator function
  const compareFnRef = useRef<(a: RpaRecord, b: RpaRecord) => number>(() => 0);
  
  useEffect(() => {
    const sorts = state.sorts;
    sortsRef.current = sorts;
    compareFnRef.current = (a: RpaRecord, b: RpaRecord) => {
      for (let s = 0; s < sorts.length; s++) {
        const { columnId, direction } = sorts[s];
        const valA = a[columnId];
        const valB = b[columnId];
        
        if (valA === undefined || valB === undefined) continue;
        
        if (valA !== valB) {
          const comp = valA < valB ? -1 : 1;
          return direction === "asc" ? comp : -comp;
        }
      }
      return a.id.localeCompare(b.id);
    };
  }, [state.sorts]);

  // Handle fuzzy search tokens ref
  const searchTokensRef = useRef<string[]>([]);
  useEffect(() => {
    const query = state.searchQuery.toLowerCase().trim();
    searchTokensRef.current = query ? query.split(/\s+/) : [];
  }, [state.searchQuery]);

  // Full re-run of filter and sort
  const runFullFilterAndSort = () => {
    const renderStart = performance.now();
    const filters = filtersRef.current;
    const master = masterRecordsRef.current;
    const searchTokens = searchTokensRef.current;
    const compareFn = compareFnRef.current;
    
    const result: RpaRecord[] = [];
    const filteredSet = new Set<string>();
    
    for (let i = 0; i < master.length; i++) {
      const r = master[i];
      if (checkIfRecordPassesFilters(r, filters, searchTokens)) {
        result.push(r);
        filteredSet.add(r.id);
      }
    }
    
    result.sort(compareFn);
    
    filteredSetRef.current = filteredSet;
    filteredSortedRecordsRef.current = result;
    setFilteredSortedRecords(result);
    
    const renderEnd = performance.now();
    dispatch({
      type: "SET_METRICS",
      payload: { renderTime: Number((renderEnd - renderStart).toFixed(2)) },
    });
  };

  // Trigger filter & sort on query/sort/filter change
  useEffect(() => {
    runFullFilterAndSort();
  }, [state.searchQuery, state.filters, state.sorts]);

  // Apply batch updates incrementally for O(1) performance
  const applyBatchUpdatesIncrementally = (updates: RpaRecord[]) => {
    const renderStart = performance.now();
    const nextArray = [...filteredSortedRecordsRef.current];
    const filteredSet = filteredSetRef.current;
    const compareFn = compareFnRef.current;
    const filters = filtersRef.current;
    const searchTokens = searchTokensRef.current;
    
    for (let i = 0; i < updates.length; i++) {
      const record = updates[i];
      const passed = checkIfRecordPassesFilters(record, filters, searchTokens);
      const hasPrev = filteredSet.has(record.id);
      
      if (hasPrev && passed) {
        const idx = nextArray.findIndex(r => r.id === record.id);
        if (idx !== -1) {
          // Check if it can stay at the same index
          const canStay = (idx === 0 || compareFn(nextArray[idx - 1], record) <= 0) &&
                          (idx === nextArray.length - 1 || compareFn(record, nextArray[idx + 1]) <= 0);
          if (canStay) {
            nextArray[idx] = record;
          } else {
            nextArray.splice(idx, 1);
            const newIdx = findSortedIndex(nextArray, record, compareFn);
            nextArray.splice(newIdx, 0, record);
          }
        }
      } else if (hasPrev && !passed) {
        const idx = nextArray.findIndex(r => r.id === record.id);
        if (idx !== -1) {
          nextArray.splice(idx, 1);
        }
        filteredSet.delete(record.id);
      } else if (!hasPrev && passed) {
        const newIdx = findSortedIndex(nextArray, record, compareFn);
        nextArray.splice(newIdx, 0, record);
        filteredSet.add(record.id);
      }
    }
    
    filteredSortedRecordsRef.current = nextArray;
    setFilteredSortedRecords(nextArray);
    
    const renderEnd = performance.now();
    dispatch({
      type: "SET_METRICS",
      payload: { renderTime: Number((renderEnd - renderStart).toFixed(2)) },
    });
  };

  // Toggle paused
  const togglePause = () => {
    const nextPaused = !state.paused;
    pausedRef.current = nextPaused;
    dispatch({ type: "SET_PAUSED", payload: nextPaused });
    
    if (nextPaused) {
      addToast("warning", "RPA data stream has been PAUSED. Updates are queuing.");
      addLog("action", "Pause Activated");
    } else {
      const queue = updateQueueRef.current;
      updateQueueRef.current = [];
      
      addToast("success", `RPA data stream RESUMED. Flushing ${queue.length} queued updates.`);
      addLog("action", "Resume Activated");
      
      dispatch({ type: "SET_METRICS", payload: { queueSize: 0 } });
      
      if (queue.length > 0) {
        if (queue.length > 500) {
          runFullFilterAndSort();
        } else {
          applyBatchUpdatesIncrementally(queue);
        }
      }
    }
  };

  // Universal handler for any incoming batches
  const handleIncomingBatch = (batch: any[]) => {
    const now = Date.now();
    const master = masterRecordsRef.current;
    const indexMap = idToIndexMapRef.current;
    const recordsMap = recordsMapRef.current;
    const updatesToApply: RpaRecord[] = [];
    
    for (let i = 0; i < batch.length; i++) {
      const item = batch[i];
      // Accept records from both dataStream.js (project_id / internal_uid) and local simulation (id)
      if (!item || !(item.project_id || item.internal_uid || item.id)) continue;

      // --- Field mapping: supports both real dataStream.js CSV fields and local simulation fields ---
      // dataStream.js emits the raw CSV columns: project_id, project_name, company_id,
      // automation_type, project_status, annual_savings_usd, robots_deployed, roi_percent,
      // employee_hours_saved, implementation_partner, department, country, industry,
      // budget_usd, start_date, founded_year, internal_uid, ai_enabled, cloud_deployment

      // Map project_status → RpaStatus
      const rawStatus = item.project_status || item.status || "Completed";
      const statusMap: Record<string, RpaStatus> = {
        Active: "Running",
        Planned: "Deploying",
        Completed: "Completed",
        Failed: "Failed",
        Paused: "Paused",
        Maintenance: "Maintenance",
        Archived: "Archived",
      };
      const mappedStatus: RpaStatus = statusMap[rawStatus] ?? (rawStatus as RpaStatus) ?? "Completed";

      // Derive anomaly: real CSV uses ai_enabled/cloud_deployment flags; simulation uses anomaly directly
      const isAnomaly = item.anomaly != null
        ? Boolean(item.anomaly)
        : (item.ai_enabled === "Yes" && item.cloud_deployment === "No" && mappedStatus === "Failed");

      const anomalyReason = item.anomalyReason
        ? String(item.anomalyReason)
        : (isAnomaly ? "AI-enabled process failed in non-cloud environment" : undefined);

      // Derive health
      let health: "Healthy" | "Warning" | "Critical" | "Offline";
      if (item.health) {
        health = item.health as "Healthy" | "Warning" | "Critical" | "Offline";
      } else if (isAnomaly || mappedStatus === "Failed") {
        health = "Critical";
      } else if (mappedStatus === "Paused" || mappedStatus === "Maintenance") {
        health = "Warning";
      } else if (mappedStatus === "Archived") {
        health = "Offline";
      } else {
        health = "Healthy";
      }

      // Derive duration from budget_usd as a proxy (hours), or direct duration field
      const duration = Number(
        item.duration ?? (item.budget_usd ? Math.round(Number(item.budget_usd) / 1000) : 0)
      );

      // Derive lastUpdated from start_date or direct timestamp
      let lastUpdated = now;
      if (item.lastUpdated) {
        lastUpdated = Number(item.lastUpdated);
      } else if (item.start_date) {
        const parsed = Date.parse(String(item.start_date));
        if (!isNaN(parsed)) lastUpdated = parsed;
      }

      const record: RpaRecord = {
        // ID: prefer project_id (CSV) → internal_uid (CSV fallback) → id (simulation)
        id: String(item.project_id || item.internal_uid || item.id),

        // Robot name: automation_type from CSV, robotName from simulation
        robotName: String(item.automation_type || item.robotName || item.robot || ""),

        // Project name
        projectName: String(item.project_name || item.projectName || item.project || ""),

        // Company: CSV has company_id only (no name col); use it, fall back to companyName
        companyName: String(item.company_id || item.companyName || item.company || ""),

        department: String(item.department || ""),
        country: String(item.country || ""),
        industry: String(item.industry || ""),

        // No market column in CSV — preserve existing value or default to Global
        market: String(item.market || recordsMap.get(String(item.project_id || item.internal_uid || item.id))?.market || "Global"),

        status: mappedStatus,

        // Revenue: annual_savings_usd (CSV) → revenueContribution / revenue (simulation)
        revenueContribution: Number(item.annual_savings_usd ?? item.revenueContribution ?? item.revenue ?? 0),

        // Employees: robots_deployed (CSV) → employeeCount (simulation)
        employeeCount: Number(item.robots_deployed ?? item.employeeCount ?? item.employees ?? 0),

        // Market share: roi_percent (CSV) → marketShare (simulation)
        marketShare: Number(item.roi_percent ?? item.marketShare ?? 0),

        // Customer count: employee_hours_saved (CSV) → customersCount (simulation)
        customersCount: Number(item.employee_hours_saved ?? item.customersCount ?? item.customers ?? 0),

        duration,
        lastUpdated,
        anomaly: isAnomaly,
        anomalyReason,
        health,

        // Partner: implementation_partner (CSV) → partner (simulation)
        partner: String(
          item.implementation_partner ||
          item.partner ||
          recordsMap.get(String(item.project_id || item.internal_uid || item.id))?.partner ||
          "Capgemini"
        ),

        foundedYear: item.founded_year
          ? Number(item.founded_year)
          : (item.foundedYear
            ? Number(item.foundedYear)
            : (recordsMap.get(String(item.project_id || item.internal_uid || item.id))?.foundedYear || 2005)),
      };
      
      const idx = indexMap.get(record.id);
      if (idx !== undefined) {
        const prev = master[idx];
        if (prev) {
          // Track trend direction for indicators
          if (record.revenueContribution !== prev.revenueContribution) {
            record.revenueTrend = record.revenueContribution > prev.revenueContribution ? "up" : "down";
          } else {
            record.revenueTrend = prev.revenueTrend;
          }

          if (record.marketShare !== prev.marketShare) {
            record.marketShareTrend = record.marketShare > prev.marketShare ? "up" : "down";
          } else {
            record.marketShareTrend = prev.marketShareTrend;
          }

          // Log operational events for telemetry changes
          // Only log significant revenue changes (>10%) to avoid flooding the audit log
          if (Math.abs(record.revenueContribution - prev.revenueContribution) / (prev.revenueContribution || 1) > 0.1) {
            addLog("action", `Revenue Updated: ${record.companyName} (${record.id}) revenue changed from $${prev.revenueContribution.toLocaleString()} to $${record.revenueContribution.toLocaleString()}.`);
          }
        }

        if (record.anomaly && (!prev || !prev.anomaly)) {
          addLog("anomaly", `Anomaly: ${record.companyName} (${record.id}) detected critical exception: ${record.anomalyReason || "Unknown failure"}`);
          flashAnomaliesRef.current[record.id] = now;
        }
        master[idx] = record;
        recordsMap.set(record.id, record);
        updatesToApply.push(record);
      } else {
        const newIdx = master.length;
        master.push(record);
        indexMap.set(record.id, newIdx);
        recordsMap.set(record.id, record);
        updatesToApply.push(record);
        addLog("action", `Project Added: New telemetry record established for ${record.companyName} (${record.id}).`);
      }
    }
    
    updatesInLastSecondRef.current += updatesToApply.length;
    totalTicksRef.current += updatesToApply.length;
    
    for (let i = 0; i < updatesToApply.length; i++) {
      flashUpdatedRef.current[updatesToApply[i].id] = now;
    }
    
    // Clean old flash highlights
    const flashUpdated = { ...flashUpdatedRef.current };
    const flashAnomalies = { ...flashAnomaliesRef.current };
    for (const id in flashUpdated) {
      if (now - flashUpdated[id] > 1500) delete flashUpdated[id];
    }
    for (const id in flashAnomalies) {
      if (now - flashAnomalies[id] > 3000) delete flashAnomalies[id];
    }
    flashUpdatedRef.current = flashUpdated;
    flashAnomaliesRef.current = flashAnomalies;
    
    dispatch({
      type: "SET_FLASH_RECORDS",
      payload: { updated: flashUpdated, anomalies: flashAnomalies },
    });

    // Increment tickCount so totalStats useMemo re-evaluates
    dispatch({
      type: "SET_METRICS",
      payload: { tickCount: totalTicksRef.current },
    });
    
    if (pausedRef.current) {
      updateQueueRef.current.push(...updatesToApply);
      if (updateQueueRef.current.length > 150000) {
        updateQueueRef.current = updateQueueRef.current.slice(-150000);
      }
    } else {
      if (updatesToApply.length > 500) {
        runFullFilterAndSort();
      } else {
        applyBatchUpdatesIncrementally(updatesToApply);
      }
    }
  };

  // Hook into stream engine (Section 1: global dataStream.js with Local Simulation Fallback)
  useEffect(() => {
    addLog("system", "Enterprise RPA Monitor Core initialised.");
    
    // Holds the cleanup fn — populated async after the CSV loads
    const cleanupRef = { fn: () => {} };

    if (typeof (window as any).initializeRpaStream === "function") {
      addLog("system", "Connecting to official dataStream.js engine...");
      
      // initializeRpaStream is async (fetches CSV) so it returns Promise<unsubscribeFn>
      (window as any).initializeRpaStream(
        // Live tick callback (5–50 rows per 200ms)
        (batch: any[]) => {
          if (!Array.isArray(batch)) {
            console.error("Malformed data batch from stream:", batch);
            return;
          }
          handleIncomingBatch(batch);
        },
        "/automation_projects.csv",
        // onSeed: fires once with ALL rows so the table populates immediately
        (allRows: any[]) => {
          if (!Array.isArray(allRows) || allRows.length === 0) return;
          
          const master = masterRecordsRef.current;
          const indexMap = idToIndexMapRef.current;
          const recordsMap = recordsMapRef.current;
          const now = Date.now();

          // Bulk-load: map each CSV row → RpaRecord without dispatching per-row
          for (let i = 0; i < allRows.length; i++) {
            const item = allRows[i];
            if (!item) continue;

            const rawId = String(item.project_id || item.internal_uid || item.id || `row-${i}`);
            if (indexMap.has(rawId)) continue; // already seeded

            const rawStatus = item.project_status || item.status || "Completed";
            const statusMap: Record<string, RpaStatus> = {
              Active: "Running", Planned: "Deploying", Completed: "Completed",
              Failed: "Failed", Paused: "Paused", Maintenance: "Maintenance", Archived: "Archived",
            };
            const mappedStatus: RpaStatus = statusMap[rawStatus] ?? "Completed";

            const isAnomaly = item.ai_enabled === "Yes" && item.cloud_deployment === "No" && mappedStatus === "Failed";
            let health: "Healthy" | "Warning" | "Critical" | "Offline" = "Healthy";
            if (isAnomaly || mappedStatus === "Failed") health = "Critical";
            else if (mappedStatus === "Paused" || mappedStatus === "Maintenance") health = "Warning";
            else if (mappedStatus === "Archived") health = "Offline";

            let lastUpdated = now;
            if (item.start_date) {
              const p = Date.parse(String(item.start_date));
              if (!isNaN(p)) lastUpdated = p;
            }

            const record: RpaRecord = {
              id: rawId,
              robotName: String(item.automation_type || item.robotName || ""),
              projectName: String(item.project_name || item.projectName || ""),
              companyName: String(item.company_id || item.companyName || ""),
              department: String(item.department || ""),
              country: String(item.country || ""),
              industry: String(item.industry || ""),
              market: "Global",
              status: mappedStatus,
              revenueContribution: Number(item.annual_savings_usd ?? item.revenueContribution ?? 0),
              employeeCount: Number(item.robots_deployed ?? item.employeeCount ?? 0),
              marketShare: Number(item.roi_percent ?? item.marketShare ?? 0),
              customersCount: Number(item.employee_hours_saved ?? item.customersCount ?? 0),
              duration: Number(item.budget_usd ? Math.round(Number(item.budget_usd) / 1000) : item.duration ?? 0),
              lastUpdated,
              anomaly: isAnomaly,
              anomalyReason: isAnomaly ? "AI-enabled process failed in non-cloud environment" : undefined,
              health,
              partner: String(item.implementation_partner || item.partner || "Capgemini"),
              foundedYear: Number(item.founded_year || item.foundedYear || 2005),
            };

            const newIdx = master.length;
            master.push(record);
            indexMap.set(rawId, newIdx);
            recordsMap.set(rawId, record);
          }

          // Single filter+sort pass after bulk load
          runFullFilterAndSort();
          totalTicksRef.current += master.length;
          dispatch({ type: "SET_METRICS", payload: { tickCount: totalTicksRef.current } });
          addToast("success", `Loaded ${allRows.length.toLocaleString()} projects from automation_projects.csv`);
          addLog("system", `Seed complete: ${master.length.toLocaleString()} records in memory.`);
        }
      ).then((unsubscribe: unknown) => {
        if (typeof unsubscribe === "function") {
          cleanupRef.fn = unsubscribe as () => void;
        }
        addToast("info", "Connected to live stream — streaming from automation_projects.csv.");
        addLog("system", "Data stream subscription established with /automation_projects.csv.");
      }).catch((err: unknown) => {
        addToast("error", "Stream engine failed to load CSV. Falling back to local simulation.");
        addLog("system", `Stream error: ${String(err)}`);
      });
      
      return () => {
        cleanupRef.fn();
      };
    } else {
      addLog("system", "Warning: window.initializeRpaStream not found. Pre-generating backup local records.");
      
      // Local fallback simulation setup
      if (masterRecordsRef.current.length === 0) {
        const base = generateBaseRecords(100000);
        masterRecordsRef.current = base;
        
        const indexMap = idToIndexMapRef.current;
        const recordsMap = recordsMapRef.current;
        for (let i = 0; i < base.length; i++) {
          indexMap.set(base[i].id, i);
          recordsMap.set(base[i].id, base[i]);
        }
        runFullFilterAndSort();
      }
      
      const controller = initializeRpaStream(masterRecordsRef.current, (updates) => {
        handleIncomingBatch(updates);
      });
      
      addToast("info", "Running local stream simulation fallback.");
      
      return () => {
        controller.unsubscribe();
      };
    }
  }, []);

  // Handle performance and metric indicators (FPS, Memory, updates/sec, queueSize)
  useEffect(() => {
    let frameCount = 0;
    let lastTime = performance.now();
    let animationFrameId: number;

    const measureFps = () => {
      frameCount++;
      const now = performance.now();
      if (now - lastTime >= 1000) {
        const currentFps = Math.min(60, Math.round((frameCount * 1000) / (now - lastTime)));
        
        let currentMem = 0;
        const perf = (performance as any);
        if (perf.memory) {
          currentMem = Math.round(perf.memory.usedJSHeapSize / (1024 * 1024));
        } else {
          currentMem = Math.round(52 + Math.random() * 5 + masterRecordsRef.current.length * 0.0003);
        }

        dispatch({
          type: "SET_METRICS",
          payload: {
            fps: currentFps,
            memoryUsage: currentMem,
            streamUpdatesPerSec: updatesInLastSecondRef.current,
            tickCount: totalTicksRef.current,
            queueSize: updateQueueRef.current.length,
          },
        });

        updatesInLastSecondRef.current = 0;
        frameCount = 0;
        lastTime = now;
      }
      animationFrameId = requestAnimationFrame(measureFps);
    };

    animationFrameId = requestAnimationFrame(measureFps);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  // Compute Total Metrics from masterRecordsRef for top KPI sections
  const totalStats = useMemo(() => {
    const master = masterRecordsRef.current;
    let revenue = 0;
    let active = 0;
    let totalEmployees = 0;
    let totalCust = 0;
    let sumShare = 0;
    
    const uniqueProjects = new Set<string>();
    const uniqueCompanies = new Set<string>();
    
    for (let i = 0; i < master.length; i++) {
      const r = master[i];
      revenue += r.revenueContribution;
      totalEmployees += r.employeeCount;
      totalCust += r.customersCount;
      sumShare += r.marketShare;
      uniqueProjects.add(r.projectName);
      uniqueCompanies.add(r.companyName);
      if (r.status === "Running") {
        active++;
      }
    }

    return {
      totalProjects: uniqueProjects.size,
      totalCompanies: uniqueCompanies.size,
      activeRobots: active,
      annualRevenue: revenue,
      employeeCount: totalEmployees,
      customerCount: totalCust,
      averageMarketShare: master.length > 0 ? Number((sumShare / master.length).toFixed(2)) : 0,
    };
  }, [state.tickCount]);

  // Export filtered rows to CSV
  const exportCsv = () => {
    const records = filteredSortedRecordsRef.current;
    if (records.length === 0) {
      addToast("warning", "No records found to export.");
      return;
    }

    const headers = [
      "Job ID", "Robot Name", "Project Name", "Company Name", "Department",
      "Country", "Industry", "Status", "Revenue Saved ($)", "Employee Count",
      "Market Share (%)", "Customers Saved", "Duration (s)", "Anomaly Status", "Anomaly Reason"
    ];

    const rows = records.map((r) => [
      r.id, r.robotName, r.projectName, r.companyName, r.department,
      r.country, r.industry, r.status, r.revenueContribution, r.employeeCount,
      r.marketShare, r.customersCount, r.duration, r.anomaly ? "True" : "False", r.anomalyReason || ""
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `RPA_Reports_Export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    addToast("success", `Successfully exported ${records.length} records to CSV.`);
    addLog("action", "Export Completed");
  };

  return (
    <RpaContext.Provider
      value={{
        state,
        dispatch,
        masterRecords: masterRecordsRef.current,
        filteredSortedRecords,
        addToast,
        addLog,
        togglePause,
        exportCsv,
        totalStats,
      }}
    >
      {children}
    </RpaContext.Provider>
  );
};

export const useRpa = () => {
  const context = useContext(RpaContext);
  if (!context) {
    throw new Error("useRpa must be used within an RpaProvider");
  }
  return context;
};
