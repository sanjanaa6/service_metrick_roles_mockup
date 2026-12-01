import { getViewById, getViews, createView, deleteView } from "@/services/queries/views";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { viewToUrlParams, convertFiltersToView } from "@/utils/view-mapper";
import { useMemo, useCallback, useRef } from "react";
import { parseSearchParamsToFilters } from "@/utils/url-filter-utils";
import { LeadFiltersSchema, LEAD_PRESET_MAPPING } from "@/hooks/configs/lead-filters-config";
import { useSelector } from "react-redux";
import type { RootState } from "@/store/store";

export const useViews = () => {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const viewToDeleteRef = useRef<{ id: number; name: string } | null>(null);
  const userId = useSelector((state: RootState) => state.user.data?.id);

  const activeViewId = searchParams.get("view") || "";

  const setActiveView = useCallback(
    (viewId: string) => {
      setSearchParams((prev) => {
        if (viewId) {
          prev.set("view", viewId);
        } else {
          prev.delete("view");
        }
        return prev;
      });
    },
    [setSearchParams]
  );

  const { data: viewsData, isLoading: isLoadingViews } = useQuery({
    queryKey: ["views", userId],
    queryFn: getViews,
    staleTime: 1000 * 60 * 5,
    enabled: !!userId,
  });

  const views = viewsData?.data || [];

  const currentFilters = useMemo(
    () =>
      parseSearchParamsToFilters(searchParams, {
        presetMapping: LEAD_PRESET_MAPPING,
        schema: LeadFiltersSchema,
      }),
    [searchParams]
  );

  const applyViewFilters = useCallback(
    async (viewId: string) => {
      const viewDetails = await queryClient.fetchQuery({
        queryKey: ["viewById", viewId, userId],
        queryFn: () => getViewById(Number(viewId)),
      });

      if (viewDetails?.data?.view) {
        const urlParams = viewToUrlParams(viewDetails.data.view);
        const newParams = new URLSearchParams();
        newParams.set("view", viewId);
        urlParams.forEach((value: string, key: string) => {
          if (value) {
            newParams.set(key, value);
          }
        });
        setSearchParams(newParams);
      }
    },
    [queryClient, setSearchParams, userId]
  );

  const createViewMutation = useMutation({
    mutationFn: async ({
      name,
      filters,
    }: {
      name: string;
      filters?: Record<string, any>;
    }) => {
      // Prefer the filters the dialog is currently editing. `currentFilters`
      // comes from the URL, so it only holds what has already been applied —
      // using it would save whatever was set before the dialog was opened.
      // The key check guards the first render, where localFilters is still {}.
      const source =
        filters && Object.keys(filters).length > 0 ? filters : currentFilters;
      const filterConfig = convertFiltersToView(source);
      return createView({
        view_name: name.trim(),
        view: filterConfig,
      });
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["views", userId] });
      if (response.data?.id) {
        const newId = String(response.data.id);
        setActiveView(newId);
      }
    },
  });

  const deleteViewMutation = useMutation({
    mutationFn: deleteView,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["views", userId] });
      const viewToDelete = viewToDeleteRef.current;
      if (viewToDelete && String(viewToDelete.id) === activeViewId) {
        const remaining = views.filter((v) => v.id !== viewToDelete.id);
        if (remaining.length) {
          setActiveView(String(remaining[0].id));
        } else {
          setActiveView("");
        }
      }
    },
  });

  return {
    views,
    activeViewId,
    isLoadingViews,
    setActiveView,
    applyViewFilters,
    createView: (name: string, filters?: Record<string, any>) =>
      createViewMutation.mutateAsync({ name, filters }),
    isCreating: createViewMutation.isPending,
    createError: createViewMutation.error?.message || null,
    deleteView: (id: number, name: string) => {
      viewToDeleteRef.current = { id, name };
      return deleteViewMutation.mutateAsync(id);
    },
    isDeleting: deleteViewMutation.isPending,
    deleteError: deleteViewMutation.error?.message || null,
  };
};
