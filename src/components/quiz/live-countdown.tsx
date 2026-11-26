"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

interface LiveCountdownProps {
  startAt?: string | Date | null;
  endAt?: string | Date | null;
}

function computeCountdownLabel(
  startAt?: string | Date | null,
  endAt?: string | Date | null
): { label: string; state: "LIVE" | "UPCOMING" | "EXPIRED" } {
  const now = Date.now();
  const start = startAt ? new Date(startAt).getTime() : null;
  const end = endAt ? new Date(endAt).getTime() : null;

  if (start && now < start) {
    const diffSec = Math.max(0, Math.floor((start - now) / 1000));
    const days = Math.floor(diffSec / 86400);
    const hrs = Math.floor((diffSec % 86400) / 3600);
    const mins = Math.floor((diffSec % 3600) / 60);
    const secs = diffSec % 60;

    if (days > 0) {
      return {
        label: `Starts in ${days}d ${String(hrs).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`,
        state: "UPCOMING",
      };
    }
    if (hrs > 0) {
      return {
        label: `Starts in ${String(hrs).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`,
        state: "UPCOMING",
      };
    }
    return {
      label: `Starts in ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`,
      state: "UPCOMING",
    };
  }

  if (end && now > end) {
    return { label: "Quiz Expired", state: "EXPIRED" };
  }

  return { label: "Quiz is Live", state: "LIVE" };
}

export function LiveCountdown({ startAt, endAt }: LiveCountdownProps) {
  const [status, setStatus] = useState(() => computeCountdownLabel(startAt, endAt));

  useEffect(() => {
    setStatus(computeCountdownLabel(startAt, endAt));
    const interval = setInterval(() => {
      setStatus(computeCountdownLabel(startAt, endAt));
    }, 1000);
    return () => clearInterval(interval);
  }, [startAt, endAt]);

  const badgeStyle =
    status.state === "LIVE"
      ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
      : status.state === "UPCOMING"
      ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700";

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border tabular-nums ${badgeStyle}`}
    >
      <Clock className="h-3 w-3 shrink-0" />
      <span>{status.label}</span>
    </span>
  );
}

export function ApprovalBadge({ status }: { status?: string }) {
  if (status === "PENDING_APPROVAL") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
        Pending Approval
      </span>
    );
  }
  if (status === "REJECTED") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
      Approved
    </span>
  );
}
