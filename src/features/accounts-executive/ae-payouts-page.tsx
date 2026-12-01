import { useSearchParams } from "react-router-dom";
import { Coins } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/page-header";
import {
  AE_STATUSES,
  useAccountsExecutiveStore,
  type AeIncentiveStatus,
} from "@/data/accounts-executive-store";
import { paths } from "@/config/paths";
import { SaUsersListTab } from "./sa-users-list-tab";

export default function AePayoutsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawStatus = searchParams.get("status");
  const initialStatus: AeIncentiveStatus | "All" = AE_STATUSES.includes(
    rawStatus as AeIncentiveStatus,
  )
    ? (rawStatus as AeIncentiveStatus)
    : "All";

  const { configs, users, updateUsers } = useAccountsExecutiveStore();

  return (
    <>
      <PageHeader>
        <div>
          <h1 className="mt-2 text-[25px] font-semibold tracking-tight text-foreground">
            SA / BSA Users List &amp; Payouts
          </h1>
          <p className="mt-0.2 text-[16px] text-muted-foreground">
            Submit requests, track SuperAdmin approval status, expand module incentives, download Excel sheets, and upload UTRs
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => navigate(paths.app.incentiveConfig.getHref())}
          className="gap-2"
        >
          <Coins className="size-4 text-indigo-600" />
          Edit Module Rates
        </Button>
      </PageHeader>

      <div className="px-6 py-6">
        <SaUsersListTab
          key={initialStatus}
          mode="accounts_executive"
          users={users}
          configs={configs}
          initialStatus={initialStatus}
          onUpdateUsers={updateUsers}
        />
      </div>
    </>
  );
}
