import { useSyncExternalStore } from "react";
import { mockStore } from "./mock-store";
import {
  computeUserBreakdown,
  useAccountsExecutiveStore,
} from "./accounts-executive-store";
import type { BranchUser } from "@/types/onboarding-types";

export type TlPeriodKey = "today" | "this-week" | "this-month" | "this-quarter";

export const TL_PERIOD_OPTIONS: Array<{ value: TlPeriodKey; label: string; factor: number }> = [
  { value: "today", label: "Today", factor: 0.12 },
  { value: "this-week", label: "This Week", factor: 0.35 },
  { value: "this-month", label: "This Month", factor: 1 },
  { value: "this-quarter", label: "This Quarter", factor: 2.7 },
];

export type LeadActivityStatus = "Converted" | "Qualified" | "Follow Up" | "Cold";

export type SaLeadActivityRecord = {
  id: string;
  vehicleNumber: string;
  model: string;
  customerName: string;
  submoduleId: number;
  submoduleName: string;
  status: LeadActivityStatus;
  potentialRevenue: number;
  generatedRevenue: number;
  timeAgo: string;
};

export type SaModulePerformance = {
  submoduleId: number;
  submoduleName: string;
  generatedLeads: number;
  qualifiedLeads: number;
  convertedLeads: number;
  qualifiedRevenue: number;
  generatedRevenue: number;
};

export type SaCoachingNote = {
  id: string;
  note: string;
  createdAt: string;
};

export type SaPerformanceRow = {
  userId: number;
  empId: string;
  name: string;
  email: string;
  phoneNumber: string | null;
  branchId: number;
  branchName: string;
  isActive: boolean;
  generatedLeads: number;
  qualifiedLeads: number;
  followUpLeads: number;
  coldLeads: number;
  convertedLeads: number;
  qualificationRate: number;
  conversionRate: number;
  qualifiedRevenue: number;
  generatedRevenue: number;
  avgDealValue: number;
  incentiveAccrued: number;
  lastActivityAt: string;
  lastActivityNote: string;
  performanceBand: "Top Performer" | "On Track" | "Needs Coaching";
  modules: SaModulePerformance[];
  recentActivities: SaLeadActivityRecord[];
  coachingNotes: SaCoachingNote[];
};

const VEHICLE_MODELS = [
  "Innova Hycross",
  "Fortuner",
  "Urban Cruiser Hyryder",
  "Glanza",
  "Rumion",
  "Innova Crysta",
];

const CUSTOMER_NAMES = [
  "Raghavendra Rao",
  "Meenakshi Iyer",
  "Arjun Menon",
  "Sneha Kulkarni",
  "Vikram Deshmukh",
  "Ananya Shetty",
  "Karthikeya Prasad",
  "Divya Subramanian",
];

const TIME_AGO_SLOTS = [
  "18 mins ago",
  "1 hr ago",
  "2 hrs ago",
  "Today, 10:15 AM",
  "Yesterday, 4:40 PM",
  "2 days ago",
];

const AVG_TICKET_BY_SUBMODULE: Record<number, number> = {
  1: 18500, // Dent
  2: 24500, // Insurance
  3: 1800, // Emission
  4: 4200, // FC
  9: 16000, // Extended Warranty
  10: 8500, // Battery
};

// Strictly in-memory coaching notes per SA userId (never touches browser storage)
let coachingNotesMap = new Map<number, SaCoachingNote[]>([
  [
    21,
    [
      {
        id: "cn-21-1",
        note: "Strong Insurance & Dent conversion momentum this week; focus on closing 2 pending Hycross renewals.",
        createdAt: "Today, 10:30 AM",
      },
    ],
  ],
]);

const noteListeners = new Set<() => void>();
let noteVersion = 0;

const subscribeNotes = (listener: () => void) => {
  noteListeners.add(listener);
  return () => noteListeners.delete(listener);
};

export const addSaCoachingNote = (userId: number, note: string) => {
  const trimmed = note.trim();
  if (!trimmed) return;
  const current = coachingNotesMap.get(userId) ?? [];
  const next = new Map(coachingNotesMap);
  next.set(userId, [
    {
      id: `cn-${userId}-${Date.now()}`,
      note: trimmed,
      createdAt: "Just now",
    },
    ...current,
  ]);
  coachingNotesMap = next;
  noteVersion += 1;
  for (const listener of noteListeners) listener();
};

