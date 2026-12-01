import { memo, useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useDebounce } from "@/hooks/use-debounce";
import SearchBar from "@/components/search-bar/search-bar";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { useCapabilityAccess } from "@/authorization/capability-context";
import type { RootState } from "@/store/store";
import { toast } from "sonner";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { Plus, Trash2, Check, X, Pencil, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  getOnboardingBranchUserOptions,
  getOnboardingBranchUsers,
  type BranchUsersQuery,
} from "@/services/queries/getOnboardingBranchUsers";
import { getOnboardingRoles } from "@/services/queries/getOnboardingRoles";
import { updateUserContact } from "@/services/mutations/updateUserContact";
import { setAdditionalRoles } from "@/services/mutations/setAdditionalRoles";
import AdditionalRolesSelect from "./additional-roles-select";
import { getOnboardableRoles } from "@/services/queries/getOnboardableRoles";
import { updateOnboardingUser } from "@/services/mutations/updateOnboardingUser";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import api from "@/config/axios-instance";
import { AxiosError } from "axios";
import type { ApiErrorResponse } from "@/types/common-types";
import type {
  BranchUser,
  OnboardingBranch,
  OnboardingSubmodule,
  PaginatedBranchUsers,
} from "@/types/onboarding-types";
import UserForm from "./user-form";
import { EditUserDialog } from "./edit-user-dialog";
import { OnboardingSelectContent, OnboardingSelectTrigger } from "./onboarding-select";

// ─── helpers ─────────────────────────────────────────────────────────────────

const deleteUser = async (userId: string | number) => {
  try {
    const res = await api.delete(`/onboarding/branch-user/${userId}`);
    return res.data;
  } catch (e) {
    if (e instanceof AxiosError) {
      const err = e.response?.data as ApiErrorResponse;
      throw new Error(err?.message || "Failed to delete user");
    }
    throw e;
  }
};

const AVATAR_COLORS = [
  "bg-violet-500",
  "bg-indigo-500",
  "bg-rose-500",
  "bg-amber-500",
  "bg-teal-500",
  "bg-sky-500",
  "bg-emerald-500",
  "bg-pink-500",
];

const ROLE_STYLES: Record<string, string> = {
  admin: "bg-rose-100 text-rose-700 border-rose-200",
  manager: "bg-indigo-100 text-indigo-700 border-indigo-200",
  advisor: "bg-amber-100 text-amber-700 border-amber-200",
  technician: "bg-teal-100 text-teal-700 border-teal-200",
  finance: "bg-violet-100 text-violet-700 border-violet-200",
};

const getRoleStyle = (roleName: string) => {
  const key = roleName.toLowerCase();
  for (const prefix of Object.keys(ROLE_STYLES)) {
    if (key.includes(prefix)) return ROLE_STYLES[prefix];
  }
  return "bg-sky-100 text-sky-700 border-sky-200";
};

// ─── editable text cell ───────────────────────────────────────────────────────
interface EditableCellProps {
  value: string;
  onSave: (val: string) => void;
  isSaving?: boolean;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
}

const EditableCell = ({
  value,
  onSave,
  isSaving,
  placeholder,
  className = "",
  inputClassName = "w-28",
}: EditableCellProps) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => { setDraft(value); setEditing(true); }}
        className={`group flex items-center gap-1.5 text-left hover:text-primary transition-colors ${className}`}
      >
        {value || (
          <span className="text-muted-foreground italic text-xs">
            {placeholder || "—"}
          </span>
        )}
        <Pencil className="h-3 w-3 opacity-0 group-hover:opacity-50 shrink-0 transition-opacity" />
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Input
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        className={`h-7 text-sm px-2 ${inputClassName}`}
        onKeyDown={(e) => {
          if (e.key === "Enter") { onSave(draft); setEditing(false); }
          if (e.key === "Escape") setEditing(false);
        }}
      />
      <button
        type="button"
        onClick={() => { onSave(draft); setEditing(false); }}
        disabled={isSaving}
        className="p-1 rounded hover:bg-emerald-50 text-emerald-600 transition-colors"
      >
        <Check className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => setEditing(false)}
        className="p-1 rounded hover:bg-muted text-muted-foreground transition-colors"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

