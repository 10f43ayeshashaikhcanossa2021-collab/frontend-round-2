/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from "react";
import { useRpa } from "../../context/RpaContext";
import { X, Info, CheckCircle, AlertTriangle, ShieldAlert } from "lucide-react";
import { ToastNotification } from "../../types";

interface ToastItemProps {
  notification: ToastNotification;
  onDismiss: (id: string) => void;
}

const ToastItem: React.FC<ToastItemProps> = ({ notification, onDismiss }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(notification.id);
    }, 4000);
    return () => clearTimeout(timer);
  }, [notification.id, onDismiss]);

  const renderIcon = (type: string) => {
    switch (type) {
      case "success":
        return <CheckCircle className="w-5 h-5 text-emerald-400" />;
      case "warning":
        return <AlertTriangle className="w-5 h-5 text-amber-400" />;
      case "error":
      case "anomaly":
        return <ShieldAlert className="w-5 h-5 text-rose-400" />;
      case "info":
      default:
        return <Info className="w-5 h-5 text-sky-400" />;
    }
  };

  return (
    <div
      className={`
        pointer-events-auto flex gap-3 p-4 bg-zinc-950 border rounded-xl shadow-2xl transition-all duration-300 animate-slide-in
        ${notification.type === "anomaly"
          ? "border-rose-800/80 bg-rose-950/20"
          : notification.type === "success"
            ? "border-emerald-800/40 bg-zinc-950"
            : notification.type === "warning"
              ? "border-amber-800/40 bg-zinc-950"
              : "border-zinc-800/80 bg-zinc-950"
        }
      `}
    >
      {/* Icon */}
      <div className="flex-shrink-0 mt-0.5">{renderIcon(notification.type)}</div>

      {/* Message & Body */}
      <div className="flex-1 space-y-1">
        <p className="text-xs font-semibold text-zinc-100">{notification.message}</p>
        <span className="text-[9px] text-zinc-500 font-mono">
          {notification.timestamp.toTimeString().split(" ")[0]}
        </span>
      </div>

      {/* Dismiss trigger */}
      <button
        onClick={() => onDismiss(notification.id)}
        className="flex-shrink-0 p-0.5 hover:bg-zinc-900 rounded text-zinc-500 hover:text-zinc-200 h-fit transition-colors"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export const ToastContainer: React.FC = () => {
  const { state, dispatch } = useRpa();
  const { notifications } = state;

  const handleDismiss = (id: string) => {
    dispatch({ type: "REMOVE_NOTIFICATION", payload: id });
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none select-none">
      {notifications.map((n) => (
        <ToastItem key={n.id} notification={n} onDismiss={handleDismiss} />
      ))}
    </div>
  );
};
