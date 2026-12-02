import { useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { useState } from "react";
import { paths } from "@/config/paths";
import NavMain from "./nav-main";
import NavUser from "./nav-user";
import { useSelector } from "react-redux";

import {
  LayoutDashboard,
  ChartColumnIncreasing,
  Users,
  Sparkles,
  Settings2,
  Settings,
  Wallet,
  FileBarChart,
  ScrollText,
} from "lucide-react";
import { useIsAdmin } from "@/lib/roles";
import logo from "../../assets/SMK_logo.svg";
import { useSidebar } from "@/components/ui/sidebar";
import { useCapabilityAccess } from "@/authorization/capability-context";
import type { ProductScreenKey } from "@/authorization/capability-contract";

export type NavItemType = {
  title: string;
  path?: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: { title: string; path: string }[];
  activeOnPaths?: string[];
  screen?: ProductScreenKey;
  screens?: ProductScreenKey[];
};

export function AppSidebar() {
  const location = useLocation();
  const [activeItem, setActiveItem] = useState<string>(location.pathname);
  const user = useSelector((state: any) => state.user.data);
  const isAdmin = useIsAdmin();
  const { getAccess } = useCapabilityAccess();
  const isAccountsExecutive = user?.role_name === "Accounts Executive";
  const isTeamLead = user?.role_name === "Team Lead";

  const teamLeadMenu: NavItemType[] = [
    {
      title: "SA Performance",
      path: paths.app.home.getHref(),
      icon: ChartColumnIncreasing,
    },
  ];

  const accountsExecutiveMenu: NavItemType[] = [
    {
      title: "Dashboard",
      path: paths.app.home.getHref(),
      icon: LayoutDashboard,
    },
    {
      title: "Incentive Config",
      path: paths.app.incentiveConfig.getHref(),
      icon: Settings2,
    },
    {
      title: "SA/BSA Users List",
      path: paths.app.incentivePayouts.getHref(),
      icon: Users,
    },
    {
      title: "UTR & Settlement",
      path: "/incentives/settlements",
      icon: Wallet,
    },
    {
      title: "Incentive Reports",
      path: paths.app.incentiveReports.getHref(),
      icon: FileBarChart,
    },
  ];

  const allMainMenu: NavItemType[] = [
    {
      title: "Dashboard",
      path: paths.app.home.getHref(),
      icon: LayoutDashboard,
      screen: "dashboard",
    },
    {
      title: "Analytics",
      path: paths.app.analytics.getHref(),
      icon: ChartColumnIncreasing,
      screen: "analytics",
    },
    {
      title: "All Leads",
      path: paths.app.allLeads.getHref(),
      icon: Users,
      activeOnPaths: ["/lead-details"],
      screen: "leads",
    },
    {
      title: "Onboarding",
      path: paths.app.onboarding.getHref(),
      icon: Sparkles,
      screen: "onboarding",
    },
    {
      title: "Configuration",
      path: paths.app.configuration.getHref(),
      icon: Settings2,
      screens: ["role-management", "incentive-config", "lead-rules"],
      activeOnPaths: [
        paths.app.roleManagement.path,
        paths.app.incentiveConfig.path,
        paths.app.leadRules.path,
      ],
    },
    {
      title: "Incentive Payouts",
      path: paths.app.incentivePayouts.getHref(),
      icon: Wallet,
      screen: "incentive-payouts",
    },
    {
      title: "Incentive Reports",
      path: paths.app.incentiveReports.getHref(),
      icon: FileBarChart,
      screen: "incentive-reports",
    },
    {
      title: "Audit Log",
      path: paths.app.auditLog.getHref(),
      icon: ScrollText,
      screen: "audit-log",
    },
    // Superadmin-only configuration. Hidden rather than disabled, since every
    // route under it would be refused by the API anyway.
    ...(isAdmin
      ? [
          {
            title: "Settings",
            path: paths.app.settings.getHref(),
            icon: Settings,
          },
        ]
      : []),
  ];
  const mainMenu = isAccountsExecutive
    ? accountsExecutiveMenu
    : isTeamLead
      ? teamLeadMenu
      : allMainMenu.filter(
        (item) =>
          (!item.screen || getAccess(item.screen, {
            forceEnforcement:
              item.screen === "role-management" ||
              item.screen === "incentive-config" ||
              item.screen === "incentive-payouts" ||
              item.screen === "incentive-reports" ||
              item.screen === "audit-log" ||
              item.screen === "lead-rules",
          }).status === "allowed") &&
          (!item.screens || item.screens.some(
            (screen) => getAccess(screen, { forceEnforcement: true }).status === "allowed",
          )),
      );

  const { toggleSidebar } = useSidebar();

  return (
    <Sidebar
      collapsible="icon"
      className="
    border-r border-sidebar-border
    bg-sidebar
    dark:bg-sidebar-bg-dark
    text-sidebar-foreground
  "
    >
      <SidebarHeader className="mt-2 h-20 border-b border-sidebar-border flex justify-center ">
        <button
          onClick={toggleSidebar}
          className="
            flex items-center gap-3 px-4 cursor-pointer
            group-data-[collapsible=icon]:p-0
            group-data-[collapsible=icon]:justify-center
          "
        >
          <img
            src={logo}
            alt="logo"
            className="
              h-12 w-12 transition-all duration-200
              group-data-[collapsible=icon]:h-10 
              group-data-[collapsible=icon]:w-10
            "
          />
          <div
            className="transition-all duration-200
            group-data-[collapsible=icon]:hidden flex  items-center"
          >
            <div
              className="
            flex flex-col items-start  
          "
            >
              <span className="text-base font-bold tracking-tight whitespace-nowrap">
                Service Metrik
              </span>
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                {isAccountsExecutive
                  ? "Accounts Executive"
                  : isTeamLead
                    ? "Team Lead"
                    : "Admin Console"}
              </span>
            </div>
            <div className="ml-6">
              {/* <span>
                <ChevronFirst />
              </span> */}
            </div>
          </div>
        </button>
      </SidebarHeader>
      <SidebarContent>
        <NavMain
          header="Main Menu"
          items={mainMenu}
          currentActive={activeItem}
          setCurrentActive={setActiveItem}
        />
      </SidebarContent>

      <SidebarFooter className="mb-1">
        <NavUser
          user={{
            _name: user?.name || "",
            email: user?.email || "",
            role: user?.role_name || "",
            avatar: "US",
          }}
        />
      </SidebarFooter>
    </Sidebar>
  );
}
