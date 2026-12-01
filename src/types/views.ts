export type SavedFilterConfig = {
  module?: string[];
  subModule?: string[];
  status?: string[];
  branch?: string[];
  leadType?: string[];
  recommendation?: string[];
  severity?: string | null;
  selectedDateRange?: string | null;
  created_from?: string | null;
  created_to?: string | null;
  insuranceExpiryPreset?: string | null;
  insuranceExpiryFrom?: string | null;
  insuranceExpiryTo?: string | null;
  emissionExpiryPreset?: string;
  emissionExpiryFrom?: string | null;
  emissionExpiryTo?: string | null;
  fcExpiryPreset?: string | null;
  fcExpiryFrom?: string | null;
  fcExpiryTo?: string | null;
  batteryExpiryPreset?: string | null;
  batteryExpiryFrom?: string | null;
  batteryExpiryTo?: string | null;
  extendedWarrantyExpiryPreset?: string | null;
  extendedWarrantyExpiryFrom?: string | null;
  extendedWarrantyExpiryTo?: string | null;
  is_duplicate?: string | null;
  [key: string]: string[] | string | undefined | null;
};

export type ViewData = {
  id: number;
  view_name: string;
  view: SavedFilterConfig;
  is_default?: boolean;
};