const buildSaPerformanceRow = (
  user: BranchUser,
  branchName: string,
  periodFactor: number,
  configs: ReturnType<typeof useAccountsExecutiveStore>["configs"],
  aeUsers: ReturnType<typeof useAccountsExecutiveStore>["users"],
): SaPerformanceRow => {
  const uid = Number(user.user_id) || 100;
  const subModules = mockStore.submodules;
  const aeMatch = aeUsers.find((a) => a.userId === uid);
  const aeBreakdown = aeMatch ? computeUserBreakdown(aeMatch, configs) : null;

  const modules: SaModulePerformance[] = subModules.map((sm, idx) => {
    const seed = (uid * 7 + (idx + 1) * 13) % 11;
    const baseGenerated = 4 + seed;
    const generatedLeads = Math.max(1, Math.round(baseGenerated * periodFactor));
    const qualRatio = 0.58 + ((uid + idx) % 4) * 0.06;
    const convRatio = 0.42 + ((uid + idx * 2) % 5) * 0.06;

    const qualifiedLeads = Math.min(
      generatedLeads,
      Math.max(aeMatch ? 1 : 0, Math.round(generatedLeads * qualRatio)),
    );
    const convertedLeads = Math.min(
      qualifiedLeads,
      Math.round(qualifiedLeads * convRatio),
    );
    const ticket = AVG_TICKET_BY_SUBMODULE[sm.id] ?? 10000;
    const qualifiedRevenue = qualifiedLeads * ticket;
    const generatedRevenue = convertedLeads * Math.round(ticket * 0.94);

    return {
      submoduleId: sm.id,
      submoduleName: sm.name,
      generatedLeads,
      qualifiedLeads,
      convertedLeads,
      qualifiedRevenue,
      generatedRevenue,
    };
  });

  const generatedLeads = modules.reduce((s, m) => s + m.generatedLeads, 0);
  const qualifiedLeads = modules.reduce((s, m) => s + m.qualifiedLeads, 0);
  const convertedLeads = modules.reduce((s, m) => s + m.convertedLeads, 0);
  const coldLeads = Math.max(0, Math.round((generatedLeads - qualifiedLeads) * 0.45));
  const followUpLeads = Math.max(0, generatedLeads - qualifiedLeads - coldLeads);

  const qualifiedRevenue = modules.reduce((s, m) => s + m.qualifiedRevenue, 0);
  const generatedRevenue = modules.reduce((s, m) => s + m.generatedRevenue, 0);
  const qualificationRate =
    generatedLeads > 0 ? Math.round((qualifiedLeads / generatedLeads) * 100) : 0;
  const conversionRate =
    qualifiedLeads > 0 ? Math.round((convertedLeads / qualifiedLeads) * 100) : 0;
  const avgDealValue =
    convertedLeads > 0 ? Math.round(generatedRevenue / convertedLeads) : 0;

  const incentiveAccrued = Math.round((aeBreakdown?.totalIncentive ?? qualifiedLeads * 320) * Math.min(1, periodFactor + 0.15));

  const recentActivities: SaLeadActivityRecord[] = subModules.slice(0, 5).map((sm, idx) => {
    const statuses: LeadActivityStatus[] = ["Converted", "Qualified", "Follow Up", "Converted", "Cold"];
    const status = statuses[(uid + idx) % statuses.length];
    const ticket = AVG_TICKET_BY_SUBMODULE[sm.id] ?? 12000;
    const regNum = `KA0${((uid + idx) % 5) + 1}${String.fromCharCode(65 + (idx % 12))}${String.fromCharCode(65 + ((uid + idx) % 12))}${1020 + ((uid * 19 + idx * 73) % 8800)}`;
    return {
      id: `act-${uid}-${idx + 1}`,
      vehicleNumber: regNum,
      model: VEHICLE_MODELS[(uid + idx) % VEHICLE_MODELS.length],
      customerName: CUSTOMER_NAMES[(uid + idx) % CUSTOMER_NAMES.length],
      submoduleId: sm.id,
      submoduleName: sm.name,
      status,
      potentialRevenue: status === "Cold" ? 0 : ticket,
      generatedRevenue: status === "Converted" ? ticket : 0,
      timeAgo: TIME_AGO_SLOTS[(uid + idx) % TIME_AGO_SLOTS.length],
    };
  });

  const performanceBand: SaPerformanceRow["performanceBand"] =
    conversionRate >= 54 ? "Top Performer" : conversionRate >= 42 ? "On Track" : "Needs Coaching";

  const topRecent = recentActivities[0];

  return {
    userId: uid,
    empId: user.employee_id || `NT-SA-${1000 + uid}`,
    name: user.name,
    email: user.email,
    phoneNumber: user.phone_number,
    branchId: user.branch_ids?.[0] ?? 1,
    branchName,
    isActive: user.is_active !== false,
    generatedLeads,
    qualifiedLeads,
    followUpLeads,
    coldLeads,
    convertedLeads,
    qualificationRate,
    conversionRate,
    qualifiedRevenue,
    generatedRevenue,
    avgDealValue,
    incentiveAccrued,
    lastActivityAt: topRecent?.timeAgo ?? "Today",
    lastActivityNote: topRecent
      ? `${topRecent.status} ${topRecent.submoduleName} · ${topRecent.vehicleNumber}`
      : "Active on floor",
    performanceBand,
    modules,
    recentActivities,
    coachingNotes: coachingNotesMap.get(uid) ?? [],
  };
};

