import { createContext, useContext } from "react";
import type {
  CapabilityContract,
  ProductScreenKey,
} from "./capability-contract";
import type { CapabilityLoadStatus, ScreenAccess } from "./screen-access";

export type CapabilityAccessContextValue = {
  guardEnabled: boolean;
  status: CapabilityLoadStatus;
  contract?: CapabilityContract;
  getAccess: (
    screen: ProductScreenKey,
    options?: { forceEnforcement?: boolean },
  ) => ScreenAccess;
  refresh: () => Promise<void>;
};

export const CapabilityAccessContext =
  createContext<CapabilityAccessContextValue | null>(null);

export const useCapabilityAccess = (): CapabilityAccessContextValue => {
  const context = useContext(CapabilityAccessContext);
  if (!context) {
    throw new Error("useCapabilityAccess must be used within CapabilityProvider");
  }

  return context;
};
