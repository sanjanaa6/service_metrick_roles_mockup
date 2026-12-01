import type { ColumnDef } from "@tanstack/react-table";
import { StatusFlag } from "../flags/status-flag";
import { DuplicateFlag } from "../flags/duplicate-flag";
import NoData from "./no-data";
import { DataTableColumnHeader } from "./data-table-column-header";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

// Lead type based on the leads structure
export type Lead = {
  id: number;
  car: {
    car_number: string;
    car_model: string;
  };
  service: string;
  status: string;
  customer: {
    customer_name: string | undefined;
    customer_mobile: string | undefined;
  };
  severity: "high" | "medium" | "low";
  submodule: string;
  created_by?: string | null | undefined;
  created_at: string;
  purpose_of_visit_name?: string | null;
  updated_at?: string;
  duplicate?: boolean;
};

// Submodule colour mapping — soft capsule colours (distinct palette from status)
const submoduleStyles: Record<string, string> = {
  dent: "bg-sky-50 text-sky-600 border border-sky-200",
  insurance: "bg-violet-50 text-violet-600 border border-violet-200",
  emission: "bg-pink-50 text-pink-700 border border-pink-200",
  fc: "bg-lime-50 text-lime-600 border border-lime-200",
  "extended warranty":
    "bg-fuchsia-50 text-fuchsia-600 border border-fuchsia-200",
  battery: "bg-lime-50 text-lime-700 border border-lime-200",
  tyre: "bg-cyan-50 text-cyan-700 border border-cyan-200",
  policy: "bg-indigo-50 text-indigo-600 border border-indigo-200",
};

// Configuration for leads columns
const sharedLeadColumns: ColumnDef<Lead>[] = [
  {
    accessorKey: "car.car_number",
    enableSorting: false,
    header: () => <div className="font-bold text-slate-500 uppercase tracking-wider text-[15px]">CAR DETAILS</div>,
    cell: ({ row }) => {
      const carNumber = row.original.car.car_number;
      const carModel = row.original.car.car_model;

      if (!carNumber && !carModel) return <NoData />;

      return (
        <div className="flex flex-col">
          <div className="text-base font-bold text-[19px] uppercase text-slate-900 leading-tight tracking-wide">
            {carNumber || "N/A"}
          </div>
          <div className="text-sm font-medium text-[#64748B] uppercase mt-0.5">
            {carModel || "N/A"}
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "submodule",
    enableSorting: false,
    header: () => <div className="font-bold text-slate-500 uppercase tracking-wider text-[15px]">SUB MODULE</div>,
    cell: ({ row }) => {
      const submodule = row.getValue("submodule") as string;
      const key = submodule?.toLowerCase().trim() ?? "";
      if (!submodule) return <NoData />;

      const colors = submoduleStyles[key] || "bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]";

      return (
        <div
          className={cn(
            "inline-flex items-center rounded-3xl px-3 py-1 text-[13px] font-bold uppercase border",
            colors
          )}
        >
          {submodule}
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    enableSorting: false,
    header: () => <div className="font-bold text-slate-500 uppercase tracking-wider text-[15px]">STATUS</div>,
    cell: ({ row }) => {
      const status = row.getValue("status") as Lead["status"];
      if (!status) return <NoData />;
      return (
        <StatusFlag status={status} className="text-[13px] px-3 py-0.5 rounded-3xl" />
      );
    },
  },
  {
    accessorKey: "customer.customer_name",
    enableSorting: false,
    header: () => <div className="font-bold text-slate-500 uppercase tracking-wider text-[15px]">CUSTOMER DETAILS</div>,
    cell: ({ row }) => {
      const customerName = row.original.customer.customer_name;
      const customerMobile = row.original.customer.customer_mobile;

      if (!customerName && !customerMobile) return <NoData />;

      return (
        <div className="flex flex-col">
          <div className="text-base font-semibold text-[18px] uppercase text-slate-900 leading-tight tracking-wide">
            {customerName || "N/A"}
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <div className="p-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC]">
              <AlertCircle size={11} className="text-[#94A3B8]" />
            </div>
            <span className="text-sm font-medium text-[#94A3B8]">
              {customerMobile || "No data found"}
            </span>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "created_by",
    enableSorting: false,
    header: () => <div className="font-bold text-slate-500 uppercase tracking-wider text-[15px]">CAPTURED BY</div>,
    cell: ({ row }) => {
      const createdBy = row.getValue("created_by") as string | null | undefined;
      const displayName = !createdBy || createdBy.trim() === "" ? "System" : createdBy;

      const initials = displayName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);

      return (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8 bg-[#F1F5F9] border border-[#E2E8F0] shadow-sm">
            <AvatarFallback className="text-[15px] font-bold text-[#64748B] bg-transparent">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="text-[18px] font-semibold text-[#475569]">{displayName}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "created_at",
    enableSorting: true,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="CREATED AT" className="text-slate-500 uppercase tracking-wider text-[15px] font-bold" />
    ),
    cell: ({ row }) => {
      const createdAt = row.getValue("created_at") as string | null;

      if (!createdAt) return <div className="text-[18px] font-semibold text-[#64748B]">N/A</div>;

      const date = new Date(createdAt);
      if (isNaN(date.getTime())) return <div className="text-[18px] font-semibold text-[#64748B]">N/A</div>;

      const formatted = date.toLocaleString("en-GB", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }).replace(",", "");

      return <div className="text-[18px] font-semibold text-[#64748B]">{formatted}</div>;
    },
  },
];

const duplicateColumn: ColumnDef<Lead> = {
  accessorKey: "duplicate",
  enableSorting: false,
  header: () => null,
  cell: ({ row }) => {
    const isDuplicate = row.original.duplicate;
    return isDuplicate ? <DuplicateFlag /> : null;
  },
};

export const leadsColumns = [...sharedLeadColumns, duplicateColumn];

export const allLeadsColumns: ColumnDef<Lead>[] = [
  ...sharedLeadColumns,
  {
    accessorKey: "purpose_of_visit_name",
    enableSorting: false,
    header: () => (
      <div className="font-bold text-slate-500 uppercase tracking-wider text-[15px]">
        Purpose of Visit
      </div>
    ),
    cell: ({ row }) => (
      <div className="max-w-56 whitespace-normal [overflow-wrap:anywhere]">
        {row.original.purpose_of_visit_name ?? "–"}
      </div>
    ),
  },
  duplicateColumn,
];
