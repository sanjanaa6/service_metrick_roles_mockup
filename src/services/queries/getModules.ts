// Dummy endpoint to get modules
export type ModuleOption = {
  key: string;
  value: string;
};

export type GetModulesResponse = {
  success: boolean;
  data: ModuleOption[];
};

const modules: ModuleOption[] = [
  { key: "ClickDent", value: "ClickDent" },
  { key: "ClickPolicy", value: "ClickPolicy" },
  { key: "VAS", value: "VAS" },
];

export const getModules = async (): Promise<GetModulesResponse> => {
  // Simulate API delay
  await new Promise((resolve) => setTimeout(resolve, 300));

  return {
    success: true,
    data: modules,
  };
};
