import { useState } from "react";
import { Settings as SettingsIcon } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PurposeOfVisitSection from "@/components/page-wise-components/settings/purpose-of-visit-section";

/**
 * Superadmin configuration, one tab per concern.
 *
 * Sections are registered here rather than hardcoded into the markup, so adding
 * the next one (branch qualified revenue, duplicate window) is one entry plus a
 * component — no changes to the page itself.
 */
const settingsSections = [
  {
    value: "purpose-of-visit",
    label: "Purpose of Visit",
    title: "Purpose of Visit",
    Component: PurposeOfVisitSection,
  },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState(settingsSections[0].value);

  return (
    <div className="flex h-full flex-col">
      <PageHeader>
        <div className="flex items-center gap-3">
          <SettingsIcon className="h-6 w-6 text-indigo-500" />
          <div>
            <h1 className="text-xl font-semibold text-foreground">Settings</h1>
            <p className="text-sm text-muted-foreground">
              Configure the lists and rules the rest of ServiceMetrik runs on
            </p>
          </div>
        </div>
      </PageHeader>

      <div className="flex-1 overflow-auto p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-6 h-auto flex-wrap justify-start gap-2 bg-transparent p-0">
            {settingsSections.map((section) => (
              <TabsTrigger
                key={section.value}
                value={section.value}
                className="rounded-full border border-border px-4 py-1.5 text-sm data-[state=active]:border-indigo-500 data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700"
              >
                {section.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {settingsSections.map(({ value, title, Component }) => (
            <TabsContent key={value} value={value} className="mt-0">
              <div className="overflow-hidden rounded-lg border border-border bg-white">
                <div className="h-1 bg-indigo-500" />
                <div className="p-6">
                  <h2 className="mb-4 text-lg font-semibold text-foreground">{title}</h2>
                  <Component />
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  );
}
