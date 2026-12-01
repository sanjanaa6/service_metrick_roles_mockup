import type { LeadRuleMeta, LeadRuleSubmodule } from "@/services/lead-rules-client";
import { parseValue } from "./value";

/** Confirm changes to rules that determine when a duplicate earns no incentive. */
export const MONEY_RULE = "duplicate_window_days";
export const needsConfirm = (ruleKey: string) =>
  ruleKey === MONEY_RULE || ruleKey === "ew_manual_duplicate_policy";

/** Rules grouped for the navigation, each with how many values differ from the built-in. */
export function groupRules(rules: LeadRuleMeta[], submodules: LeadRuleSubmodule[]) {
  const out = new Map<string, { key: string; label: string; custom: number }[]>();
  for (const r of rules) {
    let custom = 0;
    for (const s of submodules) {
      const x = s.rules.find((y) => y.key === r.key);
      if (x) custom += (x.orgValue !== null ? 1 : 0) + x.overrides.length;
    }
    out.set(r.group, [...(out.get(r.group) ?? []), { key: r.key, label: r.label, custom }]);
  }
  return [...out.entries()];
}

/**
 * State of one editable default: the parsed value, whether to show a range error, and whether Save
 * is allowed. Saving the value that is already your custom setting is a no-op, so it stays disabled.
 */
export function editState(draft: string, meta: LeadRuleMeta | undefined, orgValue: number | null) {
  const parsed = meta ? parseValue(draft, meta.min, meta.max, meta.options) : null;
  const invalid = draft.trim() !== "" && parsed === null;
  const unchanged = parsed !== null && orgValue !== null && parsed === orgValue;
  return { parsed, invalid, canSave: parsed !== null && !unchanged };
}
