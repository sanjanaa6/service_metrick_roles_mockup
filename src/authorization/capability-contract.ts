import { z } from "zod";

export const CAPABILITY_KEYS = {
  PLATFORM_WEB_ACCESS: "platform.web.access",
  PLATFORM_MOBILE_ACCESS: "platform.mobile.access",
  ANALYTICS_READ: "analytics.read",
  CONTEXT_READ: "context.read",
  LEADS_READ: "leads.read",
  ROLES_READ: "roles.read",
  ROLES_MANAGE: "roles.manage",
  ROLES_DELEGATE_PROTECTED: "roles.delegate.protected",
  PLATFORM_ROLE_MANAGEMENT_ADMIN: "platform.role-management.admin",
  SCREEN_DASHBOARD_VIEW: "screen.dashboard.view",
  SCREEN_ANALYTICS_VIEW: "screen.analytics.view",
  SCREEN_LEADS_VIEW: "screen.leads.view",
  SCREEN_ONBOARDING_VIEW: "screen.onboarding.view",
  SCREEN_ROLE_MANAGEMENT_VIEW: "screen.role-management.view",
  SCREEN_MOBILE_DASHBOARD_VIEW: "screen.mobile.dashboard.view",
  SCREEN_MOBILE_LEADERBOARD_VIEW: "screen.mobile.leaderboard.view",
  SCREEN_MOBILE_PROFILE_VIEW: "screen.mobile.profile.view",
  USERS_READ: "users.read",
  INCENTIVES_CONFIG_READ: "incentives.config.read",
  INCENTIVES_CONFIG_MANAGE: "incentives.config.manage",
  INCENTIVES_SCHEDULE_MANAGE: "incentives.schedule.manage",
  INCENTIVES_PAYOUTS_READ: "incentives.payouts.read",
  INCENTIVES_PAYOUTS_SUBMIT: "incentives.payouts.submit",
  INCENTIVES_PAYOUTS_DECIDE: "incentives.payouts.decide",
  INCENTIVES_PAYOUTS_EXPORT: "incentives.payouts.export",
  INCENTIVES_PAYOUTS_SETTLE: "incentives.payouts.settle",
  INCENTIVES_PAYOUTS_SELF_APPROVE: "incentives.payouts.self-approve",
  INCENTIVES_REPORTS_READ: "incentives.reports.read",
  SCREEN_INCENTIVE_CONFIG_VIEW: "screen.incentive-config.view",
  SCREEN_INCENTIVE_PAYOUTS_VIEW: "screen.incentive-payouts.view",
  SCREEN_INCENTIVE_REPORTS_VIEW: "screen.incentive-reports.view",
  SCREEN_MOBILE_INCENTIVES_VIEW: "screen.mobile.incentives.view",
} as const;

export const PRODUCT_SCREEN_KEYS = [
  "dashboard",
  "analytics",
  "leads",
  "onboarding",
  "role-management",
  "incentive-config",
  "incentive-payouts",
  "incentive-reports",
  "audit-log",
  "lead-rules",
] as const;

export const MOBILE_SCREEN_KEYS = [
  "mobile.dashboard",
  "mobile.leaderboard",
  "mobile.profile",
  "mobile.incentives",
] as const;

const ALL_SCREEN_KEYS = [
  ...PRODUCT_SCREEN_KEYS,
  ...MOBILE_SCREEN_KEYS,
] as const;

export type ProductScreenKey = (typeof PRODUCT_SCREEN_KEYS)[number];
export type CapabilityScreenKey = (typeof ALL_SCREEN_KEYS)[number];

const platformSchema = z.enum(["web", "mobile"]);
const screenSchema = z
  .object({
    key: z.enum(ALL_SCREEN_KEYS),
    visible: z.boolean(),
  })
  .strict();

const uniqueStrings = <T extends string>(values: readonly T[]) =>
  values.length === new Set(values).size;

const capabilityResponseSchema = z
  .object({
    contractVersion: z.literal(1),
    authorizationVersion: z.string().trim().min(1),
    generatedAt: z
      .string()
      .refine(
        (value) => Number.isFinite(Date.parse(value)),
        "generatedAt must be an ISO-compatible date",
      ),
    platforms: z.array(platformSchema).refine(uniqueStrings, {
      message: "platforms must not contain duplicate values",
    }),
    capabilities: z.array(z.string().trim().min(1)).refine(uniqueStrings, {
      message: "capabilities must not contain duplicate values",
    }),
    screens: z.array(screenSchema),
    scopeHints: z
      .object({
        leads: z
          .object({
            assignedOnly: z.boolean(),
            reportingScope: z.enum(["none", "descendants"]),
          })
          .strict(),
      })
      .strict(),
  })
  .strict()
  .superRefine((contract, context) => {
    const screens = new Map(
      contract.screens.map((screen) => [screen.key, screen]),
    );

    if (screens.size !== contract.screens.length) {
      context.addIssue({
        code: "custom",
        message: "screens must not contain duplicate keys",
      });
    }

    for (const key of PRODUCT_SCREEN_KEYS) {
      if (!screens.has(key)) {
        context.addIssue({
          code: "custom",
          message: `screens must include ${key}`,
        });
      }
    }

    const capabilities = new Set(contract.capabilities);
    for (const screen of contract.screens) {
      if (!screen.visible) continue;

      // The audit log and lead-rules screens have no screen.*.view grant: it is gated by the fixed platform-admin capability alone.
      const screenCapability =
        screen.key === "audit-log" || screen.key === "lead-rules"
          ? CAPABILITY_KEYS.PLATFORM_ROLE_MANAGEMENT_ADMIN
          : `screen.${screen.key}.view`;
      const screenPlatform = MOBILE_SCREEN_KEYS.includes(
        screen.key as (typeof MOBILE_SCREEN_KEYS)[number],
      )
        ? "mobile"
        : "web";
      const requiredCapabilities =
        screen.key === "role-management"
          ? [CAPABILITY_KEYS.PLATFORM_ROLE_MANAGEMENT_ADMIN]
          : [];
      if (
        !contract.platforms.includes(screenPlatform) ||
        !capabilities.has(
          screenPlatform === "mobile"
            ? CAPABILITY_KEYS.PLATFORM_MOBILE_ACCESS
            : CAPABILITY_KEYS.PLATFORM_WEB_ACCESS,
        ) ||
        !capabilities.has(screenCapability) ||
        requiredCapabilities.some((capability) => !capabilities.has(capability))
      ) {
        context.addIssue({
          code: "custom",
          message: `visible screen ${screen.key} has inconsistent capability data`,
        });
      }
    }
  });

const envelopeSchema = z
  .object({
    success: z.literal(true),
    data: capabilityResponseSchema,
  })
  .passthrough();

export type CapabilityContract = z.infer<typeof capabilityResponseSchema>;

export class CapabilityContractError extends Error {
  constructor(message = "The server returned an invalid capability contract") {
    super(message);
    this.name = "CapabilityContractError";
  }
}

export const parseCapabilityEnvelope = (
  payload: unknown,
): CapabilityContract => {
  const parsed = envelopeSchema.safeParse(payload);
  if (!parsed.success) {
    throw new CapabilityContractError();
  }

  return parsed.data.data;
};

/**
 * Capability enforcement is now the default after the backend contract and
 * legacy backfill were verified. Set the flag to the literal string "false"
 * only as an emergency compatibility rollback.
 */
export const isCapabilityGuardEnabled = (value: string | undefined): boolean =>
  value !== "false";
