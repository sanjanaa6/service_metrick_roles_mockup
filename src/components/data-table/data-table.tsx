import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type SortingState,
} from "@tanstack/react-table";

import type { ColumnDef } from "@tanstack/react-table";

import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DataTablePagination } from "./data-table-pagination";
import NoAnalyticsFound from "../no-data";
import TableSkeleton from "../skeleton/table-skeleton";
import { cn } from "@/lib/utils";

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  totalCount: number;
  isPending: boolean;
  emptyMessage?: string;
  paginationTrue?: boolean;
  pageIndex?: number;
  pageSize?: number;
  onPageChange?: (pageIndex: number, pageSize: number) => void;
  onRowClick?: (row: TData) => void;
  sorting?: SortingState;
  onSortingChange?: (sorting: SortingState) => void;
  getRowClassName?: (row: TData) => string;
}

export function DataTable<TData, TValue>({
  columns,
  data,
  totalCount,
  isPending,
  emptyMessage,
  paginationTrue = true,
  pageIndex = 0,
  pageSize = 10,
  onPageChange,
  onRowClick,
  sorting = [],
  onSortingChange,
  getRowClassName,
}: DataTableProps<TData, TValue>) {
  const table = useReactTable({
    data,
    columns,
    pageCount: Math.ceil(totalCount / pageSize),
    manualPagination: true,
    manualSorting: true,
    state: {
      pagination: {
        pageIndex,
        pageSize,
      },
      sorting,
    },
    onPaginationChange: (updater) => {
      const newState =
        typeof updater === "function"
          ? updater({ pageIndex, pageSize })
          : updater;

      onPageChange?.(newState.pageIndex, newState.pageSize);
    },
    onSortingChange: (updater) => {
      const newState =
        typeof updater === "function" ? updater(sorting) : updater;

      onSortingChange?.(newState);
    },
    getCoreRowModel: getCoreRowModel(),
  });

  if (isPending) return <TableSkeleton />;

  return (
    <div className="relative flex flex-col h-full w-full">
      <div className="flex-1 overflow-auto rounded-xl">
        <table className="w-full caption-bottom text-sm">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className="sticky top-0 z-10 bg-sidebar px-4 py-3"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  id={(row.original as any)?.id ? `row-${(row.original as any).id}` : undefined}
                  className={cn(
                    "hover:bg-muted/50",
                    getRowClassName?.(row.original),
                  )}
                  onClick={() => onRowClick?.(row.original)}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className="whitespace-nowrap px-4 py-3"
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="text-center h-24"
                >
                  {emptyMessage ? (
                    <p className="py-8 text-sm font-medium text-muted-foreground">
                      {emptyMessage}
                    </p>
                  ) : (
                    <NoAnalyticsFound />
                  )}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </table>
      </div>

      {paginationTrue && (
        <div className="sticky bottom-0 bg-white border-t p-2 z-20">
          <DataTablePagination table={table} />
        </div>
      )}
    </div>
  );
}
