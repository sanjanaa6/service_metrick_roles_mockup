import React from "react";

// Define all possible status values
export type StatusValue = "high" | "medium" | "low";

// Status styles mapping with Tailwind classes
const statusStyles: Record<StatusValue, string> = {
  high: "bg-red-100 text-red-800",
  medium: "bg-yellow-100 text-yellow-800",
  low: "bg-green-100 text-green-800",
};

interface StatusFlagProps {
severity?: string;
  className?: string;
}

export const SeverityFlag: React.FC<StatusFlagProps> = ({
  severity,
  className = "",
}) => {
  const normalizedStatus = severity?.toLowerCase().trim() as StatusValue;

  const styles = statusStyles[normalizedStatus] || "bg-gray-100 text-gray-700";

  return (
    <div
      className={`inline-flex items-center rounded-sm px-3 py-1 text-xs font-medium uppercase ${styles} ${className}`}
    >
      {severity}
    </div>
  );
};
