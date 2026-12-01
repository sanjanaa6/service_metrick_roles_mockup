export const mapClickItem = (value: string): string => {
  const mapping: Record<string, string> = {
    ClickDent: "dent",
    ClickPolicy: "policy",
    ClickTyre: "tyre",
  };

  return mapping[value];
};