export const useTeamLeadPerformance = (tlUserId: number, period: TlPeriodKey) => {
  useSyncExternalStore(mockStore.subscribe, mockStore.getVersion, mockStore.getVersion);
  useSyncExternalStore(subscribeNotes, () => noteVersion, () => noteVersion);
  const { configs, users: aeUsers } = useAccountsExecutiveStore();

  const tlRecord = mockStore.users.find((u) => Number(u.user_id) === tlUserId);
  // Team Lead can have only 1 branch attached
  const attachedBranchId = tlRecord?.branch_ids?.[0] ?? 1;
  const attachedBranch =
    mockStore.branches.find((b) => b.id === attachedBranchId) ?? mockStore.branches[0];
  const branchName = attachedBranch?.name ?? "Nandi Toyota Hosur Road";

  const periodFactor =
    TL_PERIOD_OPTIONS.find((p) => p.value === period)?.factor ?? 1;

  // All Service Advisors mapped under this Team Lead via onboarding or reporting manager edit
  const managedSaUsers = mockStore.users.filter((u) => {
    const isSa =
      u.role?.id === 14 ||
      u.role?.name.toLowerCase().includes("service advisor") ||
      (u.additional_roles ?? []).some((r) => r.id === 14);
    const reportsToTl = u.reporting_to?.id === tlUserId;
    return isSa && reportsToTl;
  });

  const rows = managedSaUsers.map((sa) =>
    buildSaPerformanceRow(
      sa,
      mockStore.branches.find((b) => b.id === sa.branch_ids?.[0])?.name ?? branchName,
      periodFactor,
      configs,
      aeUsers,
    ),
  );

  return {
    tlRecord,
    attachedBranchId,
    branchName,
    saRows: rows,
  };
};

export const downloadTlPerformanceCsv = (
  tlName: string,
  branchName: string,
  periodLabel: string,
  rows: SaPerformanceRow[],
) => {
  if (rows.length === 0) return;
  const headers = [
    "Team Lead",
    "Branch",
    "Period",
    "SA Name",
    "Employee ID",
    "Status",
    "Generated Leads",
    "Qualified Leads",
    "Qualification Rate (%)",
    "Converted Leads",
    "Conversion Rate (%)",
    "Qualified Pipeline Revenue (INR)",
    "Revenue Generated (INR)",
    "SA Incentive Accrued (INR)",
    "Performance Band",
    "Last Activity",
  ];
  const lines = [
    headers.join(","),
    ...rows.map((r) =>
      [
        `"${tlName.replace(/"/g, '""')}"`,
        `"${branchName.replace(/"/g, '""')}"`,
        `"${periodLabel}"`,
        `"${r.name.replace(/"/g, '""')}"`,
        r.empId,
        r.isActive ? "Active" : "Inactive",
        r.generatedLeads,
        r.qualifiedLeads,
        `${r.qualificationRate}%`,
        r.convertedLeads,
        `${r.conversionRate}%`,
        r.qualifiedRevenue,
        r.generatedRevenue,
        r.incentiveAccrued,
        r.performanceBand,
        `"${r.lastActivityAt} - ${r.lastActivityNote.replace(/"/g, '""')}"`,
      ].join(","),
    ),
  ];

  const blob = new Blob([`\uFEFF${lines.join("\n")}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `tl-sa-performance-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};
