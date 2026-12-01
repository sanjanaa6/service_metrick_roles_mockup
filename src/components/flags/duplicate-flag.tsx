import React from "react";

interface DuplicateFlagProps {
  className?: string;
}

export const DuplicateFlag: React.FC<DuplicateFlagProps> = ({
  className = "",
}) => {
  return (
    <div
      className={`inline-flex items-center rounded-sm px-2 py-1 text-xs font-semibold uppercase bg-red-100 text-red-800 border border-red-300 ${className}`}
    >
      Duplicate
    </div>
  );
};
