import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import Cookies from "js-cookie";

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const defaultOpen = Cookies.get("sidebar_state") === "true";
  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar />
      <main className="flex min-w-0 flex-1 flex-col h-screen overflow-hidden">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto bg-background-light">
          {children}
        </div>
      </main>
    </SidebarProvider>
  );
};

export default DashboardLayout;
