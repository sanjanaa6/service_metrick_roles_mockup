import {
  CAPABILITY_KEYS,
  type CapabilityContract,
  type ProductScreenKey,
} from "./capability-contract";

const screenRequirements: Record<ProductScreenKey, readonly string[]> = {
  dashboard: [
    CAPABILITY_KEYS.PLATFORM_WEB_ACCESS,
    CAPABILITY_KEYS.SCREEN_DASHBOARD_VIEW,
    CAPABILITY_KEYS.ANALYTICS_READ,
  ],
  analytics: [
    CAPABILITY_KEYS.PLATFORM_WEB_ACCESS,
    CAPABILITY_KEYS.SCREEN_ANALYTICS_VIEW,
    CAPABILITY_KEYS.ANALYTICS_READ,
  ],
  leads: [
    CAPABILITY_KEYS.PLATFORM_WEB_ACCESS,
    CAPABILITY_KEYS.SCREEN_LEADS_VIEW,
    CAPABILITY_KEYS.LEADS_READ,
  ],
  onboarding: [
    CAPABILITY_KEYS.PLATFORM_WEB_ACCESS,
    CAPABILITY_KEYS.SCREEN_ONBOARDING_VIEW,
    CAPABILITY_KEYS.USERS_READ,
    CAPABILITY_KEYS.ROLES_READ,
    CAPABILITY_KEYS.CONTEXT_READ,
  ],
  "role-management": [
    CAPABILITY_KEYS.PLATFORM_WEB_ACCESS,
    CAPABILITY_KEYS.SCREEN_ROLE_MANAGEMENT_VIEW,
    CAPABILITY_KEYS.ROLES_READ,
    CAPABILITY_KEYS.ROLES_MANAGE,
    CAPABILITY_KEYS.ROLES_DELEGATE_PROTECTED,
    CAPABILITY_KEYS.PLATFORM_ROLE_MANAGEMENT_ADMIN,
  ],
  "incentive-config": [
    CAPABILITY_KEYS.PLATFORM_WEB_ACCESS,
    CAPABILITY_KEYS.SCREEN_INCENTIVE_CONFIG_VIEW,
    CAPABILITY_KEYS.INCENTIVES_CONFIG_READ,
  ],
  "incentive-payouts": [
    CAPABILITY_KEYS.PLATFORM_WEB_ACCESS,
    CAPABILITY_KEYS.SCREEN_INCENTIVE_PAYOUTS_VIEW,
    CAPABILITY_KEYS.INCENTIVES_PAYOUTS_READ,
  ],
  "audit-log": [CAPABILITY_KEYS.PLATFORM_WEB_ACCESS, CAPABILITY_KEYS.PLATFORM_ROLE_MANAGEMENT_ADMIN],
  "lead-rules": [CAPABILITY_KEYS.PLATFORM_WEB_ACCESS, CAPABILITY_KEYS.PLATFORM_ROLE_MANAGEMENT_ADMIN],
  "incentive-reports": [
    CAPABILITY_KEYS.PLATFORM_WEB_ACCESS,
    CAPABILITY_KEYS.SCREEN_INCENTIVE_REPORTS_VIEW,
    CAPABILITY_KEYS.INCENTIVES_REPORTS_READ,
  ],
};

export type CapabilityLoadStatus = "loading" | "ready" | "denied" | "error";

export type ScreenAccess =
  | { status: "allowed" }
  | { status: "loading" }
  | { status: "denied" }
  | { status: "error" };

type ScreenAccessInput = {
  guardEnabled: boolean;
  forceEnforcement?: boolean;
  status: CapabilityLoadStatus;
  contract?: CapabilityContract;
  screen: ProductScreenKey;
};

export const getScreenAccess = ({
  guardEnabled,
  forceEnforcement = false,
  status,
  contract,
  screen,
}: ScreenAccessInput): ScreenAccess => {
  if (!guardEnabled && !forceEnforcement) return { status: "allowed" };
  if (status === "loading") return { status: "loading" };
  if (status === "denied") return { status: "denied" };
  if (status === "error" || !contract) return { status: "error" };

  const requirements = screenRequirements[screen];
  if (!requirements) return { status: "denied" };

  const visible = contract.screens.find((entry) => entry.key === screen)?.visible;
  const capabilities = new Set(contract.capabilities);
  const hasRequirements = requirements.every((capability) =>
    capabilities.has(capability),
  );

  return visible && hasRequirements ? { status: "allowed" } : { status: "denied" };
};

export const getScreenRequirements = (screen: ProductScreenKey): readonly string[] =>
  screenRequirements[screen];
