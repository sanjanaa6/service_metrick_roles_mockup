import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "../ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { IconDotsVertical, IconLogout } from "@tabler/icons-react";
import { Check, ShieldCheck, UserCheck, Wallet } from "lucide-react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useLogout } from "@/lib/protected-routes";
import { useCapabilityAccess } from "@/authorization/capability-context";
import {
  ACCOUNTS_EXEC_MOCK_USER,
  DEFAULT_MOCK_USER,
  TEAM_LEAD_MOCK_USER,
  setMockUser,
} from "@/store/userSlice";
import { paths } from "@/config/paths";
import type { AppDispatch } from "@/store/store";

const NavUser = ({
  user: { _name, email, avatar, role },
}: {
  user: {
    _name: string;
    email: string;
    avatar: string;
    role?: string;
  };
}) => {
  const { mutate: logout } = useLogout();
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { refresh } = useCapabilityAccess();
  const name = _name ? _name : "Undefined";

  const switchRole = async (target: "superadmin" | "accounts_executive" | "team_lead") => {
    const nextUser =
      target === "accounts_executive"
        ? ACCOUNTS_EXEC_MOCK_USER
        : target === "team_lead"
          ? TEAM_LEAD_MOCK_USER
          : DEFAULT_MOCK_USER;
    dispatch(setMockUser(nextUser));
    await queryClient.invalidateQueries({ queryKey: ["authorization", "capabilities"] });
    await refresh();
    navigate(paths.app.home.getHref());
  };
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-muted-foreground transition-colors gap-3"
            >
              <Avatar className="h-8 w-8 rounded-lg grayscale opacity-80 hover:opacity-100 transition-opacity ring-2 ring-sidebar-border">
                <AvatarImage src={avatar} alt={name} />
                <AvatarFallback className="rounded-lg bg-sidebar-accent text-sidebar-foreground">
                  {name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                <span className="truncate font-medium text-sidebar-foreground">
                  {name}
                </span>
                <span className="text-muted-foreground truncate text-xs">
                  {email}
                </span>
                {role && (
                  <span className="mt-0.5 truncate text-[11px] font-medium text-indigo-600">
                    {role}
                  </span>
                )}
              </div>
              <IconDotsVertical className="ml-auto size-4 text-muted-foreground group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg bg-sidebar border border-sidebar-border text-sidebar-foreground shadow-xl"
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage src={avatar} alt={name} />
                  <AvatarFallback className="rounded-lg bg-sidebar-accent text-sidebar-foreground">
                    {name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium text-sidebar-foreground">
                    {name}
                  </span>
                  <span className="text-muted-foreground truncate text-xs">
                    {email}
                  </span>
                  {role && (
                    <span className="mt-0.5 w-fit rounded-full border border-indigo-100 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                      {role}
                    </span>
                  )}
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-sidebar-border" />
            <DropdownMenuLabel className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Switch role
            </DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() => void switchRole("superadmin")}
              className="cursor-pointer justify-between"
            >
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-indigo-600" />
                SuperAdmin
              </span>
              {role === "SuperAdmin" && <Check className="h-4 w-4 text-indigo-600" />}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => void switchRole("accounts_executive")}
              className="cursor-pointer justify-between"
            >
              <span className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-emerald-600" />
                Accounts Executive
              </span>
              {role === "Accounts Executive" && <Check className="h-4 w-4 text-indigo-600" />}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => void switchRole("team_lead")}
              className="cursor-pointer justify-between"
            >
              <span className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-sky-600" />
                Team Lead (TL)
              </span>
              {role === "Team Lead" && <Check className="h-4 w-4 text-indigo-600" />}
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-sidebar-border" />
            <DropdownMenuItem
              onClick={logout}
              className="focus:bg-sidebar-accent focus:text-sidebar-accent-foreground text-muted-foreground cursor-pointer"
            >
              <IconLogout className="mr-2 h-4 w-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
};

export default NavUser;
