/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RpaRecord, RpaStatus } from "../types";

const DEPARTMENTS = ["Finance", "HR", "Operations", "Legal", "IT", "Supply Chain", "Sales", "Customer Care"];
const COUNTRIES = ["United States", "United Kingdom", "Germany", "Japan", "India", "Canada", "Australia", "France", "Brazil", "Singapore"];
const INDUSTRIES = ["Banking", "Healthcare", "Energy", "Tech", "Retail", "Automotive", "Telecom", "Aerospace"];
const MARKETS = ["North America", "Europe", "APAC", "LATAM", "Global"];
const COMPANIES = [
  "Microsoft", "Google", "Apple", "Amazon", "Meta", "Netflix", "Tesla", "NVIDIA", "Intel", "AMD",
  "Pfizer", "Moderna", "Chevron", "ExxonMobil", "Goldman Sachs", "JPMorgan", "Walmart", "Target",
  "Boeing", "Lockheed Martin", "Salesforce", "ServiceNow", "Snowflake", "Adobe", "Siemens", "SAP",
  "Toyota", "Honda", "Bosch", "General Electric", "AstraZeneca", "Novartis", "L'Oreal", "Nestle"
];
const PROJECTS = [
  "Invoice Extraction", "SAP Purchase Order Audit", "Customer CRM Sync", "Inventory Reconciliation", 
  "Employee Provisioning", "Payroll Run", "IT Incident Auto-Triage", "Tax Compliance Reporting",
  "Sales Lead Verification", "Logistics Routing Optimization", "Vendor KYC Audit", "Server Log Parsing",
  "Legacy Migration Scraping", "Underwriting Risk scoring", "Claims Verification API"
];
const ROBOT_NAMES = ["Sentinel-9", "Alpha-Bot", "Beta-Bot", "Gamma-X", "Delta-Flow", "OmniScribe", "Optimus-RPA", "HyperCycle-01", "Nexus-Grid"];
const PARTNERS = ["Capgemini", "Accenture", "Deloitte", "PwC", "EY", "Infosys", "Cognizant", "Wipro"];

/**
 * Generates 100,000 baseline records deterministically for performance and memory optimization.
 */
export function generateBaseRecords(count: number = 100000): RpaRecord[] {
  const records: RpaRecord[] = new Array(count);
  const now = Date.now();
  
  for (let i = 0; i < count; i++) {
    const depIndex = i % DEPARTMENTS.length;
    const countryIndex = i % COUNTRIES.length;
    const indIndex = i % INDUSTRIES.length;
    const marketIndex = i % MARKETS.length;
    const compIndex = i % COMPANIES.length;
    const projIndex = i % PROJECTS.length;
    const robotIndex = i % ROBOT_NAMES.length;
    
    // Status distribution: Running, Paused, Deploying, Failed, Completed, Maintenance, Archived
    const statMod = i % 100;
    let status: RpaStatus = "Completed";
    if (statMod < 4) status = "Failed";
    else if (statMod < 8) status = "Paused";
    else if (statMod < 12) status = "Deploying";
    else if (statMod < 16) status = "Maintenance";
    else if (statMod < 20) status = "Archived";
    else if (statMod < 40) status = "Running";
    
    const anomaly = status === "Failed" && (i % 3 === 0);
    const anomalyReason = anomaly 
      ? ["Target UI element matching timed out", "Memory limit exceeded (95%)", "OAuth token expired", "Host environment unreachable"][i % 4] 
      : undefined;

    let health: "Healthy" | "Warning" | "Critical" | "Offline" = "Healthy";
    if (anomaly || status === "Failed") health = "Critical";
    else if (status === "Paused" || status === "Maintenance") health = "Warning";
    else if (status === "Archived") health = "Offline";

    records[i] = {
      id: `RPA-${(i + 1).toString().padStart(6, "0")}`,
      robotName: `${ROBOT_NAMES[robotIndex]}-${(i % 12) + 1}`,
      projectName: PROJECTS[projIndex],
      companyName: COMPANIES[compIndex],
      department: DEPARTMENTS[depIndex],
      country: COUNTRIES[countryIndex],
      industry: INDUSTRIES[indIndex],
      market: MARKETS[marketIndex],
      status,
      revenueContribution: ((i % 100) * 12500) + 15000 + (i % 7) * 350,
      employeeCount: ((i % 80) * 450) + 120,
      marketShare: Number(((i % 50) * 1.8 + 0.5).toFixed(2)),
      customersCount: ((i % 90) * 180) + 40,
      duration: (i % 1200) + 15,
      lastUpdated: now - (i % 1000) * 10000,
      anomaly,
      anomalyReason,
      health,
      partner: PARTNERS[i % PARTNERS.length],
      foundedYear: 1980 + (i % 45)
    };
  }
  
  return records;
}

