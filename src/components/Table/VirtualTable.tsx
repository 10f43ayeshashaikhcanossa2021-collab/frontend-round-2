/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect, useMemo, useCallback } from "react";
import { useRpa } from "../../context/RpaContext";
import { RpaRecord, RpaStatus } from "../../types";
import { formatCurrencyCompact, formatPercent, formatNumberCompact, formatTime, formatDuration, formatInteger } from "../../utils/format";
import { ArrowUp, ArrowDown, Pin, PinOff, EyeOff, MoreVertical, AlertTriangle } from "lucide-react";

interface HeaderCellProps {
  columnId: keyof RpaRecord;
  label: string;
  width: number;
  isSorted: "asc" | "desc" | null;
  sortIndex: number;
  pinned: "left" | "right" | null;
  leftOffset?: number;
  rightOffset?: number;
  onSort: (columnId: keyof RpaRecord, multi: boolean) => void;
  onResizeStart: (columnId: keyof RpaRecord, e: React.MouseEvent) => void;
  onPin: (columnId: keyof RpaRecord, side: "left" | "right" | null) => void;
  onHide: (columnId: keyof RpaRecord) => void;
}

const HeaderCell: React.FC<HeaderCellProps> = React.memo(({
  columnId,
  label,
  width,
  isSorted,
  sortIndex,
  pinned,
  leftOffset = 0,
  rightOffset = 0,
  onSort,
  onResizeStart,
  onPin,
  onHide,
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const clickOutside = (e: MouseEvent) => {
      if (showMenu && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    };
    document.addEventListener("mousedown", clickOutside);
    return () => document.removeEventListener("mousedown", clickOutside);
  }, [showMenu]);

  const handleHeaderClick = (e: React.MouseEvent) => {
    // If clicking on menus/resizers, don't sort
    if ((e.target as HTMLElement).closest(".no-sort")) return;
    onSort(columnId, e.shiftKey);
  };

  const stickyStyle: React.CSSProperties = {
    width: `${width}px`,
    minWidth: `${width}px`,
    maxWidth: `${width}px`,
  };

  if (pinned === "left") {
    stickyStyle.position = "sticky";
    stickyStyle.left = `${leftOffset}px`;
    stickyStyle.zIndex = 20;
  } else if (pinned === "right") {
    stickyStyle.position = "sticky";
    stickyStyle.right = `${rightOffset}px`;
    stickyStyle.zIndex = 20;
  }

  return (
    <div
      style={stickyStyle}
      onClick={handleHeaderClick}
      className={`
        relative flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-400 select-none cursor-pointer hover:bg-zinc-800/80 hover:text-zinc-200 transition-colors group h-full
        ${pinned ? "shadow-sm z-10" : ""}
        ${pinned === "left" ? "border-r border-zinc-800" : ""}
        ${pinned === "right" ? "border-l border-zinc-800" : ""}
      `}
    >
      <div className="flex items-center gap-1.5 truncate">
        <span className="truncate">{label}</span>
        {isSorted && (
          <div className="flex items-center text-sky-400">
            {isSorted === "asc" ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />}
            {sortIndex > 1 && <span className="text-[9px] font-bold bg-sky-950/60 px-1 rounded ml-0.5">{sortIndex}</span>}
          </div>
        )}
      </div>

      <div className="flex items-center no-sort">
        {/* Dropdown Menu */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-zinc-500 hover:text-zinc-200 hover:bg-zinc-700 transition-opacity"
            title="Column options"
          >
            <MoreVertical className="w-3.5 h-3.5" />
          </button>

          {showMenu && (
            <div className="absolute right-0 top-6 w-44 bg-zinc-950 border border-zinc-800 rounded-lg shadow-xl py-1.5 z-50 text-left">
              <button
                onClick={() => {
                  onPin(columnId, pinned === "left" ? null : "left");
                  setShowMenu(false);
                }}
                className="w-full px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 flex items-center gap-2"
              >
                <Pin className="w-3.5 h-3.5 text-zinc-400" />
                {pinned === "left" ? "Unpin Column" : "Pin Left"}
              </button>
              <button
                onClick={() => {
                  onPin(columnId, pinned === "right" ? null : "right");
                  setShowMenu(false);
                }}
                className="w-full px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 flex items-center gap-2"
              >
                <Pin className="w-3.5 h-3.5 text-zinc-400" />
                {pinned === "right" ? "Unpin Column" : "Pin Right"}
              </button>
              <button
                onClick={() => {
                  onHide(columnId);
                  setShowMenu(false);
                }}
                className="w-full px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 flex items-center gap-2 border-t border-zinc-900 mt-1"
              >
                <EyeOff className="w-3.5 h-3.5 text-zinc-400" />
                Hide Column
              </button>
            </div>
          )}
        </div>

        {/* Resize Handle */}
        <div
          onMouseDown={(e) => {
            e.stopPropagation();
            onResizeStart(columnId, e);
          }}
          className="absolute right-0 top-0 bottom-0 w-1 bg-transparent hover:bg-sky-500/50 cursor-col-resize active:bg-sky-500 z-30 transition-colors"
        />
      </div>
    </div>
  );
});

HeaderCell.displayName = "HeaderCell";

interface VirtualTableProps {
  onRowInspect?: (record: RpaRecord) => void;
}

export const VirtualTable: React.FC<VirtualTableProps> = React.memo(({ onRowInspect }) => {
  const { state, filteredSortedRecords, dispatch, addToast, addLog } = useRpa();
  const { columnVisibility, columnPinning, columnWidths, density, virtualizationOverscan } = state.settings;

  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(500);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);

  // Resize container dynamically
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerHeight(entry.contentRect.height || 500);
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Row heights based on density settings
  const rowHeight = useMemo(() => {
    switch (density) {
      case "compact": return 32;
      case "spacious": return 52;
      case "normal":
      default:
        return 42;
    }
  }, [density]);

  // Handle scrolling
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  };

  // Define columns array in a stable order
  const columnsList: { id: keyof RpaRecord; label: string }[] = useMemo(() => [
    { id: "id", label: "Internal UID" },
    { id: "companyName", label: "Company" },
    { id: "country", label: "Country" },
    { id: "industry", label: "Industry" },
    { id: "department", label: "Department" },
    { id: "revenueContribution", label: "Annual Savings (USD)" },
    { id: "employeeCount", label: "Robots Deployed" },
    { id: "customersCount", label: "Hours Saved" },
    { id: "marketShare", label: "ROI %" },
    { id: "projectName", label: "Automation Type" },
    { id: "status", label: "Project Status" },
    { id: "health", label: "Health" },
    { id: "lastUpdated", label: "Last Updated" },
    { id: "partner", label: "Partner" },
    { id: "foundedYear", label: "Founded Year" },
  ], []);

  // Visible, ordered columns (pinned left first, then unpinned, then pinned right)
  const visibleColumns = useMemo(() => {
    const list = columnsList.filter((col) => columnVisibility[col.id] !== false);
    
    const leftPinned = list.filter((col) => columnPinning[col.id] === "left");
    const unpinned = list.filter((col) => !columnPinning[col.id]);
    const rightPinned = list.filter((col) => columnPinning[col.id] === "right");
    
    return [...leftPinned, ...unpinned, ...rightPinned];
  }, [columnsList, columnVisibility, columnPinning]);

  // Calculate sticky coordinates
  const columnOffsets = useMemo(() => {
    const leftOffsets: Record<string, number> = {};
    const rightOffsets: Record<string, number> = {};
    
    // Left offsets (forward sweep)
    let leftAccum = 0;
    for (const col of visibleColumns) {
      if (columnPinning[col.id] === "left") {
        leftOffsets[col.id] = leftAccum;
        leftAccum += columnWidths[col.id] ?? 120;
      }
    }
    
    // Right offsets (backward sweep)
    let rightAccum = 0;
    const reversed = [...visibleColumns].reverse();
    for (const col of reversed) {
      if (columnPinning[col.id] === "right") {
        rightOffsets[col.id] = rightAccum;
        rightAccum += columnWidths[col.id] ?? 120;
      }
    }
    
    return { leftOffsets, rightOffsets, totalWidth: leftAccum + rightAccum + visibleColumns.filter(c => !columnPinning[c.id]).reduce((sum, c) => sum + (columnWidths[c.id] ?? 120), 0) };
  }, [visibleColumns, columnPinning, columnWidths]);

  // Virtualization Calculations with DOM Recycling
  const totalRows = filteredSortedRecords.length;
  const totalHeight = totalRows * rowHeight;
  
  const visibleStart = Math.max(0, Math.floor(scrollTop / rowHeight));
  const visibleEnd = Math.min(totalRows - 1, Math.floor((scrollTop + containerHeight) / rowHeight));
  
  const overscan = virtualizationOverscan ?? 15;
  const startIndex = Math.max(0, visibleStart - overscan);
  const endIndex = Math.min(totalRows - 1, visibleEnd + overscan);

  // Constant pool size of recycled rows based on viewport height and overscan
  const poolSize = useMemo(() => {
    return Math.min(totalRows, Math.ceil(containerHeight / rowHeight) + 12);
  }, [totalRows, containerHeight, rowHeight]);

  // Recycled rows mapping - stable index-to-record matching for in-place updates
  const recycledRows = useMemo(() => {
    const list = [];
    for (let i = 0; i < poolSize; i++) {
      const recordIndex = startIndex + ((i - (startIndex % poolSize) + poolSize) % poolSize);
      if (recordIndex < totalRows) {
        list.push({
          poolIndex: i,
          recordIndex,
          record: filteredSortedRecords[recordIndex],
        });
      }
    }
    return list;
  }, [startIndex, poolSize, filteredSortedRecords, totalRows]);

  // Sorting Handler
  const handleSort = useCallback((columnId: keyof RpaRecord, multi: boolean) => {
    const currentSorts = [...state.sorts];
    const existingIndex = currentSorts.findIndex((s) => s.columnId === columnId);
    
    if (multi) {
      // Multi-column sorting (Shift-click)
      if (existingIndex > -1) {
        const existing = currentSorts[existingIndex];
        if (existing.direction === "asc") {
          currentSorts[existingIndex] = { columnId, direction: "desc" };
        } else {
          currentSorts.splice(existingIndex, 1);
        }
      } else {
        currentSorts.push({ columnId, direction: "asc" });
      }
    } else {
      // Single-column sorting
      if (existingIndex > -1 && currentSorts.length === 1) {
        const existing = currentSorts[0];
        if (existing.direction === "asc") {
          currentSorts[0] = { columnId, direction: "desc" };
        } else {
          currentSorts.length = 0; // clear
        }
      } else {
        currentSorts.length = 0;
        currentSorts.push({ columnId, direction: "asc" });
      }
    }
    
    dispatch({ type: "SET_SORTS", payload: currentSorts });
    addLog("action", `Sorted data grid by [${currentSorts.map(s => `${String(s.columnId)} ${s.direction.toUpperCase()}`).join(", ") || "default ID"}]`);
  }, [state.sorts, dispatch, addLog]);

  // Resize Column Handler
  const handleResizeStart = useCallback((columnId: keyof RpaRecord, startEvent: React.MouseEvent) => {
    const startX = startEvent.clientX;
    const startWidth = columnWidths[columnId] ?? 120;
    
    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const newWidth = Math.max(50, startWidth + deltaX);
      dispatch({
        type: "UPDATE_SETTINGS",
        payload: {
          columnWidths: {
            ...columnWidths,
            [columnId]: newWidth,
          },
        },
      });
    };
    
    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
    
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  }, [columnWidths, dispatch]);

  // Pinning Handler
  const handlePin = useCallback((columnId: keyof RpaRecord, side: "left" | "right" | null) => {
    const newPinning = { ...columnPinning, [columnId]: side };
    dispatch({
      type: "UPDATE_SETTINGS",
      payload: { columnPinning: newPinning },
    });
    addToast("info", `Pinned column '${String(columnId)}' to ${side ? side : "scroll area"}.`);
  }, [columnPinning, dispatch]);

  // Hide Column Handler
  const handleHideColumn = useCallback((columnId: keyof RpaRecord) => {
    const newVis = { ...columnVisibility, [columnId]: false };
    dispatch({
      type: "UPDATE_SETTINGS",
      payload: { columnVisibility: newVis },
    });
    addToast("info", `Column '${String(columnId)}' hidden. Restore via advanced settings.`);
  }, [columnVisibility, dispatch]);

  // Keyboard navigation & Row Selection handler
  const handleRowClick = useCallback((id: string) => {
    setSelectedRowId(id);
    const record = filteredSortedRecords.find(r => r.id === id);
    if (record) {
      if (state.paused) {
        if (onRowInspect) {
          onRowInspect(record);
        }
      } else {
        addToast("info", "Pause the live stream before inspecting a project.");
      }
    }
  }, [filteredSortedRecords, state.paused, onRowInspect, addToast]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedRowId || filteredSortedRecords.length === 0) return;
      const currentIndex = filteredSortedRecords.findIndex((r) => r.id === selectedRowId);
      if (currentIndex === -1) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        const nextIdx = Math.min(filteredSortedRecords.length - 1, currentIndex + 1);
        setSelectedRowId(filteredSortedRecords[nextIdx].id);
        
        // Scroll into view if needed
        const nextScrollTop = nextIdx * rowHeight;
        if (containerRef.current && (nextScrollTop > scrollTop + containerHeight - rowHeight || nextScrollTop < scrollTop)) {
          containerRef.current.scrollTop = nextScrollTop - containerHeight / 2;
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prevIdx = Math.max(0, currentIndex - 1);
        setSelectedRowId(filteredSortedRecords[prevIdx].id);

        const prevScrollTop = prevIdx * rowHeight;
        if (containerRef.current && (prevScrollTop < scrollTop || prevScrollTop > scrollTop + containerHeight - rowHeight)) {
          containerRef.current.scrollTop = prevScrollTop - containerHeight / 2;
        }
      } else if (e.key === "Home") {
        e.preventDefault();
        setSelectedRowId(filteredSortedRecords[0].id);
        if (containerRef.current) containerRef.current.scrollTop = 0;
      } else if (e.key === "End") {
        e.preventDefault();
        setSelectedRowId(filteredSortedRecords[filteredSortedRecords.length - 1].id);
        if (containerRef.current) containerRef.current.scrollTop = totalHeight;
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const record = filteredSortedRecords[currentIndex];
        if (record) {
          if (state.paused) {
            if (onRowInspect) {
              onRowInspect(record);
            }
          } else {
            addToast("info", "Pause the live stream before inspecting a project.");
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedRowId, filteredSortedRecords, rowHeight, scrollTop, containerHeight, totalHeight, state.paused, onRowInspect, addToast]);

  // Style status badge
  const renderStatus = (status: RpaStatus) => {
    switch (status) {
      case "Running":
        return (
          <span className="inline-flex items-center gap-1 bg-emerald-950/70 border border-emerald-800 text-emerald-400 px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Running
          </span>
        );
      case "Paused":
        return (
          <span className="inline-flex items-center gap-1 bg-amber-950/70 border border-amber-800 text-amber-400 px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase">
            Paused
          </span>
        );
      case "Deploying":
        return (
          <span className="inline-flex items-center gap-1 bg-sky-950/70 border border-sky-800 text-sky-400 px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
            Deploying
          </span>
        );
      case "Failed":
        return (
          <span className="inline-flex items-center gap-1 bg-rose-950/85 border border-rose-800 text-rose-400 px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase animate-pulse">
            <AlertTriangle className="w-3 h-3 text-rose-400" />
            Failed
          </span>
        );
      case "Completed":
      case "Success":
        return (
          <span className="inline-flex items-center gap-1 bg-emerald-950/40 border border-emerald-800/60 text-emerald-400 px-2 py-0.5 rounded text-[10px] font-medium uppercase">
            Completed
          </span>
        );
      case "Maintenance":
        return (
          <span className="inline-flex items-center gap-1 bg-orange-950/70 border border-orange-800 text-orange-400 px-2 py-0.5 rounded text-[10px] font-medium uppercase">
            Maintenance
          </span>
        );
      case "Archived":
        return (
          <span className="inline-flex items-center gap-1 bg-zinc-800/80 border border-zinc-700 text-zinc-400 px-2 py-0.5 rounded text-[10px] font-medium uppercase">
            Archived
          </span>
        );
      case "Blocked":
        return (
          <span className="inline-flex items-center gap-1 bg-amber-950/70 border border-amber-800/80 text-amber-400 px-2 py-0.5 rounded text-[10px] font-medium uppercase">
            Blocked
          </span>
        );
      case "Idle":
      default:
        return (
          <span className="inline-flex items-center gap-1 bg-zinc-800 border border-zinc-700 text-zinc-400 px-2 py-0.5 rounded text-[10px] font-medium uppercase">
            {status}
          </span>
        );
    }
  };

  const renderHealth = (health?: string) => {
    switch (health) {
      case "Critical":
        return (
          <span className="inline-flex items-center bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold">
            Critical
          </span>
        );
      case "Warning":
        return (
          <span className="inline-flex items-center bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold">
            Warning
          </span>
        );
      case "Offline":
        return (
          <span className="inline-flex items-center bg-zinc-500/10 text-zinc-400 border border-zinc-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold">
            Offline
          </span>
        );
      case "Healthy":
      default:
        return (
          <span className="inline-flex items-center bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold">
            Healthy
          </span>
        );
    }
  };

  const renderCellContent = (record: RpaRecord, colId: keyof RpaRecord) => {
    const val = record[colId];
    if (val === undefined || val === null) return "-";
    
    switch (colId) {
      case "id":
        return <span className="font-mono text-zinc-300 font-medium">{val}</span>;
      case "status":
        return renderStatus(val as RpaStatus);
      case "health":
        return renderHealth(record.health);
      case "revenueContribution":
        return (
          <span className="font-mono font-medium flex items-center gap-1">
            <span className={record.revenueTrend === "up" ? "text-emerald-400" : record.revenueTrend === "down" ? "text-rose-400" : "text-emerald-500"}>
              {formatCurrencyCompact(val as number)}
            </span>
            {record.revenueTrend === "up" && <span className="text-emerald-400 text-[10px] animate-pulse">▲</span>}
            {record.revenueTrend === "down" && <span className="text-rose-400 text-[10px] animate-pulse">▼</span>}
          </span>
        );
      case "employeeCount":
        return (
          <span className="font-mono text-zinc-300 flex items-center gap-1.5">
            <span>{formatInteger(val as number)}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400/80 animate-ping" />
          </span>
        );
      case "marketShare":
        return (
          <span className="font-mono flex items-center gap-1 text-zinc-300">
            <span>{formatPercent(val as number)}</span>
            {record.marketShareTrend === "up" && <span className="text-emerald-400 text-[10px] animate-bounce">▲</span>}
            {record.marketShareTrend === "down" && <span className="text-rose-400 text-[10px] animate-bounce">▼</span>}
          </span>
        );
      case "customersCount":
        return <span className="font-mono text-zinc-300">{formatNumberCompact(val as number)}</span>;
      case "duration":
        return <span className="font-mono text-zinc-400">{formatDuration(val as number)}</span>;
      case "lastUpdated":
        return <span className="font-mono text-zinc-400">{formatTime(val as number)}</span>;
      case "anomaly":
        return record.anomaly ? (
          <div className="flex items-center gap-1.5 text-rose-400 bg-rose-950/40 px-2 py-0.5 rounded border border-rose-900/60 text-[10px]">
            <AlertTriangle className="w-3 h-3 flex-shrink-0" />
            <span className="truncate max-w-[120px]" title={record.anomalyReason}>{record.anomalyReason || "Anomaly"}</span>
          </div>
        ) : (
          <span className="text-zinc-500 text-xs">Clear</span>
        );
      default:
        return <span className="truncate block max-w-full text-zinc-200" title={String(val)}>{String(val)}</span>;
    }
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl">
      {/* Table Scroller Viewport */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-auto select-none relative"
        style={{ height: "100%", outline: "none" }}
        tabIndex={0}
        aria-label="RPA Data Grid Table"
      >
        {/* Master layout grid */}
        <div style={{ width: `${columnOffsets.totalWidth}px`, height: `${totalHeight + rowHeight}px` }} className="relative">
          
          {/* STICKY HEADER CONTAINER */}
          <div
            style={{ width: `${columnOffsets.totalWidth}px`, height: `${rowHeight}px` }}
            className="sticky top-0 z-30 flex border-b border-zinc-800 bg-zinc-950 select-none shadow-md h-10"
          >
            {visibleColumns.map((col) => {
              const sortInfo = state.sorts.find((s) => s.columnId === col.id);
              const sortIdx = state.sorts.findIndex((s) => s.columnId === col.id) + 1;
              return (
                <HeaderCell
                  key={col.id}
                  columnId={col.id}
                  label={col.label}
                  width={columnWidths[col.id] ?? 120}
                  isSorted={sortInfo ? sortInfo.direction : null}
                  sortIndex={sortIdx}
                  pinned={columnPinning[col.id] ?? null}
                  leftOffset={columnOffsets.leftOffsets[col.id]}
                  rightOffset={columnOffsets.rightOffsets[col.id]}
                  onSort={handleSort}
                  onResizeStart={handleResizeStart}
                  onPin={handlePin}
                  onHide={handleHideColumn}
                />
              );
            })}
          </div>

          {/* VIRTUAL BODY ROWS CONTAINER */}
          {totalRows === 0 ? (
            <div className="absolute inset-0 top-12 flex flex-col items-center justify-center text-zinc-500 gap-2">
              <EyeOff className="w-8 h-8 text-zinc-600" />
              <p className="text-sm font-medium">No records match the active criteria.</p>
              <button
                onClick={() => dispatch({ type: "RESET_FILTERS" })}
                className="text-xs text-sky-400 hover:underline"
              >
                Reset active filters
              </button>
            </div>
          ) : (
            <div
              style={{
                position: "absolute",
                left: 0,
                top: "40px",
                width: `${columnOffsets.totalWidth}px`,
                height: `${totalHeight}px`,
              }}
              className="relative"
            >
              {recycledRows.map(({ poolIndex, recordIndex, record }) => {
                if (!record) return null;
                const isSelected = record.id === selectedRowId;
                
                // Read flash flags
                const flashUpdate = state.recentlyUpdated[record.id];
                const flashAnomaly = state.recentlyAnomalies[record.id];
                
                let flashClass = "";
                if (flashAnomaly) {
                  flashClass = "bg-rose-950/35 border-y border-rose-700/50 text-rose-100 transition-all duration-300 animate-pulse";
                } else if (flashUpdate) {
                  flashClass = "bg-emerald-950/25 border-y border-emerald-800/40 text-emerald-100 transition-all duration-500";
                }

                return (
                  <div
                    key={poolIndex} // TRUE RECYCLED CONSTANT KEY
                    onClick={() => handleRowClick(record.id)}
                    style={{
                      position: "absolute",
                      left: 0,
                      top: `${recordIndex * rowHeight}px`,
                      height: `${rowHeight}px`,
                      width: `${columnOffsets.totalWidth}px`,
                    }}
                    className={`
                      flex border-b border-zinc-900/60 items-center transition-colors hover:bg-zinc-900/40 cursor-pointer text-xs
                      ${recordIndex % 2 === 0 ? "bg-zinc-950" : "bg-zinc-950/40"}
                      ${isSelected ? "bg-sky-950/20 border-y border-sky-800/60 text-sky-200 z-10" : ""}
                      ${flashClass}
                    `}
                  >
                    {visibleColumns.map((col) => {
                      const pin = columnPinning[col.id];
                      const width = columnWidths[col.id] ?? 120;
                      
                      const cellStyle: React.CSSProperties = {
                        width: `${width}px`,
                        minWidth: `${width}px`,
                        maxWidth: `${width}px`,
                        height: "100%",
                      };

                      if (pin === "left") {
                        cellStyle.position = "sticky";
                        cellStyle.left = `${columnOffsets.leftOffsets[col.id]}px`;
                        cellStyle.zIndex = 10;
                      } else if (pin === "right") {
                        cellStyle.position = "sticky";
                        cellStyle.right = `${columnOffsets.rightOffsets[col.id]}px`;
                        cellStyle.zIndex = 10;
                      }

                      return (
                        <div
                          key={col.id}
                          style={cellStyle}
                          className={`
                            flex items-center px-3 truncate h-full border-r border-zinc-900/40
                            ${pin ? "bg-zinc-950/90 shadow-sm" : ""}
                            ${isSelected && pin ? "bg-zinc-900" : ""}
                            ${pin === "left" ? "border-r border-zinc-800/80" : ""}
                            ${pin === "right" ? "border-l border-zinc-800/80" : ""}
                            ${col.id === "id" ? "font-mono" : ""}
                          `}
                        >
                          {renderCellContent(record, col.id)}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      
      {/* Table Footer Stats / Virtualization Indicators */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-zinc-800 bg-zinc-900/60 text-[10px] text-zinc-500 font-mono">
        <div className="flex items-center gap-4">
          <span>SHOWING: <strong className="text-zinc-300">{formatInteger(filteredSortedRecords.length)}</strong> OF <strong className="text-zinc-300">100,000</strong> RECORDS</span>
          {selectedRowId && <span>SELECTED ID: <strong className="text-sky-400">{selectedRowId}</strong></span>}
        </div>
        <div className="flex items-center gap-4">
          <span>VIRTUAL INDEX: <strong className="text-zinc-300">{startIndex} - {endIndex}</strong></span>
          <span>HEIGHT: <strong className="text-zinc-300">{formatInteger(totalHeight)}px</strong></span>
          <span>DENSITY: <strong className="text-zinc-300 uppercase">{density}</strong></span>
        </div>
      </div>
    </div>
  );
});

VirtualTable.displayName = "VirtualTable";
