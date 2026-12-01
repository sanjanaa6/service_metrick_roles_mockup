import { AxiosError, AxiosHeaders, type AxiosResponse } from "axios";
import { mockStore } from "@/data/mock-store";
import {
  computeUserBreakdown,
  getPersistedAeConfigs,
  getPersistedAeUsers,
  syncDecisionFromSuperAdmin,
} from "@/data/accounts-executive-store";
import {
  mockAuditEntries,
  mockIncentiveItems,
  mockIncentiveRequests,
  mockIncentiveSummary,
  mockIncentiveUsers,
  mockLeadRuleHistory,
  mockLeadRules,
  mockLeads,
  mockPreparedRuns,
  mockPurposeOfVisits,
  mockSchedule,
  mockSwitches,
  mockViews,
  mockActivePlan,
} from "@/data/mock-pages-data";
import type {
  CreateRoleConfigurationInput,
  UpdateRoleConfigurationInput,
} from "@/services/role-configuration-client";
import type {
  CreateBranchPayload,
  CreateOnboardingUserPayload,
  OnboardingPolicyInput,
} from "@/types/onboarding-types";
import type { UpdateOnboardingUserPayload } from "@/services/mutations/updateOnboardingUser";
import type { UpdateUserContactPayload } from "@/services/mutations/updateUserContact";
import type { CreatePurposeOfVisitPayload, UpdatePurposeOfVisitPayload } from "@/types/settings-types";
import type { SetLeadRuleInput } from "@/services/lead-rules-client";

const ok = <T>(data: T): AxiosResponse<T> => ({
  data,
  status: 200,
  statusText: "OK",
  headers: {},
  config: { headers: new AxiosHeaders() },
});

const fail = (message: string, status = 400): never => {
  const headers = new AxiosHeaders();
  throw new AxiosError(
    message,
    status === 404 ? "ERR_BAD_REQUEST" : "ERR_BAD_RESPONSE",
    { headers },
    undefined,
    {
      data: { success: false, message },
      status,
      statusText: "Error",
      headers: {},
      config: { headers },
    },
  );
};

type RequestConfig = {
  params?: Record<string, unknown> | object;
  signal?: AbortSignal;
  responseType?: string;
  headers?: Record<string, unknown>;
  adapter?: string;
  timeout?: number;
  onUploadProgress?: (progressEvent: { loaded: number; total?: number }) => void;
};

const parseBranchScale = (branchParam: unknown): number => {
  if (!branchParam) return 1;
  const id = Number(branchParam);
  if (!Number.isFinite(id)) return 1;
  const weights: Record<number, number> = {
    1: 0.24,
    20: 0.19,
    21: 0.16,
    23: 0.13,
    24: 0.11,
    30: 0.09,
    31: 0.08,
  };
  return weights[id] ?? 0.14;
};

const buildDashboardMetrics = (params: Record<string, unknown> = {}) => {
  const scale = parseBranchScale(params.branch);
  const subModuleId = params.sub_module ? Number(params.sub_module) : null;
  const recMult = params.recommendation === "backdated" ? 0.62 : 1;

  const baseModules = [
    { submoduleId: 1, submoduleName: "Dent", actualRevenue: 485000, potentialRevenue: 710000 },
    { submoduleId: 2, submoduleName: "Insurance", actualRevenue: 690000, potentialRevenue: 920000 },
    { submoduleId: 3, submoduleName: "Emission", actualRevenue: 142000, potentialRevenue: 210000 },
    { submoduleId: 4, submoduleName: "FC", actualRevenue: 198000, potentialRevenue: 275000 },
    { submoduleId: 10, submoduleName: "Battery", actualRevenue: 245000, potentialRevenue: 340000 },
    { submoduleId: 9, submoduleName: "Extended Warranty", actualRevenue: 318000, potentialRevenue: 460000 },
  ]
    .filter((m) => !subModuleId || m.submoduleId === subModuleId)
    .map((m) => ({
      ...m,
      actualRevenue: Math.round(m.actualRevenue * scale * recMult),
      potentialRevenue: Math.round(m.potentialRevenue * scale * recMult),
    }));

  const totalRevenue = baseModules.reduce((acc, m) => acc + m.actualRevenue, 0);
  const potentialTotal = baseModules.reduce((acc, m) => acc + m.potentialRevenue, 0);
  const saRevenue = Math.round(totalRevenue * 0.42);
  const backendRevenue = totalRevenue - saRevenue;

  const subScale = subModuleId ? 0.22 : 1;
  const totalLeads = Math.max(12, Math.round(1284 * scale * subScale * recMult));
  const qualifiedLeads = Math.max(6, Math.round(totalLeads * 0.64));
  const convertedLeads = Math.max(3, Math.round(totalLeads * 0.34));
  const coldLeads = Math.max(2, totalLeads - qualifiedLeads);

  return {
    revenue: {
      total_revenue: totalRevenue,
      qualified_revenue: potentialTotal,
      sa_revenue: saRevenue,
      backend_revenue: backendRevenue,
      revenue_by_module: baseModules,
      vsLastMonth: {
        total_revenue: 12.4,
        sa_revenue: 8.7,
        backend_revenue: 15.2,
      },
    },
    captured: {
      total: totalLeads,
      qualified: qualifiedLeads,
      cold: coldLeads,
      converted: convertedLeads,
      vsLastMonth: {
        total: 9.8,
        qualified: 11.2,
        cold: -4.1,
        converted: 14.6,
      },
    },
    qualified: {
      followUp: Math.round(qualifiedLeads * 0.36),
      outOfReach: Math.round(qualifiedLeads * 0.14),
      confirmed: Math.round(qualifiedLeads * 0.38),
      leadLost: Math.max(1, qualifiedLeads - Math.round(qualifiedLeads * 0.88)),
    },
  };
};

