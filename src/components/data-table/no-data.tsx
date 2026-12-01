import { IconExclamationCircle } from "@tabler/icons-react";

const NoData = () => {
  return (
    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-dashed border-gray-300 bg-gray-50/50">
      <IconExclamationCircle
        className="h-3 w-3 text-gray-400"
        strokeWidth={2}
      />
      <span className="text-xs font-medium text-gray-400 tracking-wide">
        No data found
      </span>
    </div>
  );
};

export default NoData;
