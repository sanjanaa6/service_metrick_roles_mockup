import { DataTable } from "@/components/data-table/data-table";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { useEffect } from "react";
import { useLeadFilters } from "@/hooks/use-lead-filters";

interface AllLeadsTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  total: number;
  isPending: boolean;
  onRowClick?: (row: TData) => void;
  highlightedRowIds?: string[];
}

const AllLeadsTable = <TData, TValue>({
  columns,
  data,
  total,
  isPending,
  onRowClick,
  highlightedRowIds,
}: AllLeadsTableProps<TData, TValue>) => {
  const { filters, updateFilters } = useLeadFilters();

  useEffect(() => {
    const lastClickedId = sessionStorage.getItem("last_clicked_lead_id");
    if (!isPending && data.length > 0 && lastClickedId) {
      const timer = setTimeout(() => {
        const element = document.getElementById(`row-${lastClickedId}`);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
          sessionStorage.removeItem("last_clicked_lead_id");
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [data, isPending]);

  const pageSize = filters.limit;
  const pageIndex = filters.offset / filters.limit;

  const sorting: SortingState = filters.sort_field
    ? [{ id: filters.sort_field, desc: filters.sort_order === "desc" }]
    : [];

  function handlePaginationChange(newPageIndex: number, newPageSize: number) {
    updateFilters({
      limit: newPageSize,
      offset: newPageIndex * newPageSize,
      page: newPageIndex + 1,
    });
  }

  function handleSortingChange(newSorting: SortingState) {
    if (newSorting.length === 0) {
      updateFilters({
        sort_field: "",
        sort_order: "",
      });
    } else {
      const sortItem = newSorting[0];
      updateFilters({
        sort_field: sortItem.id,
        sort_order: sortItem.desc ? "desc" : "asc",
      });
    }
  }

  return (
    <DataTable
      columns={columns}
      data={data}
      isPending={isPending}
      emptyMessage="No leads found"
      totalCount={total}
      pageIndex={pageIndex}
      pageSize={pageSize}
      onPageChange={handlePaginationChange}
      onRowClick={onRowClick}
      sorting={sorting}
      onSortingChange={handleSortingChange}
      getRowClassName={(row: any) => {
        const isHighlighted = highlightedRowIds?.includes(String(row.id));
        return isHighlighted
          ? "!bg-[#E0F7FA] hover:!bg-[#E0F7FA]/80 transition-colors"
          : "";
      }}
    />
  );
};

export default AllLeadsTable;
