import React from "react";

// Define all possible status values
export type StatusValue =
  | "target"
  | "qualified"
  | "hot"
  | "cold"
  | "follow up"
  | "reconnect"
  | "out of reach"
  | "closed"
  | "confirmed"
  | "converted"
  | "lead lost";

// Status styles — soft capsule colours
const statusStyles: Record<StatusValue, string> = {
  hot: "bg-red-50 text-red-600 border border-red-300",
  qualified: "bg-red-50 text-red-600 border border-red-300",
  target: "bg-amber-50 text-amber-600 border border-amber-200",
  confirmed: "bg-emerald-50 text-emerald-600 border border-emerald-200",
  converted: "bg-teal-50 text-teal-600 border border-teal-200",
  cold: "bg-blue-50 text-blue-600 border border-blue-200",
  "follow up": "bg-orange-50 text-orange-600 border border-orange-200",
  reconnect: "bg-purple-50 text-purple-600 border border-purple-200",
  "out of reach": "bg-indigo-50 text-indigo-600 border border-indigo-200",
  closed: "bg-slate-100 text-slate-600 border border-slate-200",
  "lead lost": "bg-rose-50 text-rose-600 border border-rose-200",
};

interface StatusFlagProps {
  status?: string;
  className?: string;
}

export const StatusFlag: React.FC<StatusFlagProps> = ({
  status,
  className = "",
}) => {
  const normalizedStatus = status?.toLowerCase().trim() as StatusValue;

  const styles =
    statusStyles[normalizedStatus] ||
    "bg-gray-50 text-gray-600 border border-gray-200";

  return (
    <div
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold uppercase ${styles} ${className}`}
    >
      {status}
    </div>
  );
};
