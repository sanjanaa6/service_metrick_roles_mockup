import { Navigate } from "react-router-dom";
import { paths } from "@/config/paths";
import { useIsAdmin } from "@/lib/roles";

/**
 * Gates a route to Superadmin. The API enforces this too (every /api/settings
 * route sits behind requireAdminRole), so this only stops a non-Admin landing on
 * a page of failing requests — it is not the security boundary.
 */
export function AdminRoute({ children }: { children: React.ReactNode }) {
  const isAdmin = useIsAdmin();

  if (!isAdmin) {
    return <Navigate to={paths.app.home.getHref()} replace />;
  }

  return <>{children}</>;
}
