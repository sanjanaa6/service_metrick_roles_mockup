import { useState, useEffect } from "react";
import Dropdown from "@/components/dropdown";
import { useQuery } from "@tanstack/react-query";
import { getFilters } from "@/services/queries/filters/getFilters";

interface UpdateBranchProps {
  data: { branch?: string };
  onSave?: (payload: Record<string, any>) => void;
}

const UpdateBranch = ({ data, onSave }: UpdateBranchProps) => {
  const [branch, setBranch] = useState<string>(data.branch || "");

  // Fetch branch options from API
  const { data: filterData } = useQuery({
    queryKey: ["branchFilters"],
    queryFn: () =>
      getFilters({
        options: ["branch"],
      }),
  });

  // Update local state when data prop changes
  useEffect(() => {
    setBranch(data.branch || "");
  }, [data.branch]);

  const handleBranchChange = (value: string) => {
    setBranch(value);
    onSave?.({
      branch: value,
    });
  };

  // Convert branch array to options object for Dropdown
  const branchOptions: Record<string, string> = {};
  if (filterData?.branch) {
    filterData.branch.forEach((branchName: string) => {
      branchOptions[branchName] = branchName;
    });
  }
  return (
    <div>
      <Dropdown
        items={branchOptions}
        value={branch}
        onChange={handleBranchChange}
        placeholder="Select branch"
      />
    </div>
  );
};

export default UpdateBranch;
