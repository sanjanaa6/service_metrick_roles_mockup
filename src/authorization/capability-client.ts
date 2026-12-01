import {
  parseCapabilityEnvelope,
  type CapabilityContract,
} from "./capability-contract";

export type CapabilityHttpClient = {
  get(path: string): Promise<{ data: unknown }>;
};

export const capabilityQueryKeyPrefix = [
  "authorization",
  "capabilities",
] as const;

export const capabilityQueryKey = (subjectId: string) =>
  [...capabilityQueryKeyPrefix, subjectId] as const;

export const fetchCapabilityContract = async (
  client: CapabilityHttpClient,
): Promise<CapabilityContract> => {
  const response = await client.get("/context/capabilities");
  return parseCapabilityEnvelope(response.data);
};
