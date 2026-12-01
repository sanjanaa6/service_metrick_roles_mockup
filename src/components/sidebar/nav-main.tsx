// import { Link } from "react-router-dom";
// import {
//   SidebarGroup,
//   SidebarGroupContent,
//   SidebarGroupLabel,
//   SidebarMenu,
//   SidebarMenuButton,
//   SidebarMenuItem,
// } from "../ui/sidebar";
// import type { NavItemType } from "./app-sidebar";

// interface NavMainProps {
//   item: NavItemType[];
//   currentActive: string;
//   setCurrentActive: React.Dispatch<React.SetStateAction<string>>;
// }
// const NavMain = ({ item, currentActive, setCurrentActive }: NavMainProps) => {
//   return (
//     <SidebarGroup>
//       <SidebarGroupLabel>Application</SidebarGroupLabel>
//       <SidebarGroupContent>
//         <SidebarMenu>
//           {item.map((item) => (
//             <SidebarMenuItem key={item.title}>
//               <SidebarMenuButton asChild isActive={item.path === currentActive}>
//                 <Link
//                   to={item.path}
//                   onClick={() => setCurrentActive(item.path)}
//                 >
//                   <item.icon className="h-10 w-10" />
//                   <span>{item.title}</span>
//                 </Link>
//               </SidebarMenuButton>
//             </SidebarMenuItem>
//           ))}
//         </SidebarMenu>
//       </SidebarGroupContent>
//     </SidebarGroup>
//   );
// };

// export default NavMain;

import { Link, useLocation } from "react-router-dom";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import type { NavItemType } from "./app-sidebar";
import { cn } from "@/lib/utils";

interface NavMainProps {
  header: string;
  items: NavItemType[];
  currentActive: string;
  setCurrentActive: React.Dispatch<React.SetStateAction<string>>;
}

export default function NavMain({
  header,
  items,
  currentActive,
  setCurrentActive,
}: NavMainProps) {
  const location = useLocation();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const toggle = (t: string) => {
    setOpenDropdown((prev) => (prev === t ? null : t));
  };

  const isActive = (
    path?: string,
    children?: { path: string }[],
    activeOnPaths?: string[],
  ) => {
    const current = location.pathname.toLowerCase();

    if (path && current === path.toLowerCase()) return true;

    if (activeOnPaths) {
      if (activeOnPaths.some((p) => current.startsWith(p.toLowerCase()))) {
        return true;
      }
    }

    if (children) {
      return children.some((c) => current.startsWith(c.path.toLowerCase()));
    }
    return false;
  };

  return (
    <SidebarGroup>
      <SidebarGroupLabel className="px-4 text-sm font-bold text-muted-foreground uppercase tracking-widest mb-3 mt-3">
        {header}
      </SidebarGroupLabel>

      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => {
            const active = isActive(
              item.path,
              item.children,
              item.activeOnPaths,
            );
            const isOpen = openDropdown === item.title;

            if (item.children) {
              return (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    onClick={() => toggle(item.title)}
                    isActive={active}
                    size="lg"
                    className={cn(
                      "w-full justify-between px-5 py-3 text-base transition-all duration-100 ease-in-out rounded-xl group font-bold my-1 mt-1",
                      active
                        ? "bg-gradient from-indigo-500 to-indigo-700 text-white shadow-md"
                        : "bg-sidebar text-sidebar-foreground hover:bg-indigo-100 hover:text-indigo-700",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon
                        className={cn(
                          "h-5 w-5 transition-colors",
                          active ? "text-white" : "text-sidebar-foreground ",
                        )}
                      />
                      <span className="text-base font-normal group-data-[collapsible=icon]:hidden">
                        {item.title}
                      </span>
                    </div>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform duration-200 text-muted-foreground group-data-[collapsible=icon]:hidden",
                        isOpen ? "rotate-180 text-sidebar-active-dark" : "",
                      )}
                    />
                  </SidebarMenuButton>

                  {isOpen && (
                    <div className="ml-4 mt-1 space-y-1 border-l border-sidebar-border pl-4 group-data-[collapsible=icon]:hidden">
                      {item.children.map((child) => (
                        <Link
                          key={child.path}
                          to={child.path}
                          onClick={() => setCurrentActive(child.path)}
                        >
                          <div
                            className={cn(
                              "text-sm py-2 px-3 rounded-md transition-all duration-50 flex items-center gap-2",
                              currentActive === child.path
                                ? "bg-gradient-to-r from-indigo-500 to-indigo-700 text-white border-l-2 border-indigo-700 font-bold"
                                : "text-slate-700 hover:text-indigo-700 hover:bg-indigo-100",
                            )}
                          >
                            <div
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                currentActive === child.path
                                  ? "bg-sidebar-active-dark"
                                  : "bg-sidebar-border",
                              )}
                            />
                            {child.title}
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </SidebarMenuItem>
              );
            }

            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  asChild
                  isActive={active}
                  size="lg"
                  className={cn(
                    "w-full px-5 py-3 text-base transition-all duration-50 ease-in-out rounded-xl group font-semibold my-0.5",
                    active
                      ? "bg-gradient-to-r from-indigo-500 to-indigo-700 text-white border-l-4 border-indigo-700 shadow-md"
                      : "bg-sidebar text-slate-700 hover:bg-indigo-100 hover:text-indigo-700",
                  )}
                >
                  <Link
                    to={item.path!}
                    onClick={() => setCurrentActive(item.path!)}
                    className="flex items-center gap-5"
                  >
                    <item.icon
                      className={cn(
                        "h-5 w-5 transition-colors",
                        active ? "text-white" : "text-sidebar-foreground",
                      )}
                    />
                    <span
                      className={cn(
                        "text-base font-normal group-data-[collapsible=icon]:hidden",
                        active ? "text-white" : "",
                      )}
                    >
                      {item.title}
                    </span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