// ─── module multi-select popover ──────────────────────────────────────────────
interface ModuleSelectProps {
  currentIds: number[];
  submodules: OnboardingSubmodule[];
  onSave: (ids: number[]) => void;
  isSaving?: boolean;
}

const ModuleSelect = ({ currentIds, submodules, onSave, isSaving }: ModuleSelectProps) => {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set(currentIds));

  // Sync when row data changes (after save)
  useEffect(() => { setSelected(new Set(currentIds)); }, [currentIds.join(",")]);

  const toggle = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSave = () => {
    onSave(Array.from(selected));
    setOpen(false);
  };

  const displayed = submodules.filter((s) => currentIds.includes(s.id));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="group flex flex-wrap items-center gap-1 text-left focus:outline-none"
          aria-label="Edit assigned modules"
          aria-expanded={open}
          aria-haspopup="listbox"
        >
          {displayed.length > 0 ? (
            <>
              {displayed.slice(0, 2).map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 text-xs font-medium whitespace-nowrap"
                >
                  {s.name}
                </span>
              ))}
              {displayed.length > 2 && (
                <span className="inline-flex items-center rounded-full bg-muted text-muted-foreground px-2 py-0.5 text-xs font-medium">
                  +{displayed.length - 2}
                </span>
              )}
              <Pencil className="h-3 w-3 opacity-0 group-hover:opacity-50 ml-0.5 transition-opacity shrink-0" />
            </>
          ) : (
            <span className="text-xs text-muted-foreground italic flex items-center gap-1">
              None
              <ChevronDown className="h-3 w-3 opacity-50" />
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3" align="start">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
          Select Modules
        </p>
        <div className="space-y-1 max-h-52 overflow-y-auto" role="listbox" aria-label="Select modules">
          {submodules.map((s) => {
            const checked = selected.has(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => toggle(s.id)}
                className={cn(
                  "w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors",
                  checked
                    ? "bg-indigo-50 text-indigo-700"
                    : "hover:bg-muted text-foreground"
                )}
                role="option"
                aria-selected={checked}
              >
                <div
                  className={cn(
                    "h-4 w-4 rounded border flex items-center justify-center shrink-0",
                    checked
                      ? "bg-indigo-600 border-indigo-600"
                      : "border-muted-foreground/40"
                  )}
                >
                  {checked && <Check className="h-2.5 w-2.5 text-white" />}
                </div>
                <span className="flex-1 text-left leading-tight">{s.name}</span>
                {s.module && (
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {s.module.name}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="flex gap-2 mt-3 pt-3 border-t">
          <Button
            size="sm"
            className="flex-1 h-7 text-xs"
            onClick={handleSave}
            disabled={isSaving}
          >
            Apply
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs px-2"
            onClick={() => { setSelected(new Set(currentIds)); setOpen(false); }}
          >
            Cancel
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};

// ─── main component ───────────────────────────────────────────────────────────

interface UserSearchBoxProps {
  value: string;
  onChange: (value: string) => void;
}

// Keep keystrokes local to the search control. The table only rerenders after
// the debounce settles and a new server query is actually needed.
const UserSearchBox = memo(({ value, onChange }: UserSearchBoxProps) => {
  const [inputValue, setInputValue] = useState(value);
  const debouncedInputValue = useDebounce(inputValue, 450);

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  useEffect(() => {
    if (debouncedInputValue !== value) {
      onChange(debouncedInputValue);
    }
  }, [debouncedInputValue, onChange, value]);

  return <SearchBar value={inputValue} onSearch={setInputValue} static />;
});

interface UsersTableProps {
  branches: OnboardingBranch[];
  submodules: OnboardingSubmodule[];
  onUserAdded?: () => void;
}

const UsersTable = ({ branches, submodules, onUserAdded }: UsersTableProps) => {
  const queryClient = useQueryClient();
  const currentUserId = useSelector((state: RootState) => state.user.data?.id);
  const { refresh: refreshCapabilities } = useCapabilityAccess();
  const [selectedBranchId, setSelectedBranchId] = useState<number | undefined>();
  const [filterRoleId, setFilterRoleId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddUser, setShowAddUser] = useState(false);
  const [editingUser, setEditingUser] = useState<BranchUser | null>(null);
  const editTrigger = useRef<HTMLButtonElement>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | number | null>(null);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const activeSort = sorting[0];
  const sortBy = activeSort?.id as BranchUsersQuery["sortBy"] | undefined;
  const userQuery = {
    branchId: selectedBranchId,
    roleId: filterRoleId === "all" ? undefined : Number(filterRoleId),
    search: searchQuery.trim() || undefined,
    page: pageIndex + 1,
    pageSize,
    sortBy,
    sortOrder: activeSort ? (activeSort.desc ? "desc" : "asc") : undefined,
  } satisfies BranchUsersQuery;

  const { data: userPage, isPending, isError: usersError, isFetching, refetch } = useQuery({
    queryKey: ["onboardingBranchUsers", userQuery],
    queryFn: ({ signal }) => getOnboardingBranchUsers(userQuery, api, signal),
    staleTime: 1000 * 60 * 2,
  });
  const users = userPage?.items ?? [];
  const totalUsers = userPage?.total ?? 0;

  const { data: reportingOptions = [] } = useQuery({
    queryKey: ["onboardingBranchUserOptions", selectedBranchId],
    queryFn: () => getOnboardingBranchUserOptions(selectedBranchId),
    staleTime: 1000 * 60 * 2,
  });

  const { data: roles = [] } = useQuery({
    queryKey: ["onboardingRoles"],
    queryFn: getOnboardingRoles,
    staleTime: 1000 * 60 * 10,
  });

  const { data: onboardableRoles = [] } = useQuery({
    queryKey: ["onboardableRoles"],
    queryFn: getOnboardableRoles,
    staleTime: 1000 * 60 * 10,
  });

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
    setPageIndex(0);
  }, []);

  // When a branch filter is active, restrict submodules to those assigned to that branch
  const branchFilteredSubmodules = useMemo(() => {
    if (!selectedBranchId) return submodules;
    const branch = branches.find((b) => b.id === selectedBranchId);
    if (!branch) return submodules;
    const branchSubIds = new Set(branch.submodules.map((s) => s.id));
    return submodules.filter((s) => branchSubIds.has(s.id));
  }, [selectedBranchId, branches, submodules]);

  // Signal parent when existing users load
  const onUserAddedRef = useRef(onUserAdded);
  onUserAddedRef.current = onUserAdded;
  useEffect(() => {
    if (!isPending && totalUsers > 0) {
      onUserAddedRef.current?.();
    }
  }, [isPending, totalUsers]);

  const reconcileSavedUser = async (userId: string | number, saved?: Partial<BranchUser>) => {
    const listQueries = { queryKey: ["onboardingBranchUsers"] };
    if (saved) {
      await queryClient.cancelQueries(listQueries);
      queryClient.setQueriesData<PaginatedBranchUsers>(listQueries, (page) => {
        if (!page?.items.some((item) => String(item.user_id) === String(userId))) return page;
        return {
          ...page,
          items: page.items.map((item) => String(item.user_id) === String(userId)
            ? { ...item, ...saved } : item),
        };
      });
    }
    // Reconcile filtering, ordering and permissions independently of the save.
    void queryClient.invalidateQueries(listQueries);
  };

  const updateMutation = useMutation({
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: string | number;
      payload: Parameters<typeof updateOnboardingUser>[1];
    }) => updateOnboardingUser(userId, payload),
    onSuccess: async ({ row }, { userId, payload }) => {
      await reconcileSavedUser(userId, row ? { ...row, user_id: String(row.user_id) } : undefined);
      if (payload.name !== undefined || payload.branch_ids !== undefined ||
        payload.branch_id !== undefined || payload.role_id !== undefined || payload.is_active !== undefined) {
        void queryClient.invalidateQueries({ queryKey: ["onboardingBranchUserOptions"] });
        void queryClient.invalidateQueries({ queryKey: ["roleOnboardingOptions"] });
      }
      toast.success("User updated");
      if (String(userId) === String(currentUserId) && (payload.role_id !== undefined ||
        payload.branch_ids !== undefined || payload.branch_id !== undefined ||
        payload.is_active !== undefined || payload.email !== undefined)) {
        void refreshCapabilities();
      }
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const additionalRolesMutation = useMutation({
    mutationFn: ({ userId, roleIds }: { userId: string | number; roleIds: number[] }) =>
      setAdditionalRoles(userId, roleIds),
    onSuccess: (_result, { userId }) => {
      queryClient.invalidateQueries({ queryKey: ["onboardingBranchUsers"] });
      toast.success("Additional roles saved");
      if (String(userId) === String(currentUserId)) void refreshCapabilities();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const contactMutation = useMutation({
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: string | number;
      payload: Parameters<typeof updateUserContact>[1];
    }) => updateUserContact(userId, payload),
    onSuccess: async ({ email, phone_number }, { userId }) => {
      await reconcileSavedUser(userId, { email, phone_number });
      toast.success("Contact details updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (userId: string | number) => deleteUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["onboardingBranchUsers"] });
      setPendingDeleteId(null);
      toast.success("User removed");
    },
    onError: (err: Error) => {
      setPendingDeleteId(null);
      toast.error(err.message);
    },
  });

  const hasUsers = totalUsers > 0;

  // Column definitions — useMemo so references stay stable across renders
  const columns = useMemo<ColumnDef<BranchUser>[]>(
    () => [
      {
        accessorKey: "name",
        enableSorting: true,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Member" />
        ),
        cell: ({ row }) => {
          const user = row.original;
          const initials = user.name
            ? user.name.split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase()
            : "?";
          const avatarColor = AVATAR_COLORS[row.index % AVATAR_COLORS.length];
          return (
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`h-8 w-8 rounded-full ${avatarColor} text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-sm`}
              >
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                {user.can_edit ? (
                  <EditableCell
                    value={user.name}
                    placeholder="Add name"
                    className="text-sm font-medium truncate block"
                    isSaving={updateMutation.isPending}
                    onSave={(val) =>
                      updateMutation.mutate({ userId: user.user_id, payload: { name: val } })
                    }
                  />
                ) : (
                  <p className="truncate text-sm font-medium">{user.name}</p>
                )}
                {user.can_edit_contact ? (
                  <>
                    <EditableCell
                      value={user.email}
                      placeholder="Add email"
                      className="text-xs text-muted-foreground truncate"
                      inputClassName="w-48"
                      isSaving={contactMutation.isPending}
                      onSave={(val) => {
                        const email = val.trim();
                        if (email && email !== user.email) {
                          contactMutation.mutate({ userId: user.user_id, payload: { email } });
                        }
                      }}
                    />
                    <EditableCell
                      value={user.phone_number ?? ""}
                      placeholder="Add phone"
                      className="text-xs text-muted-foreground truncate"
                      inputClassName="w-36"
                      isSaving={contactMutation.isPending}
                      onSave={(val) => {
                        const phone = val.trim();
                        if (phone && phone !== (user.phone_number ?? "")) {
                          contactMutation.mutate({ userId: user.user_id, payload: { phone_number: phone } });
                        }
                      }}
                    />
                  </>
                ) : (
                  <>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    {user.phone_number && <p className="text-xs text-muted-foreground">{user.phone_number}</p>}
                  </>
                )}
              </div>
            </div>
          );
        },
      },
      {
        id: "role",
        accessorFn: (row) => row.role?.name ?? "",
        enableSorting: true,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Role" className="justify-center" />
        ),
        cell: ({ row }) => {
          const user = row.original;
          if (!user.can_edit) return <span className="text-sm">{user.role?.name ?? "—"}</span>;
          return (
            <Select
              value={user.role ? String(user.role.id) : ""}
              onValueChange={(val) =>
                updateMutation.mutate({
                  userId: user.user_id,
                  payload: { role_id: Number(val) },
                })
              }
            >
              <SelectTrigger
                className={cn(
                  "h-7 text-xs w-full border-dashed hover:border-solid transition-all pr-1",
                  user.role ? getRoleStyle(user.role.name) : "text-muted-foreground",
                )}
              >
                <SelectValue placeholder="Assign role" />
              </SelectTrigger>
              <SelectContent>
                {(user.role && !onboardableRoles.some(({ id }) => id === user.role?.id)
                  ? [user.role, ...onboardableRoles] : onboardableRoles).map((r) => (
                    <SelectItem key={r.id} value={String(r.id)}>
                      {r.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          );
        },
      },
      {
        id: "additional-roles",
        enableSorting: false,
        header: () => <div className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Extra roles</div>,
        cell: ({ row }) => {
          const user = row.original;
          return (
            <div className="flex justify-center">
              <AdditionalRolesSelect
                primaryRole={user.role}
                current={user.additional_roles ?? []}
                options={onboardableRoles}
                isSaving={additionalRolesMutation.isPending}
                onSave={(ids) => additionalRolesMutation.mutate({ userId: user.user_id, roleIds: ids })}
              />
            </div>
          );
        },
      },
      {
        id: "modules",
        enableSorting: false,
        header: () => <div className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Modules</div>,
        cell: ({ row }) => {
          const user = row.original;
          const moduleIds = (user.submodules ?? []).map((s) => s.id);
          if (!user.can_edit) return <span className="text-xs">{user.submodules.map(({ name }) => name).join(", ") || "—"}</span>;
          return (
            <div className="flex justify-center">
              <ModuleSelect
                currentIds={moduleIds}
                submodules={branchFilteredSubmodules}
                isSaving={updateMutation.isPending}
                onSave={(ids) =>
                  updateMutation.mutate({
                    userId: user.user_id,
                    payload: { submodules: ids.map((id) => ({ submodule_id: id })) },
                  })
                }
              />
            </div>
          );
        },
      },
      {
        accessorKey: "employee_id",
        enableSorting: true,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Emp ID" className="justify-center" />
        ),
        cell: ({ row }) => {
          const user = row.original;
          if (!user.can_edit) return <span className="text-sm">{user.employee_id || "—"}</span>;
          return (
            <div className="flex justify-center">
              <EditableCell
                value={user.employee_id ?? ""}
                placeholder="Add ID"
                className="text-sm justify-center"
                isSaving={updateMutation.isPending}
                onSave={(val) =>
                  updateMutation.mutate({
                    userId: user.user_id,
                    payload: { employee_id: val || null },
                  })
                }
              />
            </div>
          );
        },
      },
      {
        id: "reporting_to",
        enableSorting: false,
        header: () => <div className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Reports To</div>,
        cell: ({ row }) => {
          const user = row.original;
          if (!user.can_edit) return <span className="text-sm">{user.reporting_to?.name || "—"}</span>;
          return (
            <Select
              value={user.reporting_to ? String(user.reporting_to.id) : "__none__"}
              onValueChange={(val) =>
                updateMutation.mutate({
                  userId: user.user_id,
                  payload: { reporting_to_id: val === "__none__" ? null : Number(val) },
                })
              }
            >
              <SelectTrigger className="h-7 text-xs w-full border-dashed hover:border-solid hover:border-violet-300 transition-all">
                <SelectValue placeholder="Assign" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">
                  <span className="text-muted-foreground">None</span>
                </SelectItem>
                {reportingOptions
                  .filter((option) => String(option.user_id) !== String(user.user_id))
                  .map((option) => (
                    <SelectItem key={option.user_id} value={String(option.user_id)}>
                      {option.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          );
        },
      },
      {
        id: "status",
        enableSorting: false,
        header: () => <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</div>,
        cell: ({ row }) => (
          <span className={cn("text-xs", row.original.is_active === false && "text-muted-foreground")}>
            {row.original.is_active === false ? "Inactive" : "Active"}
          </span>
        ),
      },
      {
        id: "actions",
        enableSorting: false,
        header: () => <div className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Action</div>,
        cell: ({ row }) => {
          const user = row.original;
          const isDeleting = pendingDeleteId === user.user_id;
          return (
            <div className="flex items-center justify-center gap-1">
              {user.can_edit === true && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Edit ${user.name}`}
                  onClick={(event) => {
                    editTrigger.current = event.currentTarget;
                    setEditingUser(user);
                  }}
                >
                  <Pencil aria-hidden="true" /> Edit
                </Button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPendingDeleteId(user.user_id);
                  deleteMutation.mutate(user.user_id);
                }}
                disabled={deleteMutation.isPending || isDeleting}
                className="inline-flex items-center justify-center h-7 w-7 rounded-lg hover:bg-red-100 text-muted-foreground hover:text-red-600 transition-colors"
                title="Remove user"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [updateMutation.isPending, contactMutation.isPending, deleteMutation.isPending, additionalRolesMutation.isPending, onboardableRoles, roles, branchFilteredSubmodules, reportingOptions, pendingDeleteId],
  );

  return (
    <div className="space-y-5">
      {editingUser && (
        <EditUserDialog
          user={editingUser}
          roles={onboardableRoles}
          branches={branches}
          onSave={(payload) => updateMutation.mutateAsync({ userId: editingUser.user_id, payload })}
          onClose={() => setEditingUser(null)}
          returnFocus={() => editTrigger.current?.focus()}
        />
      )}
      {/* ── Toolbar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Branch filter */}
          <Select
            value={selectedBranchId ? String(selectedBranchId) : "all"}
            onValueChange={(val) => {
              setSelectedBranchId(val === "all" ? undefined : Number(val));
              setPageIndex(0);
            }}
          >
            <OnboardingSelectTrigger className="w-40 border-violet-200">
              <SelectValue placeholder="All Branches" />
            </OnboardingSelectTrigger>
            <OnboardingSelectContent matchTrigger={false}>
              <SelectItem value="all">All Branches</SelectItem>
              {branches.map((b) => (
                <SelectItem key={b.id} value={String(b.id)}>
                  {b.name}
                </SelectItem>
              ))}
            </OnboardingSelectContent>
          </Select>

          {/* Role filter */}
          <Select
            value={filterRoleId}
            onValueChange={(value) => {
              setFilterRoleId(value);
              setPageIndex(0);
            }}
          >
            <OnboardingSelectTrigger className="w-36 border-indigo-200">
              <SelectValue placeholder="All Roles" />
            </OnboardingSelectTrigger>
            <OnboardingSelectContent matchTrigger={false}>
              <SelectItem value="all">All Roles</SelectItem>
              {roles.map((r) => (
                <SelectItem key={r.id} value={String(r.id)}>
                  {r.name}
                </SelectItem>
              ))}
            </OnboardingSelectContent>
          </Select>

          {hasUsers && (
            <span className="text-xs text-muted-foreground">
              {totalUsers} member{totalUsers !== 1 ? "s" : ""}
            </span>
          )}
        </div>
        <div className="flex w-full flex-col gap-2 self-start sm:w-auto sm:flex-row sm:items-center sm:self-auto">
          <div className="w-full min-w-0 sm:w-[300px]">
            <UserSearchBox value={searchQuery} onChange={handleSearchChange} />
          </div>
          <Button
            size="sm"
            className="w-full gap-1.5 bg-violet-600 hover:bg-violet-700 text-white sm:w-auto"
            onClick={() => setShowAddUser((v) => !v)}
            type="button"
          >
            <Plus className="h-4 w-4" />
            Add User
          </Button>
        </div>
      </div>

      {/* ── Add-user form ── */}
      {!isPending && (showAddUser || (!usersError && !hasUsers)) && (
        <div className="rounded-xl border border-dashed border-violet-300 bg-violet-50/60 p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-violet-700">New Team Member</p>
            {hasUsers && (
              <button
                type="button"
                onClick={() => setShowAddUser(false)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <UserForm
            submodules={branchFilteredSubmodules}
            branches={branches}
            roles={onboardableRoles}
            onSuccess={() => {
              setShowAddUser(false);
              void queryClient.invalidateQueries({ queryKey: ["onboardingBranchUsers"] });
              void queryClient.invalidateQueries({ queryKey: ["onboardingBranchUserOptions"] });
              void queryClient.invalidateQueries({ queryKey: ["roleOnboardingOptions"] });
              onUserAdded?.();
            }}
          />
        </div>
      )}

      {/* ── Table ── */}
      {usersError && (
        <div className="flex items-center gap-2">
          <p role="status" className="text-sm text-muted-foreground">
            {userPage ? "Could not refresh the user list. Showing the latest available data." : "Could not load the user list."}
          </p>
          <Button type="button" variant="outline" size="sm" disabled={isFetching}
            onClick={() => void refetch()}>Retry</Button>
        </div>
      )}
      {(isPending || hasUsers) && (
        <div className="rounded-xl border border-border overflow-hidden shadow-sm">
          <DataTable
            columns={columns}
            data={users}
            totalCount={totalUsers}
            isPending={isPending}
            pageIndex={pageIndex}
            pageSize={pageSize}
            onPageChange={(newPageIndex, newPageSize) => {
              setPageIndex(newPageIndex);
              setPageSize(newPageSize);
            }}
            sorting={sorting}
            onSortingChange={(newSorting) => {
              setSorting(newSorting);
              setPageIndex(0);
            }}
            getRowClassName={(row) =>
              row.user_id === pendingDeleteId ? "opacity-50" : ""
            }
          />
        </div>
      )}
    </div>
  );
};

export default UsersTable;
