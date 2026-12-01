import { getRevenueColor } from "@/config/revenue-colors";

export interface RevenueByModuleApiResponse {
  submoduleId: number;
  submoduleName: string;
  actualRevenue: number;
  potentialRevenue: number;
}

export interface NormalizedRevenueData {
  key: string;
  name: string;
  color: string;
  actualRevenue: number;
  potentialRevenue: number;
}

export function transformRevenueByModule(
  revenueData: RevenueByModuleApiResponse[]
): NormalizedRevenueData[] {
  return revenueData.map((item) => {
    const key = item.submoduleName.toLowerCase().trim();
    return {
      key,
      name: item.submoduleName,
      color: getRevenueColor(item.submoduleName),
      actualRevenue: item.actualRevenue ?? 0,
      potentialRevenue: item.potentialRevenue ?? 0,
    };
  });
}