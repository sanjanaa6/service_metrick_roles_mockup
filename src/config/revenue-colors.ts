export const REVENUE_COLORS: Record<string, string> = {
  dent: "#3b82f6",
  insurance: "#a855f7",
  emission: "#06b6d4",
  fc: "#f59e0b",
  battery: "#22c55e",
  "extended warranty": "#ef4444",
};

export const getRevenueColor = (submoduleName: string): string => {
  const key = submoduleName.toLowerCase().trim();
  return REVENUE_COLORS[key] || "#6b7280";
};

export const getLighterColor = (hexColor: string, percent: number): string => {
  const hex = hexColor.replace("#", "");
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  const lighterR = Math.min(255, Math.round(r + (255 - r) * (percent / 100)));
  const lighterG = Math.min(255, Math.round(g + (255 - g) * (percent / 100)));
  const lighterB = Math.min(255, Math.round(b + (255 - b) * (percent / 100)));

  return `#${lighterR.toString(16).padStart(2, "0")}${lighterG.toString(16).padStart(2, "0")}${lighterB.toString(16).padStart(2, "0")}`;
};