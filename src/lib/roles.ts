import { useSelector } from "react-redux";
import type { RootState } from "@/store/store";

/**
 * System-level roles, as stored in the backend `system_roles` table and returned
 * by GET /users/me as `system_role`.
 *
 * Note these are *system* roles, not the business roles shown in onboarding. The
 * business role named "SuperAdmin" maps to the ADMIN system role, which is what
 * the backend's `requireAdminRole` middleware checks. Gate on ADMIN rather than on
 * the business role name, so the two sides agree.
 */
export const SYSTEM_ROLES = {
  ADMIN: "Admin",
  PLATFORM_ADMIN: "PlatformAdmin",
  MANAGER: "Manager",
  PIC: "PIC",
  TEAM_LEAD: "Team Lead",
  SERVICE_ADVISOR: "Service Advisor",
} as const;

/**
 * True when the signed-in user is a Superadmin or a Platform Admin. Mirrors the
 * server-side gate on /api/settings/* (`isLegacyAdministrator`), so the UI hides
 * what the API would refuse anyway — the API is still the thing that enforces it.
 */
export function useIsAdmin(): boolean {
  const systemRole = useSelector((state: RootState) => state.user.data?.system_role);
  return systemRole === SYSTEM_ROLES.ADMIN || systemRole === SYSTEM_ROLES.PLATFORM_ADMIN;
}
