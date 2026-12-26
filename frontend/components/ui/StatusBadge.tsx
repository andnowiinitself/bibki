"use client";

// Переиспользуемый бейдж свежести: цвет зависит от last_updated.

import { CheckCircle2, AlertCircle, Clock } from "lucide-react";

import { calculateFreshness, getFreshnessLabel } from "@/lib/freshness";
import type { FreshnessLevel } from "@/types";

interface StatusBadgeProps {
  lastUpdated: string;
}

const STYLES: Record<FreshnessLevel, { className: string; Icon: typeof CheckCircle2 }> = {
  fresh: {
    className: "border-green-200 bg-green-50 text-green-700",
    Icon: CheckCircle2,
  },
  stale: {
    className: "border-yellow-200 bg-yellow-50 text-yellow-700",
    Icon: AlertCircle,
  },
  outdated: {
    className: "border-gray-200 bg-gray-100 text-gray-500",
    Icon: Clock,
  },
};

/** Компактный цветной бейдж «Актуально / Требует обновления / Данные устарели». */
export default function StatusBadge({ lastUpdated }: StatusBadgeProps) {
  const level = calculateFreshness(lastUpdated);
  const { className, Icon } = STYLES[level];
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${className}`}
    >
      <Icon size={12} />
      {getFreshnessLabel(level)}
    </span>
  );
}
