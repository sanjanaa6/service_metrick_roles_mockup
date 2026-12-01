import type { FilterConfig } from "../config/types";
import { getUserBranches } from "@/services/queries/getUserBranches";
import { getBranchPics } from "@/services/queries/getBranchPics";
import { getSubmodules } from "@/services/queries/getSubmodules";

export const filterConfig: FilterConfig = {
  columns: 2, // Default 2-column layout
  fields: [
    {
      name: "branch",
      label: "Branch",
      placeholder: "Select branch",
      queryConfig: {
        queryKey: "branches",
        queryFn: async () => {
          const response = await getUserBranches();
          return (
            response.data?.map((item: any) => ({
              key: String(item.id),
              value: item.name,
            })) || []
          );
        },
        dependencies: [],
      },
    },
    {
      name: "subModule",
      label: "Submodule",
      placeholder: "Select submodule",
      showIf: (values) => !!values.branch,
      queryConfig: {
        queryKey: "submodules",
        queryFn: async (values) => {
          const response = await getSubmodules(values.branch);
          return (
            response.data?.map((item) => ({
              key: String(item.id),
              value: item.name,
            })) || []
          );
        },
        dependencies: ["branch"],
      },
    },
    {
      name: "status",
      label: "Status",
      placeholder: "Select status",
      options: [
        // { key: "Cold", value: "Cold Lead" },
        { key: "Qualified", value: "Qualified Lead" },
        { key: "Cold", value: "Cold Lead" },
        { key: "Follow Up", value: "Follow Up" },
        { key: "Reconnect", value: "Reconnect" },
        { key: "Out of Reach", value: "Out of Reach" },
        { key: "Lead Lost", value: "Lead Lost" },
        { key: "Confirmed", value: "Confirmed" },
        { key: "Converted", value: "Converted" },
      ],
    },
    {
      name: "severity",
      label: "Severity",
      placeholder: "Select severity",
      options: [
        { key: "Major", value: "Major" },
        { key: "Medium", value: "Medium" },
        { key: "Minor", value: "Minor" },
      ],
      showIf: (values, options) => {
        if (!values.branch || values.status !== "Qualified") return false;
        const subModuleOptions = options?.subModule || [];
        const selected = subModuleOptions.find(
          (opt) => opt.key === values.subModule,
        );
        return selected?.value === "Dent";
      },
    },
    {
      name: "followUpDate",
      label: "Follow Up Date",
      type: "date-with-presets",
      placeholder: "Select date range",
      showIf: (values) => values.status === "Follow Up",
    },
    {
      name: "branchPics",
      label: "Branch Pics",
      placeholder: "Select branch pic",
      showIf: (values) => !!values.subModule,
      queryConfig: {
        queryKey: "branchPics",
        queryFn: async (values) => {
          const response = await getBranchPics([values.branch], values.subModule);
          return (
            response.data?.map((item: any) => ({
              key: String(item.id),
              value: item.name,
            })) || []
          );
        },
        dependencies: ["branch", "subModule"],
      },
    },
    {
      name: "leadType",
      label: "Lead Type",
      placeholder: "Select lead type",
      options: [
        { key: "internal", value: "Internal" },
        { key: "external", value: "External" },
      ],
    },
    {
      name: "duplicate",
      label: "Duplicate",
      placeholder: "Select duplicate status",
      options: [
        { key: "true", value: "Duplicate" },
        { key: "false", value: "Not Duplicate" },
      ],
    },
    {
      name: "insuranceExpiryDate",
      label: "Insurance Expiry Date",
      type: "date-with-presets",
      placeholder: "Select date range",
      showIf: (values, options) => {
        const subModuleOptions = options?.subModule || [];
        const selected = subModuleOptions.find(
          (opt) => opt.key === values.subModule,
        );
        return selected?.value === "Insurance";
      },
    },
    {
      name: "insuranceProtect",
      label: "Insurance Protect",
      placeholder: "Select insurance protect",
      options: [
        { key: "Toyota Protect", value: "Toyota Protect" },
        { key: "Non Toyota Protect", value: "Non Toyota Protect" },
      ],
      showIf: (values, options) => {
        const subModuleOptions = options?.subModule || [];
        const selected = subModuleOptions.find(
          (opt) => opt.key === values.subModule,
        );
        return selected?.value === "Insurance";
      },
    },
    {
      name: "emissionExpiryDate",
      label: "Emission Expiry Date",
      type: "date-with-presets",
      placeholder: "Select date range",
      showIf: (values, options) => {
        const subModuleOptions = options?.subModule || [];
        const selected = subModuleOptions.find(
          (opt) => opt.key === values.subModule,
        );
        return selected?.value === "Emission";
      },
    },
    {
      name: "fcExpiryDate",
      label: "FC Expiry Date",
      type: "date-with-presets",
      placeholder: "Select date range",
      showIf: (values, options) => {
        const subModuleOptions = options?.subModule || [];
        const selected = subModuleOptions.find(
          (opt) => opt.key === values.subModule,
        );
        return selected?.value === "FC";
      },
    },
    {
      name: "batteryExpiryDate",
      label: "Battery Expiry Date",
      type: "date-with-presets",
      placeholder: "Select date range",
      showIf: (values, options) => {
        const subModuleOptions = options?.subModule || [];
        const selected = subModuleOptions.find(
          (opt) => opt.key === values.subModule,
        );
        return selected?.value === "Battery";
      },
    },
    {
      name: "extendedWarrantyExpiryDate",
      label: "Extended Warranty Expiry Date",
      type: "date-with-presets",
      placeholder: "Select date range",
      showIf: (values, options) => {
        const subModuleOptions = options?.subModule || [];
        const selected = subModuleOptions.find(
          (opt) => opt.key === values.subModule,
        );
        return selected?.value === "Extended Warranty";
      },
    },
    {
      name: "recommendation",
      label: "Recommendation",
      placeholder: "Select recommendation",
      options: [
        { key: "live", value: "Live" },
        { key: "backdated", value: "Backdated" },
      ],
      showIf: (values, options) => {
        const subModuleOptions = options?.subModule || [];
        const selected = subModuleOptions.find(
          (opt) => opt.key === values.subModule,
        );
        return selected?.value === "Insurance";
      },
    },
  ],
};
