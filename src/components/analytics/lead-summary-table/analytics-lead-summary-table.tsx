import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Select, Space, Table, Button } from "antd";
import { PlusOutlined, MinusOutlined, ReloadOutlined } from "@ant-design/icons";
import type { BackendLeadSummaryRow, SaLeadSummaryRow } from "./types";
import { getBackendColumns, getSaColumns } from "./columns";
import { filterBackendRowsByBranch, filterSaRowsByBranch } from "./table-utils";
import { getUserBranches } from "@/services/queries/getUserBranches";
import { DateFilter } from "@/components/filters/date-filter/date-filter";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const ROLE_OPTIONS: Array<{ label: string; value: "SA" | "Backend" }> = [
  { label: "SA Person", value: "SA" },
  { label: "Backend Person", value: "Backend" },
];

export interface AnalyticsLeadSummaryTableProps {
  saRows?: SaLeadSummaryRow[];
  backendRows?: BackendLeadSummaryRow[];
  staffType?: "SA" | "Backend";
  onStaffTypeChange?: (staffType: "SA" | "Backend") => void;
  branchId?: number;
  onBranchChange?: (branchId?: number) => void;
  selectedDateRange?: string;
  startDate?: string;
  endDate?: string;
  onDateFilterChange?: (filters: {
    tableSelectedDateRange?: string;
    tableStartDate?: string;
    tableEndDate?: string;
  }) => void;
  onReset?: () => void;
  isPending?: boolean;
}

export function AnalyticsLeadSummaryTable({
  saRows,
  backendRows,
  staffType: controlledStaffType,
  onStaffTypeChange,
  branchId: controlledBranchId,
  onBranchChange,
  selectedDateRange,
  startDate,
  endDate,
  onDateFilterChange,
  onReset,
  isPending = false,
}: AnalyticsLeadSummaryTableProps) {
  const { data: branchesData } = useQuery({
    queryKey: ["userBranches"],
    queryFn: () => getUserBranches(),
  });

  const branchOptions = useMemo(() => {
    const branches = branchesData?.data ?? [];
    const options: Array<{ label: string; value: number | undefined }> = [];
    if (Array.isArray(branches)) {
      branches.forEach((b: { id: number; name: string }) => {
        options.push({ label: b.name, value: b.id });
      });
    }
    return options;
  }, [branchesData]);

  const filteredSaRows = useMemo(
    () => filterSaRowsByBranch(saRows ?? [], controlledBranchId),
    [saRows, controlledBranchId],
  );

  const filteredBackendRows = useMemo(
    () => filterBackendRowsByBranch(backendRows ?? [], controlledBranchId),
    [backendRows, controlledBranchId],
  );

  const selectedStaffType = controlledStaffType ?? "SA";

  const useLeadSummaryDateFilters = () => ({
    filters: {
      tableSelectedDateRange: selectedDateRange ?? "this-month",
      tableStartDate: startDate ?? "",
      tableEndDate: endDate ?? "",
    },
    updateFilters: (partial: Record<string, any>) => {
      const update: {
        tableSelectedDateRange?: string;
        tableStartDate?: string;
        tableEndDate?: string;
      } = {};

      if ("tableSelectedDateRange" in partial) {
        update.tableSelectedDateRange = partial.tableSelectedDateRange;
      }
      if ("tableStartDate" in partial) {
        update.tableStartDate = partial.tableStartDate;
      }
      if ("tableEndDate" in partial) {
        update.tableEndDate = partial.tableEndDate;
      }

      onDateFilterChange?.(update);
    },
  });

  return (
    <Card
      className={cn(
        "h-full overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm"
      )}
    >
      <CardContent className="flex h-full flex-col gap-4 px-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h3 className="text-[21px] font-bold uppercase tracking-[0.4px] text-muted-foreground">
              Lead Summary Table
            </h3>
            <p className="-mt-0.5 text-[17px] text-muted-foreground">
              Branch-wise lead performance overview
            </p>
          </div>

          <Space size={12} wrap>
            <DateFilter
              useFilters={useLeadSummaryDateFilters}
              selectedDateRangeField="tableSelectedDateRange"
              startDateField="tableStartDate"
              endDateField="tableEndDate"
            />
            <Select
              allowClear
              placeholder="Filter by Branch"
              size="large"
              style={{ minWidth: 240 }}
              value={controlledBranchId}
              options={branchOptions}
              onChange={(value) => onBranchChange?.(value)}
            />
            <Select
              size="large"
              style={{ minWidth: 180 }}
              value={selectedStaffType}
              options={ROLE_OPTIONS}
              onChange={(value) => onStaffTypeChange?.(value as "SA" | "Backend")}
            />
            <Button
              icon={<ReloadOutlined />}
              size="large"
              onClick={onReset}
              title="Reset Filters"
            />
          </Space>
        </div>

        {selectedStaffType === "SA" ? (
          <Table<SaLeadSummaryRow>
            rowKey="key"
            className="analytics-lead-summary-table"
            columns={getSaColumns()}
            dataSource={filteredSaRows}
            loading={isPending}
            size="middle"
            pagination={{ pageSize: 8, showSizeChanger: false }}
            scroll={{ x: 1210 }}
          />
        ) : (
          <Table<BackendLeadSummaryRow>
            rowKey="key"
            className="analytics-lead-summary-table"
            columns={getBackendColumns()}
            dataSource={filteredBackendRows}
            loading={isPending}
            size="middle"
            pagination={{ pageSize: 8, showSizeChanger: false }}
            scroll={{ x: 1500 }}
            expandable={{
              expandIconColumnIndex: 0,
              rowExpandable: (record) => Boolean(record.children?.length),
              expandIcon: ({ expanded, onExpand, record }) => {
                if (!record.children?.length) {
                  return <span className="lead-summary-expand-placeholder" />;
                }

                return (
                  <button
                    type="button"
                    className={cn(
                      "lead-summary-expand-btn",
                      expanded && "lead-summary-expand-btn-active",
                    )}
                    onClick={(event) => {
                      event.stopPropagation();
                      onExpand(record, event);
                    }}
                    aria-label={expanded ? "Collapse row" : "Expand row"}
                  >
                    {expanded ? <MinusOutlined /> : <PlusOutlined />}
                  </button>
                );
              },
            }}
          />
        )}
      </CardContent>
    </Card>
  );
}
