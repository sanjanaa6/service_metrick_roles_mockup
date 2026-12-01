import { useSelector } from "react-redux";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getUserBranches } from "@/services/queries/getUserBranches";
import { getBranchSubmodules, type SubmoduleItem } from "@/services/queries/getBranchSubmodules";
import { SelectField } from "@/components/filters/select-field";

export interface BranchSubmoduleFilterProps {
  branchValue: string;
  submoduleValue: string;
  onBranchChange: (value: string) => void;
  onSubmoduleChange: (value: string) => void;
  disabled?: boolean;
}

export function BranchSubmoduleFilter({
  branchValue,
  submoduleValue,
  onBranchChange,
  onSubmoduleChange,
  disabled,
}: BranchSubmoduleFilterProps) {
  const user = useSelector((state: any) => state.user);
  const branchId = branchValue ? parseInt(branchValue, 10) : null;

  const { data: branchesData } = useQuery({
    queryKey: ["userBranches", user?.data?.id],
    queryFn: () => getUserBranches(),
    enabled: !!user?.data?.id,
  });

  const { data: submoduleData } = useQuery({
    queryKey: ["branchSubmodules", user?.data?.id, branchId],
    queryFn: () => getBranchSubmodules(branchId!),
    enabled: !!user?.data?.id && !!branchId && !isNaN(branchId),
  });

  const branches = branchesData?.data ?? [];
  const branchOptions = Array.isArray(branches) && branches.length > 0
    ? branches.map((b: { id: number; name: string }) => ({ key: String(b.id), value: b.name }))
    : [];

  const submoduleOptions = useMemo(() => {
    if (!branchId || !submoduleData?.length) return [];
    return submoduleData
      .map((item: SubmoduleItem) => ({ key: String(item.id), value: item.name }))
      .filter((opt) => opt.key && opt.value) as { key: string; value: string }[];
  }, [branchId, submoduleData]);

  return (
    <>
      <SelectField options={branchOptions} value={branchValue} onChange={onBranchChange} placeholder="Choose Branch" className="w-45" disabled={disabled} />
      <SelectField options={submoduleOptions} value={submoduleValue} onChange={onSubmoduleChange} placeholder="Submodule" resetLabel="All modules" className="w-40" disabled={disabled || !branchValue} />
    </>
  );
}