/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type RpaStatus = "Running" | "Paused" | "Deploying" | "Failed" | "Completed" | "Maintenance" | "Archived" | "Success" | "Idle" | "Blocked";

export interface RpaRecord {
  id: string;
  robotName: string;
  projectName: string;
  companyName: string;
  department: string;
  country: string;
  industry: string;
  market: string;
  status: RpaStatus;
  revenueContribution: number;
  employeeCount: number;
  marketShare: number;
  customersCount: number;
  duration: number; // seconds
  lastUpdated: number; // timestamp
  anomaly: boolean;
  anomalyReason?: string;
  health?: "Healthy" | "Warning" | "Critical" | "Offline";
  partner?: string;
  foundedYear?: number;
  revenueTrend?: "up" | "down";
  marketShareTrend?: "up" | "down";
}

export interface SortColumn {
  columnId: keyof RpaRecord;
  direction: "asc" | "desc";
}

export interface FilterState {
  departments: string[];
  countries: string[];
  industries: string[];
  markets: string[];
  companies: string[];
  status: RpaStatus[];
  minRevenue: number;
  maxRevenue: number;
  minEmployees: number;
  maxEmployees: number;
  minMarketShare: number;
  maxMarketShare: number;
}

export interface SettingsState {
  theme: "dark" | "dim" | "light";
  animationEnabled: boolean;
  performanceMode: boolean;
  compactMode: boolean;
  virtualizationOverscan: number;
  density: "compact" | "normal" | "spacious";
  columnVisibility: Record<string, boolean>;
  columnPinning: Record<string, "left" | "right" | null>;
  columnWidths: Record<string, number>;
  hiddenPanels: string[];
}

export interface ToastNotification {
  id: string;
  type: "info" | "success" | "warning" | "error" | "anomaly";
  message: string;
  timestamp: Date;
}

export interface AuditLog {
  id: string;
  timestamp: Date;
  type: "system" | "anomaly" | "action";
  message: string;
}
