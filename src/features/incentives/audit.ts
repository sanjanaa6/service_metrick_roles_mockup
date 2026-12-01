import type { AuditEntry } from "@/services/incentive-client";

export type AuditLine = { what: string; detail: string; flag?: string };

const PAYOUT: Record<string, string> = {
  requested: "Sent for approval",
  approved: "Approved",
  rejected: "Rejected",
  payment_waiting: "Marked as sent for payment",
  paid: "Marked as paid",
  to_be_paid: "Taken back (withdrawn)",
};

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const humanize = (s: string) => s.replace(/[_-]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());
const keys = (v: unknown): string[] =>
  v && typeof v === "object" && Array.isArray((v as { capability_keys?: unknown }).capability_keys)
    ? ((v as { capability_keys: string[] }).capability_keys)
    : [];
const pick = (v: unknown, k: string): unknown => (v && typeof v === "object" ? (v as Record<string, unknown>)[k] : undefined);

/** One plain sentence per record; money is passed in so the file stays free of UI imports. */
export function describeAudit(e: AuditEntry, money: (n: number) => string): AuditLine {
  if (e.category === "payout") {
    const voided = e.note?.startsWith("voided:") ?? false;
    const self = e.note?.startsWith("[Self-") ?? false;
    const base = voided ? "Incentive cancelled (lead went Cold or Lost)" : (PAYOUT[e.action] ?? humanize(e.action));
    const bits = [
      e.reference,
      e.rows !== null ? count(e.rows, "incentive", "incentives") : null,
      e.amount !== null ? money(e.amount) : null,
    ].filter(Boolean);
    const note = e.note && !voided ? e.note.replace(/^\[Self-[^\]]*\]\s*/, "") : "";
    return {
      what: base,
      detail: [bits.join(" · "), note && `Note: ${note}`].filter(Boolean).join(" — "),
      flag: self ? "Own request" : undefined,
    };
  }
  if (e.category === "file") {
    const scope = pick(e.detail, "scope");
    if (e.action === "payout_export") {
      const r = pick(scope, "requests");
      const n = Array.isArray(r) ? r.length : Number(r ?? 0); // older records list the ids, newer ones the count
      return { what: "Downloaded the approved payment sheet", detail: `${count(n, "request", "requests")}, ${count(Number(pick(scope, "lines") ?? 0), "line", "lines")}` };
    }
    const result = pick(e.detail, "new");
    return {
      what: "Uploaded a payment sheet",
      detail: `${count(Number(pick(scope, "lines") ?? 0), "line", "lines")}: ${Number(pick(result, "paid") ?? 0)} marked paid, ${Number(pick(result, "errors") ?? 0)} with problems`,
    };
  }
  if (e.category === "access") {
    const before = new Set(keys(pick(e.detail, "before")));
    const after = new Set(keys(pick(e.detail, "after")));
    const added = [...after].filter((k) => !before.has(k)).length;
    const removed = [...before].filter((k) => !after.has(k)).length;
    return {
      what: `Changed permissions of role “${e.reference ?? "unknown"}”`,
      detail: before.size === 0 && after.size === 0 ? "" : `${added} added, ${removed} removed`,
    };
  }
  if (e.action === "lead_rule") {
    const key = pick(pick(e.detail, "scope"), "ruleKey");
    const result = pick(e.detail, "new");
    const v = pick(result, "value");
    const rows = Number(pick(result, "rows") ?? 0);
    return {
      what: `Changed lead rule${typeof key === "string" ? `: ${humanize(key)}` : ""}`,
      detail: `${v === null || v === undefined ? "Reset to inherited value" : `Set to ${v}`}, ${count(rows, "setting", "settings")}`,
    };
  }
  return { what: `Changed incentive setting: ${humanize(e.action)}`, detail: "" };
}
