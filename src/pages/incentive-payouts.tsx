import { useState } from "react";
import { Wallet } from "lucide-react";
import { useSelector } from "react-redux";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { IncentivePage } from "@/features/incentives/ui";
import OriginalIncentivePayoutsPage from "@/features/incentives/original-incentive-payouts";
import { IncentiveConfigTab } from "@/features/accounts-executive/incentive-config-tab";
import { SaUsersListTab } from "@/features/accounts-executive/sa-users-list-tab";
import {
  getPersistedAeConfigs,
  getPersistedAeUsers,
  setPersistedAeConfigs,
  updatePersistedAeUsers,
  type ModuleIncentiveConfig,
  type SaBsaUserRecord,
} from "@/data/accounts-executive-store";
import type { RootState } from "@/store/store";

function AccountsExecutiveIncentiveWorkspace() {
  const [tab, setTab] = useState<"config" | "sa-users">("sa-users");
  const [configs, setConfigs] = useState<ModuleIncentiveConfig[]>(() => getPersistedAeConfigs());
  const [users, setUsers] = useState<SaBsaUserRecord[]>(() => getPersistedAeUsers());

  const handleSaveConfigs = (next: ModuleIncentiveConfig[]) => {
    setPersistedAeConfigs(next);
    setConfigs(next);
  };

  const handleUpdateUsers = (updater: (prev: SaBsaUserRecord[]) => SaBsaUserRecord[]) => {
    const next = updatePersistedAeUsers(updater);
    setUsers(next);
  };

  return (
    <IncentivePage
      icon={Wallet}
      title="Incentive payouts"
      description="Configure incentives by module, review SA/BSA users and module payouts, submit for SuperAdmin approval, download approved Excel sheets, and upload UTR confirmations."
    >
      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as "config" | "sa-users")}
        className="min-w-0 gap-4"
      >
        <TabsList aria-label="Accounts Executive tabs" className="h-auto w-fit gap-1 p-1">
          <TabsTrigger value="config" className="min-h-9 px-3.5">
            Incentive config
          </TabsTrigger>
          <TabsTrigger value="sa-users" className="min-h-9 px-3.5">
            SA/BSA users list
          </TabsTrigger>
        </TabsList>

        <TabsContent value="config" className="min-w-0">
          <IncentiveConfigTab configs={configs} onSave={handleSaveConfigs} />
        </TabsContent>

        <TabsContent value="sa-users" className="min-w-0">
          <SaUsersListTab
            mode="accounts_executive"
            users={users}
            configs={configs}
            onUpdateUsers={handleUpdateUsers}
          />
        </TabsContent>
      </Tabs>
    </IncentivePage>
  );
}

export default function IncentivePayoutsPage() {
  const activeRole = useSelector((s: RootState) => s.user.data?.role_name ?? "SuperAdmin");

  if (activeRole === "Accounts Executive") {
    return <AccountsExecutiveIncentiveWorkspace />;
  }

  return <OriginalIncentivePayoutsPage />;
}
