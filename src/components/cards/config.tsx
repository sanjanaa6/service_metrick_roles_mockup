// cardConfig.ts
import type { CardDetails } from "./card-section";

/** Compute % share of total, rounded to 1 decimal. Returns undefined when total is 0. */
const pctOfTotal = (part: number, total: number): number | undefined =>
  total > 0 ? Math.round((part / total) * 1000) / 10 : undefined;

export const getCardDetails = (stats: CardDetails) => {
  const total = stats?.trueTotal ?? 0;
  const qualifiedLead = stats?.qualifiedLead ?? 0;
  const followUp = stats?.followUp ?? 0;
  const confirmed = stats?.confirmed ?? 0;
  const leadConverted = stats?.leadConverted ?? 0;
  const leadLost = stats?.leadLost ?? 0;

  return [
    {
      key: "leadsGenerated",
      title: "Leads Generated",
      value: total,
      trend: undefined, // total is 100% of itself — no trend needed
    },
    {
      key: "qualifiedLeads",
      title: "Qualified Leads",
      value: qualifiedLead,
      trend: pctOfTotal(qualifiedLead, total),
    },
    {
      key: "followUp",
      title: "Follow Up",
      value: followUp,
      trend: pctOfTotal(followUp, total),
    },
    {
      key: "confirmed",
      title: "Confirmed",
      value: confirmed,
      trend: pctOfTotal(confirmed, total),
    },
    {
      key: "leadsConverted",
      title: "Converted",
      value: leadConverted,
      trend: pctOfTotal(leadConverted, total),
    },
    {
      key: "leadsLost",
      title: "Lead Lost",
      value: leadLost,
      trend: pctOfTotal(leadLost, total),
    },
  ];
};
