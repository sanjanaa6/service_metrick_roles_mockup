import { Skeleton } from "../ui/skeleton";

const TableSkeleton = () => {
  const rows = 12;

  // Define column-specific skeleton layouts
  const columnLayouts = [
    // Column 1: square + text
    () => (
      <div className="flex items-center gap-3 flex-1">
        <Skeleton className="h-8 w-8 rounded-md animate-pulse bg-gray-200" />
        <Skeleton className="h-4 w-24 rounded-md animate-pulse bg-gray-200" />
      </div>
    ),

    // Column 2: two lines
    () => (
      <div className="flex flex-col gap-2 flex-1">
        <Skeleton className="h-4 w-32 rounded-md animate-pulse bg-gray-200" />
        <Skeleton className="h-3 w-20 rounded-md animate-pulse bg-gray-200" />
      </div>
    ),

    // Column 1: square + text
    () => (
      <div className="flex items-center gap-3 flex-1">
        <Skeleton className="h-8 w-8 rounded-md animate-pulse bg-gray-200" />
        <Skeleton className="h-4 w-24 rounded-md animate-pulse bg-gray-200" />
      </div>
    ),

    // Column 2: two lines
    () => (
      <div className="flex flex-col gap-2 flex-1">
        <Skeleton className="h-4 w-32 rounded-md animate-pulse bg-gray-200" />
        <Skeleton className="h-3 w-20 rounded-md animate-pulse bg-gray-200" />
      </div>
    ),

    // Column 5: long line
    () => (
      <div className="flex items-center flex-1">
        <Skeleton className="h-4 w-32 rounded-md animate-pulse bg-gray-200" />
      </div>
    ),
  ];

  return (
    <div className="bg-white overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className="flex w-full p-4 gap-3 border-b border-gray-200">
        {columnLayouts.map((_, idx) => (
          <Skeleton
            key={idx}
            className="rounded-md bg-gray-200 animate-pulse"
            style={{ height: "20px", flex: 1 }}
          />
        ))}
      </div>

      {/* Rows */}
      <div className="flex flex-col flex-1">
        {[...Array(rows)].map((_, rowIdx) => (
          <div
            key={rowIdx}
            className={`flex w-full gap-6 p-4 items-center ${
              rowIdx !== rows - 1 ? "border-b border-gray-200" : ""
            }`}
          >
            {columnLayouts.map((Layout, colIdx) => (
              <div key={colIdx} className="flex-1">
                <Layout />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export default TableSkeleton;
