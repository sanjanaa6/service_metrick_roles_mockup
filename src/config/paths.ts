export const paths = {
  auth: {
    login: {
      path: "/auth/login",
      getHref: (redirectTo?: string | null | undefined) =>
        `/auth/login${
          redirectTo ? `?redirectTo=${encodeURIComponent(redirectTo)}` : ""
        }`,
    },
    signup: {
      path: "/auth/signup",
      getHref: () => "/auth/signup",
    },
    passwordReset: {
      path: "/auth/password-reset",
      getHref: () => "/auth/password-reset",
    },
    resetPassword: {
      path: "/auth/reset-password",
      getHref: () => "/auth/reset-password",
    },
  },

  app: {
    home: {
      path: "/",
      getHref: () => "/",
    },
    analytics: {
      path: "/analytics",
      getHref: () => "/analytics",
    },
    allLeads: {
      path: "/all-leads",
      getHref: () => "/all-leads",
    },
    leadDetails: {
      path: "/lead-details/:id",
      getHref: () => "/lead-details/:id",
    },

    // Recommendations section
    dent: {
      path: "/recommendation/dent",
      getHref: () => "/recommendation/dent",
    },
    tyre: {
      path: "/recommendation/tyre",
      getHref: () => "/recommendation/tyre",
    },
    policy: {
      insurance: {
        path: "/recommendation/policy-insurance",
        getHref: () => "/recommendation/policy-insurance",
      },
      emission: {
        path: "/recommendation/policy-emission",
        getHref: () => "/recommendation/policy-emission",
      },
      fc: {
        path: "/recommendation/policy-fc",
        getHref: () => "/recommendation/policy-fc",
      },
    },
    onboarding: {
      path: "/onboarding",
      getHref: () => "/onboarding",
    },
    roleManagement: {
      path: "/role-management",
      getHref: () => "/role-management",
    },
    configuration: {
      path: "/configuration",
      getHref: (section?: "roles" | "incentives" | "lead-rules") =>
        section ? `/configuration?section=${section}` : "/configuration",
    },
    incentiveConfig: {
      path: "/incentives/config",
      getHref: () => "/incentives/config",
    },
    incentivePayouts: {
      path: "/incentives/payouts",
      getHref: () => "/incentives/payouts",
    },
    incentiveReports: {
      path: "/incentives/reports",
      getHref: () => "/incentives/reports",
    },
    auditLog: {
      path: "/audit-log",
      getHref: () => "/audit-log",
    },
    leadRules: {
      path: "/lead-rules",
      getHref: () => "/lead-rules",
    },
    settings: {
      path: "/settings",
      getHref: () => "/settings",
    },
  },
} as const;
