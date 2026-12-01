import type { FilterConfig } from "@/components/filters/config/types";
import { getReasons } from "@/services/queries/getReasons";

// LEGACY TYPES - Kept for backwards compatibility with other components
export type FilterConfigItem = {
  name: string;
  label: string;
  placeholder?: string;
  options?: string[];
  isDynamic?: boolean;
};

// Legacy config for update-pic component
export const updatePicConfig: FilterConfigItem[] = [
  {
    name: "secondary_pic",
    label: "Secondary PIC",
    placeholder: "Select secondary PIC",
    options: [],
    isDynamic: true,
  },
];

// NEW CONFIG - Update Status Modal
export const statusOptions = [
  // { key: "Target", value: "Target" },
  { key: "Qualified", value: "Qualified Lead" },
  { key: "Cold", value: "Cold" },
  { key: "Confirmed", value: "Confirmed" },
  { key: "Converted", value: "Converted" },
  { key: "Out of Reach", value: "Out of Reach" },
  { key: "Lead Lost", value: "Lead Lost" },
  { key: "Follow Up", value: "Follow Up" },
  { key: "Reconnect", value: "Reconnect" },
];

// Config with 2-column layout and colSpan for full-width notes
export const updateStatusConfig: FilterConfig = {
  columns: 2,
  fields: [
    {
      name: "status",
      label: "Status",
      placeholder: "Select status",
      options: statusOptions,
    },
    {
      name: "reason",
      label: "Reason",
      placeholder: "Select reason",
      showIf: (values) => !!values.status,
      queryConfig: {
        queryKey: "reasons",
        queryFn: async (values) => {
          const response = await getReasons(values.status);
          return (
            response.data?.map((item: any) => ({
              key: String(item.id),
              value: item.reason,
            })) || []
          );
        },
        dependencies: ["status"],
      },
    },
    {
      name: "followUpDate",
      label: "Follow Up Date",
      type: "date",
      placeholder: "Select date",
      required: true,
      showIf: (values) => values.status === "Follow Up",
    },
    {
      name: "notes",
      label: "Notes",
      placeholder: "Enter notes about this status change...",
      type: "textarea",
      colSpan: 2,
    },
    {
      name: "revenue",
      label: "Revenue",
      type: "number",
      placeholder: "Enter revenue amount",
      required: true,
      showIf: (values) => values.status === "Converted",
    },
  ],
};
