/** Service Advisors (SA / BSA) always keep exactly one role. Mirrors the backend rule. */
export const isSingleRoleOnly = (roleName: string): boolean =>
  /service advisor|\bbsa\b/i.test(roleName);
