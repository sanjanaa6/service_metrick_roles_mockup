import api from "@/config/axios-instance";
import { useUser } from "@/lib/protected-routes";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useLocation } from "react-router-dom";
import { useEffect, useRef, type ReactNode } from "react";
import {
  capabilityQueryKey,
  fetchCapabilityContract,
} from "./capability-client";
import { type ProductScreenKey } from "./capability-contract";
import { CapabilityAccessContext } from "./capability-context";
import {
  getScreenAccess,
  type CapabilityLoadStatus,
  type ScreenAccess,
} from "./screen-access";

const capabilityOptions = (userId: string) =>
  queryOptions({
    queryKey: capabilityQueryKey(userId),
    queryFn: () => fetchCapabilityContract(api),
    retry: false,
    staleTime: 60_000,
  });

export const CapabilityProvider = ({ children }: { children: ReactNode }) => {
  const userId = useUser().data?.user?.uid ?? "1";
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);
  const queryClient = useQueryClient();
  const guardEnabled = true;

  const query = useQuery({
    ...capabilityOptions(userId),
    enabled: Boolean(userId),
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    if (!userId) return;
    void queryClient.fetchQuery(capabilityOptions(userId)).catch(() => undefined);
  }, [pathname, queryClient, userId]);

  let status: CapabilityLoadStatus = "ready";
  if (!userId || query.isPending || (!query.data && query.isFetching)) {
    status = "loading";
  } else if (isAxiosError(query.error) && query.error.response?.status === 403) {
    status = "denied";
  } else if (query.isError || !query.data) {
    status = "error";
  }
  const contract = status === "ready" ? query.data : undefined;

  const refresh = async () => {
    await query.refetch();
  };

  const getAccess = (
    screen: ProductScreenKey,
    options?: { forceEnforcement?: boolean },
  ): ScreenAccess =>
    getScreenAccess({
      guardEnabled: guardEnabled || Boolean(options?.forceEnforcement),
      forceEnforcement: options?.forceEnforcement,
      status,
      contract,
      screen,
    });

  return (
    <CapabilityAccessContext.Provider
      value={{
        guardEnabled,
        status,
        contract,
        getAccess,
        refresh,
      }}
    >
      {children}
    </CapabilityAccessContext.Provider>
  );
};