/**
 * Interface to control RPA stream
 */
export interface RpaStreamController {
  unsubscribe: () => void;
  setBatchSize: (size: number) => void;
  getBatchSize: () => number;
}

/**
 * Initializes RPA Stream and fires batch updates every 200ms
 */
export function initializeRpaStream(
  baseRecords: RpaRecord[],
  onBatch: (updates: RpaRecord[]) => void,
  initialBatchSize: number = 30
): RpaStreamController {
  let currentBatchSize = initialBatchSize;
  const count = baseRecords.length;
  
  const intervalId = setInterval(() => {
    const updates: RpaRecord[] = [];
    const now = Date.now();
    
    // Pick currentBatchSize random indices to update
    for (let k = 0; k < currentBatchSize; k++) {
      const idx = Math.floor(Math.random() * count);
      const record = baseRecords[idx];
      if (!record) continue;
      
      // Mutate slightly or update duration & lastUpdated
      const newDuration = record.duration + Math.floor(Math.random() * 5) + 1;
      
      // Sometimes change status
      let newStatus = record.status;
      const statRand = Math.random();
      if (statRand < 0.15) {
        // Transition state
        const statuses: RpaStatus[] = ["Running", "Paused", "Deploying", "Failed", "Completed", "Maintenance", "Archived"];
        newStatus = statuses[Math.floor(Math.random() * statuses.length)];
      }
      
      const newAnomaly = newStatus === "Failed" && Math.random() < 0.6;
      let newAnomalyReason = record.anomalyReason;
      if (newAnomaly && !record.anomaly) {
        newAnomalyReason = ["Target UI element matching timed out", "Memory limit exceeded (95%)", "OAuth token expired", "Host environment unreachable"][Math.floor(Math.random() * 4)];
      } else if (!newAnomaly) {
        newAnomalyReason = undefined;
      }

      // Slightly update revenue or marketShare to simulate dynamic financial indicators
      const newRevenue = record.revenueContribution + (Math.random() > 0.5 ? 50000 : -25000);
      const newMarketShare = Math.min(100, Math.max(0.1, Number((record.marketShare + (Math.random() > 0.5 ? 0.25 : -0.25)).toFixed(2))));
      const newEmployeeCount = Math.max(10, record.employeeCount + (Math.random() > 0.5 ? 5 : -3));

      let newHealth: "Healthy" | "Warning" | "Critical" | "Offline" = "Healthy";
      if (newAnomaly || newStatus === "Failed") newHealth = "Critical";
      else if (newStatus === "Paused" || newStatus === "Maintenance") newHealth = "Warning";
      else if (newStatus === "Archived") newHealth = "Offline";

      // Create updated clone
      updates.push({
        ...record,
        status: newStatus,
        duration: newDuration,
        lastUpdated: now,
        anomaly: newAnomaly,
        anomalyReason: newAnomalyReason,
        revenueContribution: newRevenue,
        marketShare: newMarketShare,
        employeeCount: newEmployeeCount,
        health: newHealth,
      });
    }
    
    onBatch(updates);
  }, 200);
  
  return {
    unsubscribe: () => clearInterval(intervalId),
    setBatchSize: (size: number) => { currentBatchSize = size; },
    getBatchSize: () => currentBatchSize
  };
}