let nextPurposeId = 10;
let nextPlanId = 2;
let currentSchedule = { ...mockSchedule };
let activePlan = mockActivePlan;
let planHistory = mockActivePlan
  ? [
      {
        id: mockActivePlan.id,
        versionCode: mockActivePlan.versionCode,
        effectiveFrom: mockActivePlan.effectiveFrom,
        deactivatedAt: mockActivePlan.deactivatedAt,
      },
    ]
  : [];

const api = {
  async get<T = any>(url: string, config?: RequestConfig): Promise<AxiosResponse<T>> {
    const params = (config?.params ?? {}) as Record<string, unknown>;

    if (url === "/users/me") {
      const isAccountsExec = mockStore.activeRoleId === 15;
      const isTeamLead = mockStore.activeRoleId === 16;
      return ok({
        success: true,
        data: isAccountsExec
          ? {
              id: "354",
              email: "kavya@nanditoyota.com",
              name: "Kavya",
              access: "write",
              branch: "All Branches",
              role: "Accounts Executive",
              role_name: "Accounts Executive",
              org_id: 1,
              system_role: "Finance",
            }
          : isTeamLead
            ? {
                id: "355",
                email: "aravind.tl@nanditoyota.com",
                name: "Aravind Menon",
                access: "write",
                branch: "Nandi Toyota Hosur Road",
                role: "Team Lead",
                role_name: "Team Lead",
                org_id: 1,
                system_role: "Manager",
              }
            : {
                id: "353",
                email: "sanjana@gmail.com",
                name: "Sanjana",
                access: "write",
                branch: "All Branches",
                role: "SuperAdmin",
                role_name: "SuperAdmin",
                org_id: 1,
                system_role: "Admin",
              },
      } as T);
    }
    if (url === "/context/capabilities") {
      return ok({ success: true, data: mockStore.getCapabilityContract(mockStore.activeRoleId) } as T);
    }
    if (url === "/context/branches/me") {
      return ok({
        success: true,
        data: mockStore.branches.map((b) => ({ id: b.id, name: b.name })),
      } as T);
    }
    if (url === "/context/submodules") {
      return ok({
        success: true,
        data: mockStore.submodules.map((s) => ({ id: s.id, name: s.name })),
      } as T);
    }
    if (url === "/context/pics") {
      return ok({
        success: true,
        data: mockStore.users.map((u) => ({ id: Number(u.user_id), name: u.name })),
      } as T);
    }
    if (url === "/context/status-reasons") {
      return ok({
        success: true,
        data: [
          { key: "interested", value: "Customer interested" },
          { key: "callback_requested", value: "Callback requested" },
          { key: "price_concern", value: "Price concern" },
        ],
      } as T);
    }
    if (url === "/context/views") {
      return ok({ success: true, message: "OK", data: mockViews } as T);
    }
    const viewMatch = url.match(/^\/context\/views\/(\d+)$/);
    if (viewMatch) {
      return ok({
        success: true,
        data: { id: Number(viewMatch[1]), view_name: "Insurance Hot Leads", filters: {} },
      } as T);
    }

    if (url === "/leads/revenue-metrics") {
      return ok({ success: true, data: buildDashboardMetrics(params).revenue } as T);
    }
    if (url === "/leads/captured-lead-metrics") {
      return ok({ success: true, data: buildDashboardMetrics(params).captured } as T);
    }
    if (url === "/leads/qualified-lead-metrics") {
      return ok({ success: true, data: buildDashboardMetrics(params).qualified } as T);
    }
    if (url === "/leads/conversion-analytics") {
      return ok({
        success: true,
        data: {
          conversionRates: { totalConversion: 34.2, saConversion: 41.5, backendConversion: 28.9 },
          conversionsByBranch: mockStore.branches.slice(0, 5).map((b, i) => ({
            branchId: b.id,
            branchName: b.name,
            convertedCount: 95 - i * 14,
          })),
          moduleWise: mockStore.submodules.map((s, i) => ({
            submoduleId: s.id,
            submoduleName: s.name,
            totalLeads: 220 - i * 22,
            qualifiedLeads: 145 - i * 15,
            convertedLeads: 78 - i * 8,
            conversionRate: 36 - i * 2,
          })),
        },
      } as T);
    }
    if (url === "/leads/revenue-trend") {
      return ok({
        success: true,
        data: {
          data: [
            { period: 1, startDate: "2026-11-01", endDate: "2026-11-07", saRevenue: 210000, backendRevenue: 295000 },
            { period: 2, startDate: "2026-11-08", endDate: "2026-11-14", saRevenue: 245000, backendRevenue: 310000 },
            { period: 3, startDate: "2026-11-15", endDate: "2026-11-21", saRevenue: 198000, backendRevenue: 274000 },
            { period: 4, startDate: "2026-11-22", endDate: "2026-11-28", saRevenue: 262000, backendRevenue: 348000 },
          ],
        },
      } as T);
    }
    if (url === "/leads/table") {
      return ok({
        success: true,
        data: mockStore.users
          .filter((u) => u.role?.name === "Service Advisor")
          .slice(0, 6)
          .map((u, i) => ({
            id: Number(u.user_id),
            name: u.name,
            email: u.email,
            role_name: u.role?.name ?? "Service Advisor",
            submodule: u.submodules[0] ?? null,
            branch: mockStore.branches[0],
            qualified_leads: 28 - i * 3,
            qualified_revenue: 320000 - i * 25000,
            converted_leads: 14 - i,
            converted_revenue: 195000 - i * 18000,
          })),
      } as T);
    }
    if (url === "/allLeads/filters") {
      return ok({
        success: true,
        data: {
          branch: mockStore.branches.map((b) => b.name),
          module: ["ClickDent", "ClickPolicy", "VAS"],
          sub_module: mockStore.submodules.map((s) => s.name),
          status: ["Qualified", "Follow Up", "Confirmed", "Converted", "Lead Lost", "Closed"],
          type: ["Live", "Backdated"],
        },
      } as T);
    }
    if (url === "/leads") {
      return ok({
        success: true,
        data: mockLeads,
        aggregate: {
          total: mockLeads.length,
          trueTotal: mockLeads.length,
          qualifiedLead: 1,
          followUp: 1,
          confirmed: 1,
          leadConverted: 1,
          leadLost: 0,
          targetLead: mockLeads.length,
          coldLead: 0,
          outOfReach: 0,
          reconnect: 0,
        },
      } as T);
    }
    const leadMatch = url.match(/^\/leads\/(\d+)$/);
    if (leadMatch) {
      const lead = mockLeads.find((l) => l.id === Number(leadMatch[1])) ?? mockLeads[0];
      return ok({ success: true, data: lead } as T);
    }
    const leadHistoryMatch = url.match(/^\/leads\/(\d+)\/histories$/);
    if (leadHistoryMatch) {
      return ok({ success: true, data: [] } as T);
    }

    if (url === "/settings/purpose-of-visit") {
      return ok({ success: true, data: mockPurposeOfVisits } as T);
    }

    if (url === "/incentives/plans/active") {
      return ok({ success: true, data: activePlan } as T);
    }
    if (url === "/incentives/plans") {
      return ok({
        success: true,
        data: planHistory,
        nextCursor: null,
      } as T);
    }
    if (url === "/incentives/switches") {
      if (params.view === "choices") {
        return ok({
          success: true,
          data: [
            ...mockStore.branches.map((b) => ({ kind: "branch" as const, id: b.id, name: b.name })),
            ...mockStore.submodules.map((s) => ({ kind: "category" as const, id: s.id, name: s.name })),
          ],
        } as T);
      }
      return ok({ success: true, data: mockSwitches, nextCursor: null } as T);
    }
    if (url === "/incentives/schedule") {
      return ok({ success: true, data: currentSchedule } as T);
    }
    if (url === "/incentives/summary") {
      return ok({ success: true, data: mockIncentiveSummary } as T);
    }
    if (url === "/incentives/users") {
      return ok({ success: true, data: { users: mockIncentiveUsers, nextAfterUserId: null } } as T);
    }
    if (url === "/incentives/items") {
      return ok({ success: true, data: { items: mockIncentiveItems, nextAfterId: null } } as T);
    }
    if (url === "/incentives/requests") {
      const status = params.status as string | undefined;
      const filtered = status
        ? mockIncentiveRequests.filter((r) => r.statuses.includes(status as any))
        : mockIncentiveRequests;
      return ok({ success: true, data: { requests: filtered, nextAfterId: null } } as T);
    }
    if (url === "/incentives/runs") {
      return ok({ success: true, data: mockPreparedRuns, nextCursor: null } as T);
    }
    if (url === "/incentives/audit") {
      return ok({ success: true, data: { entries: mockAuditEntries, nextCursor: null } } as T);
    }
    if (url === "/incentives/reports/ledger.xlsx") {
      return ok(new Blob(["Ledger Export"], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }) as T);
    }
    if (url.startsWith("/incentives/reports/")) {
      const dimension = url.replace("/incentives/reports/", "") as
        | "overall"
        | "user"
        | "branch"
        | "branch-user"
        | "category";
      if (params.format === "xlsx") {
        return ok(new Blob(["Report Export"], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }) as T);
      }

      const aeUsers = getPersistedAeUsers();
      const aeConfigs = getPersistedAeConfigs();

      const sumMetrics = (
        records: { status: string; amount: number; qualified: number; leads: number }[],
      ) => {
        let leadsGenerated = 0;
        let qualified = 0;
        let earned = 0;
        let paid = 0;
        let awaitingPayment = 0;
        let inProgress = 0;
        let rejected = 0;

        for (const r of records) {
          leadsGenerated += r.leads;
          qualified += r.qualified;
          if (r.status === "Paid") {
            earned += r.amount;
            paid += r.amount;
          } else if (r.status === "Approved") {
            earned += r.amount;
            awaitingPayment += r.amount;
          } else if (r.status === "Rejected") {
            rejected += r.amount;
          } else {
            inProgress += r.amount;
          }
        }
        return { leadsGenerated, qualified, earned, paid, awaitingPayment, inProgress, rejected };
      };

      const perUser = aeUsers.map((u) => {
        const b = computeUserBreakdown(u, aeConfigs);
        return {
          user: u,
          breakdown: b,
          ...sumMetrics([
            {
              status: u.status,
              amount: b.totalIncentive,
              qualified: b.totalQualified,
              leads: u.leads.length,
            },
          ]),
        };
      });

      const totals = sumMetrics(
        perUser.map((x) => ({
          status: x.user.status,
          amount: x.breakdown.totalIncentive,
          qualified: x.breakdown.totalQualified,
          leads: x.user.leads.length,
        })),
      );

      let rows: Record<string, unknown>[] = [];
      if (dimension === "overall") {
        rows = [totals];
      } else if (dimension === "user" || dimension === "branch-user") {
        rows = perUser.map((x) => ({
          userId: x.user.userId,
          userName: x.user.name,
          empId: x.user.empId,
          branchId: x.user.branchId,
          branchName: x.user.branchName,
          leadsGenerated: x.leadsGenerated,
          qualified: x.qualified,
          earned: x.earned,
          paid: x.paid,
          awaitingPayment: x.awaitingPayment,
          inProgress: x.inProgress,
          rejected: x.rejected,
        }));
      } else if (dimension === "branch") {
        const byBranch = new Map<number, typeof perUser>();
        for (const x of perUser) {
          byBranch.set(x.user.branchId, [...(byBranch.get(x.user.branchId) ?? []), x]);
        }
        rows = [...byBranch.entries()].map(([branchId, list]) => ({
          branchId,
          branchName: list[0].user.branchName,
          ...sumMetrics(
            list.map((x) => ({
              status: x.user.status,
              amount: x.breakdown.totalIncentive,
              qualified: x.breakdown.totalQualified,
              leads: x.user.leads.length,
            })),
          ),
        }));
      } else if (dimension === "category") {
        rows = aeConfigs.map((cfg) => {
          const recs = perUser.map((x) => {
            const mod = x.breakdown.modules.find((m) => m.submoduleId === cfg.submoduleId);
            return {
              status: x.user.status,
              amount: mod?.incentiveAmount ?? 0,
              qualified: mod?.qualifiedCount ?? 0,
              leads: mod?.leads.length ?? 0,
            };
          });
          return {
            submoduleId: cfg.submoduleId,
            categoryName: cfg.submoduleName,
            ...sumMetrics(recs),
          };
        });
      }

      return ok({
        success: true,
        data: {
          dimension,
          rows,
          nextCursor: null,
          totals,
        },
      } as T);
    }
    if (url === "/incentives/payments") {
      const aeUsers = getPersistedAeUsers();
      const aeConfigs = getPersistedAeConfigs();
      const paidUsers = aeUsers
        .filter((u) => u.status === "Paid")
        .map((u) => {
          const total = computeUserBreakdown(u, aeConfigs).totalIncentive;
          return {
            paymentId: `PAY-${u.userId}`,
            source: "transfer" as const,
            paymentRequestId: `PR-AE-${u.userId}`,
            userId: u.userId,
            name: u.name,
            empId: u.empId,
            payoutDate: (u.paidAt ?? new Date().toISOString()).slice(0, 10),
            amount: total,
            cashAmount: total,
            deductionAmount: 0,
            approvedBy: "Sanjana (SuperAdmin)",
            taxAmount: 0,
            netAmount: total,
            utr: u.utrNumber ?? `UTR${u.userId}001`,
          };
        });
      return ok({ success: true, data: { payments: paidUsers, nextAfterId: null } } as T);
    }
    if (url === "/incentives/exports/sample") {
      return ok(new Blob(["Sample Payout Sheet"], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }) as T);
    }

    if (url === "/lead-config/rules") {
      return ok({ success: true, data: mockLeadRules } as T);
    }
    if (url === "/lead-config/rules/history") {
      return ok({ success: true, data: mockLeadRuleHistory } as T);
    }

    if (url === "/onboarding/roles" || url === "/onboarding/onboardable-roles") {
      return ok({ success: true, data: mockStore.getOnboardingRoles() } as T);
    }
    if (url === "/onboarding/submodules") {
      return ok({ success: true, data: mockStore.submodules } as T);
    }
    if (url === "/onboarding/branches") {
      return ok({ success: true, data: mockStore.branches } as T);
    }
    if (url === "/onboarding/branch-users/options") {
      return ok({
        success: true,
        data: mockStore.users
          .filter((u) => u.is_active !== false)
          .map((u) => ({ user_id: Number(u.user_id), name: u.name })),
      } as T);
    }
    if (url === "/onboarding/branch-users") {
      const branchId = params.branch_id ? Number(params.branch_id) : undefined;
      const roleId = params.role_id ? Number(params.role_id) : undefined;
      const search = typeof params.search === "string" ? params.search.trim().toLowerCase() : "";
      const page = Number(params.page ?? 1);
      const pageSize = Number(params.page_size ?? 10);
      const sortBy = params.sort_by as string | undefined;
      const sortOrder = params.sort_order === "desc" ? -1 : 1;

      let filtered = mockStore.users.filter((u) => {
        if (branchId && !(u.branch_ids ?? []).includes(branchId)) return false;
        if (roleId && u.role?.id !== roleId) return false;
        if (search) {
          const hay = `${u.name} ${u.email} ${u.employee_id ?? ""} ${u.role?.name ?? ""}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

      if (sortBy) {
        filtered = [...filtered].sort((a, b) => {
          const val = (u: typeof a) =>
            sortBy === "role"
              ? u.role?.name ?? ""
              : sortBy === "email"
              ? u.email
              : sortBy === "employee_id"
              ? u.employee_id ?? ""
              : u.name;
          return val(a).localeCompare(val(b)) * sortOrder;
        });
      }

      const start = (page - 1) * pageSize;
      const items = filtered.slice(start, start + pageSize);
      return ok({
        success: true,
        data: {
          items,
          total: filtered.length,
          page,
          page_size: pageSize,
          total_pages: Math.max(1, Math.ceil(filtered.length / pageSize)),
        },
      } as T);
    }
    if (url === "/onboarding/role-onboarding-options") {
      const roleId = Number(params.role_id ?? 1);
      const branchIds =
        typeof params.branch_ids === "string"
          ? params.branch_ids.split(",").map(Number).filter(Boolean)
          : [];
      return ok({ success: true, data: mockStore.getRoleOnboardingOptions(roleId, branchIds) } as T);
    }
    if (url === "/onboarding/role-onboarding-policies") {
      return ok({ success: true, data: mockStore.getActivePolicies() } as T);
    }

    const configMatch = url.match(/^\/onboarding\/roles\/(\d+)\/configuration$/);
    if (configMatch) {
      const roleId = Number(configMatch[1]);
      const cfg = mockStore.getRoleConfiguration(roleId);
      if (!cfg) return fail("Role not found", 404);
      return ok({ success: true, data: cfg } as T);
    }

    const policyMatch = url.match(/^\/onboarding\/roles\/(\d+)\/onboarding-policy$/);
    if (policyMatch) {
      const roleId = Number(policyMatch[1]);
      return ok({ success: true, data: mockStore.getRoleOnboardingPolicy(roleId) } as T);
    }

    return fail(`Unhandled GET ${url}`, 404);
  },

  async post<T = any>(url: string, body?: unknown, _config?: RequestConfig): Promise<AxiosResponse<T>> {
    if (url === "/onboarding/role-configurations") {
      try {
        const created = mockStore.createRoleConfiguration(body as CreateRoleConfigurationInput);
        return ok({ success: true, data: created } as T);
      } catch (e) {
        return fail(e instanceof Error ? e.message : "Could not create role");
      }
    }

    if (url === "/settings/purpose-of-visit") {
      const payload = body as CreatePurposeOfVisitPayload;
      const created = payload.reasons.map((r) => {
        const entry = {
          id: nextPurposeId++,
          reason: r.trim(),
          is_active: true,
          visible_to: payload.visible_to ?? ("Both" as const),
          created_at: new Date().toISOString(),
        };
        mockPurposeOfVisits.push(entry);
        return entry;
      });
      return ok({ success: true, data: { created, skipped: [] } } as T);
    }

    if (url === "/incentives/plans") {
      const id = nextPlanId++;
      const versionCode = `PLAN-2026-V${id}`;
      const newPlan = {
        id,
        versionCode,
        effectiveFrom: (body as any)?.effective_from ?? "2026-12-02",
        note: (body as any)?.note ?? null,
        createdAt: new Date().toISOString(),
        deactivatedAt: null,
        state: "active" as const,
        rates: ((body as any)?.rates ?? []).map((r: any) => ({
          roleId: r.role_id,
          submoduleId: r.submodule_id,
          amount: r.amount,
        })),
      };
      activePlan = newPlan;
      planHistory = [
        {
          id: newPlan.id,
          versionCode: newPlan.versionCode,
          effectiveFrom: newPlan.effectiveFrom,
          deactivatedAt: null,
        },
        ...planHistory,
      ];
      return ok({ success: true, data: { id: newPlan.id, versionCode: newPlan.versionCode } } as T);
    }

    const deactivatePlanMatch = url.match(/^\/incentives\/plans\/(\d+)\/deactivate$/);
    if (deactivatePlanMatch) {
      const id = Number(deactivatePlanMatch[1]);
      if (activePlan?.id === id) {
        const now = new Date().toISOString();
        activePlan = null;
        planHistory = planHistory.map((p) => (p.id === id ? { ...p, deactivatedAt: now } : p));
      }
      return ok({ success: true, data: null } as T);
    }

    if (url === "/incentives/exports") {
      return ok(new Blob(["Payout Export Sheet"], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }) as T);
    }

    if (url === "/incentives/decisions") {
      const payload = body as { payment_request_ids: string[]; action: "approve" | "reject"; note?: string };
      const targetIds = new Set(payload.payment_request_ids);
      const affectedUserIds: number[] = [];
      for (const req of mockIncentiveRequests) {
        if (!targetIds.has(req.paymentRequestId)) continue;
        req.statuses = [payload.action === "approve" ? "approved" : "rejected"];
        req.decisionNote = payload.note ?? null;
        if (req.byStatus.requested) {
          req.byStatus = {
            [payload.action === "approve" ? "approved" : "rejected"]: req.byStatus.requested,
          };
        }
        affectedUserIds.push(req.userId);
      }
      if (affectedUserIds.length > 0) {
        syncDecisionFromSuperAdmin(
          affectedUserIds,
          payload.action === "approve" ? "Approved" : "Rejected",
          payload.note,
        );
      }
      return ok({ success: true, data: {} } as T);
    }

    if (url === "/onboarding/branch") {
      const payload = body as CreateBranchPayload;
      const newBranch = {
        id: mockStore.nextBranchId++,
        name: payload.name.trim(),
        submodules: (payload.submodules ?? []).map((sm) => {
          const found = mockStore.submodules.find((s) => s.id === sm.submodule_id);
          return {
            id: sm.submodule_id,
            name: found?.name ?? `Submodule #${sm.submodule_id}`,
            potential_revenue: sm.potential_revenue ?? null,
          };
        }),
      };
      mockStore.branches = [...mockStore.branches, newBranch];
      return ok({
        success: true,
        data: { branchId: newBranch.id, name: newBranch.name },
      } as T);
    }

    if (url === "/onboarding/branch-user") {
      const payload = body as CreateOnboardingUserPayload;
      const role = mockStore.roles.find((r) => r.role.id === payload.role_id);
      const subIds = payload.submodule_ids ?? payload.submodules?.map((s) => s.submodule_id) ?? [];
      const branchIds = payload.branch_ids ?? (payload.branch_id ? [payload.branch_id] : []);
      if (role?.role.id === 16 && branchIds.length !== 1) {
        return fail("Team Lead can have only 1 branch attached");
      }
      const reportingUser = payload.reporting_to
        ? mockStore.users.find((u) => Number(u.user_id) === payload.reporting_to)
        : undefined;

      const userIdNum = mockStore.nextUserId++;
      mockStore.users = [
        {
          user_id: String(userIdNum),
          name: payload.name.trim(),
          email: payload.email.trim(),
          phone_number: payload.phone_number ?? null,
          employee_id: payload.employee_id ?? null,
          reporting_to: reportingUser
            ? { id: Number(reportingUser.user_id), name: reportingUser.name }
            : null,
          role: role ? { id: role.role.id, name: role.role.name } : null,
          additional_roles: [],
          submodules: subIds
            .map((id) => mockStore.submodules.find((s) => s.id === id))
            .filter((s): s is NonNullable<typeof s> => Boolean(s))
            .map((s) => ({ id: s.id, name: s.name })),
          branch_ids: branchIds,
          is_active: true,
          can_edit: true,
          can_edit_contact: true,
        },
        ...mockStore.users,
      ];
      mockStore.notify();

      return ok({
        success: true,
        data: { userId: String(userIdNum), email: payload.email },
      } as T);
    }

    return ok({ success: true, data: {} } as T);
  },

  async put<T = any>(url: string, body?: unknown, _config?: RequestConfig): Promise<AxiosResponse<T>> {
    const configMatch = url.match(/^\/onboarding\/roles\/(\d+)\/configuration$/);
    if (configMatch) {
      try {
        const updated = mockStore.updateRoleConfiguration(
          Number(configMatch[1]),
          body as UpdateRoleConfigurationInput,
        );
        return ok({ success: true, data: updated } as T);
      } catch (e) {
        return fail(e instanceof Error ? e.message : "Could not update role configuration");
      }
    }

    const policyMatch = url.match(/^\/onboarding\/roles\/(\d+)\/onboarding-policy$/);
    if (policyMatch) {
      const saved = mockStore.updateRoleOnboardingPolicy(
        Number(policyMatch[1]),
        body as OnboardingPolicyInput,
      );
      return ok({ success: true, data: saved } as T);
    }

    const additionalMatch = url.match(/^\/onboarding\/users\/(\d+)\/additional-roles$/);
    if (additionalMatch) {
      const userId = additionalMatch[1];
      const { role_ids } = body as { role_ids: number[] };
      const target = mockStore.users.find((u) => u.user_id === userId);
      if (!target) return fail("User not found", 404);
      target.additional_roles = role_ids
        .map((id) => mockStore.roles.find((r) => r.role.id === id))
        .filter((r): r is NonNullable<typeof r> => Boolean(r))
        .map((r) => ({ id: r.role.id, name: r.role.name }));
      return ok({ success: true } as T);
    }

    if (url === "/incentives/schedule") {
      const payload = body as { enabled: boolean; day_of_month: number };
      currentSchedule = { enabled: payload.enabled, dayOfMonth: payload.day_of_month };
      return ok({ success: true, data: currentSchedule } as T);
    }
    if (url === "/incentives/switches") {
      const payload = body as {
        enabled: boolean;
        scope: {
          branch_ids?: number[];
          dealership_id?: number;
          zone_id?: number;
          module_id?: number;
          submodule_ids?: number[];
        };
      };
      let changed = 0;
      for (const sw of mockSwitches) {
        const matchBranch =
          !payload.scope.branch_ids?.length || payload.scope.branch_ids.includes(sw.branchId);
        const matchSub =
          !payload.scope.submodule_ids?.length || payload.scope.submodule_ids.includes(sw.submoduleId);
        const matchZone = !payload.scope.zone_id || sw.zoneId === payload.scope.zone_id;
        const matchDealer =
          !payload.scope.dealership_id || sw.dealershipId === payload.scope.dealership_id;
        const matchMod = !payload.scope.module_id || sw.moduleId === payload.scope.module_id;
        if (matchBranch && matchSub && matchZone && matchDealer && matchMod) {
          if (sw.incentiveEnabled !== payload.enabled) changed++;
          sw.incentiveEnabled = payload.enabled;
        }
      }
      return ok({ success: true, data: { changed } } as T);
    }
    if (url === "/lead-config/rules") {
      const payload = body as SetLeadRuleInput;
      let changed = 0;
      const targetSubIds = payload.scope.submodule_ids;
      const targetBranchIds = payload.scope.branch_ids;
      for (const sub of mockLeadRules.submodules) {
        if (targetSubIds?.length && !targetSubIds.includes(sub.id)) continue;
        if (payload.scope.module_id && sub.moduleId !== payload.scope.module_id) continue;
        const rule = sub.rules.find((r) => r.key === payload.rule_key);
        if (!rule) continue;
        if (targetBranchIds?.length) {
          for (const bId of targetBranchIds) {
            if (payload.value === null) {
              rule.overrides = rule.overrides.filter((o) => o.branchId !== bId);
            } else {
              const existing = rule.overrides.find((o) => o.branchId === bId);
              if (existing) existing.value = payload.value;
              else {
                const branch = mockLeadRules.branches.find((b) => b.id === bId);
                rule.overrides.push({ branchId: bId, branchName: branch?.name ?? null, value: payload.value });
              }
            }
            changed++;
          }
        } else {
          mockLeadRuleHistory.unshift({
            id: mockLeadRuleHistory.length + 1,
            at: new Date().toISOString(),
            actorName: "Sanjana",
            ruleKey: payload.rule_key,
            submoduleId: sub.id,
            submoduleName: sub.name,
            branchId: null,
            branchName: null,
            oldValue: rule.orgValue,
            newValue: payload.value,
          });
          rule.orgValue = payload.value;
          changed++;
        }
      }
      return ok({ success: true, data: { changed: changed || 1 } } as T);
    }

    return ok({ success: true, data: {} } as T);
  },

  async patch<T = any>(url: string, body?: unknown): Promise<AxiosResponse<T>> {
    const povMatch = url.match(/^\/settings\/purpose-of-visit\/(\d+)$/);
    if (povMatch) {
      const id = Number(povMatch[1]);
      const payload = body as UpdatePurposeOfVisitPayload;
      const item = mockPurposeOfVisits.find((p) => p.id === id);
      if (!item) return fail("Purpose of visit not found", 404);
      if (payload.reason !== undefined) item.reason = payload.reason;
      if (payload.is_active !== undefined) item.is_active = payload.is_active;
      if (payload.visible_to !== undefined) item.visible_to = payload.visible_to;
      return ok({ success: true, data: item } as T);
    }

    const contactMatch = url.match(/^\/onboarding\/branch-user\/(\d+)\/contact$/);
    if (contactMatch) {
      const userId = contactMatch[1];
      const payload = body as UpdateUserContactPayload;
      const target = mockStore.users.find((u) => u.user_id === userId);
      if (!target) return fail("User not found", 404);
      if (payload.email !== undefined) target.email = payload.email;
      if (payload.phone_number !== undefined) target.phone_number = payload.phone_number;
      return ok({
        success: true,
        data: {
          userId: Number(userId),
          email: target.email,
          phone_number: target.phone_number,
        },
      } as T);
    }

    const userMatch = url.match(/^\/onboarding\/branch-user\/(\d+)$/);
    if (userMatch) {
      const userId = userMatch[1];
      const payload = body as UpdateOnboardingUserPayload;
      const target = mockStore.users.find((u) => u.user_id === userId);
      if (!target) return fail("User not found", 404);

      if (payload.name !== undefined) target.name = payload.name;
      if (payload.email !== undefined) target.email = payload.email;
      if (payload.phone_number !== undefined) target.phone_number = payload.phone_number;
      if (payload.is_active !== undefined) target.is_active = payload.is_active;
      if (payload.employee_id !== undefined) target.employee_id = payload.employee_id;
      if (payload.role_id !== undefined) {
        const r = mockStore.roles.find((entry) => entry.role.id === payload.role_id);
        target.role = r ? { id: r.role.id, name: r.role.name } : null;
      }
      if (payload.branch_ids !== undefined) {
        const nextRoleId = payload.role_id ?? target.role?.id;
        if (nextRoleId === 16 && payload.branch_ids.length !== 1) {
          return fail("Team Lead can have only 1 branch attached");
        }
        target.branch_ids = payload.branch_ids;
      } else if (payload.branch_id !== undefined) {
        target.branch_ids = payload.branch_id ? [payload.branch_id] : [];
      }
      if (payload.reporting_to_id !== undefined) {
        const mgr = payload.reporting_to_id
          ? mockStore.users.find((u) => Number(u.user_id) === payload.reporting_to_id)
          : undefined;
        target.reporting_to = mgr ? { id: Number(mgr.user_id), name: mgr.name } : null;
      }
      const subIds = payload.submodule_ids ?? payload.submodules?.map((s) => s.submodule_id);
      if (subIds !== undefined) {
        target.submodules = subIds
          .map((id) => mockStore.submodules.find((s) => s.id === id))
          .filter((s): s is NonNullable<typeof s> => Boolean(s))
          .map((s) => ({ id: s.id, name: s.name }));
      }
      mockStore.users = [...mockStore.users];
      mockStore.notify();

      return ok({
        success: true,
        data: { userId: Number(userId) },
      } as T);
    }

    return ok({ success: true, data: {} } as T);
  },

  async delete<T = any>(url: string): Promise<AxiosResponse<T>> {
    const deletePlanMatch = url.match(/^\/incentives\/plans\/(\d+)$/);
    if (deletePlanMatch) {
      const id = Number(deletePlanMatch[1]);
      planHistory = planHistory.filter((p) => p.id !== id);
      if (activePlan?.id === id) activePlan = null;
      return ok({ success: true, data: null } as T);
    }

    const policyMatch = url.match(/^\/onboarding\/roles\/(\d+)\/onboarding-policy$/);
    if (policyMatch) {
      mockStore.deactivateRoleOnboardingPolicy(Number(policyMatch[1]));
      return ok({ success: true } as T);
    }

    const userMatch = url.match(/^\/onboarding\/branch-user\/(\d+)$/);
    if (userMatch) {
      const userId = userMatch[1];
      mockStore.users = mockStore.users.filter((u) => u.user_id !== userId);
      mockStore.notify();
      return ok({ success: true } as T);
    }

    return ok({ success: true } as T);
  },
};

export default api;
