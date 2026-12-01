import { useState, useMemo } from "react";
import { DynamicFilter } from "@/components/filters/dynamic-filter";
import { updateStatusConfig } from "./config";

interface UpdateStatusModalProps {
  currentStatus?: string;
  onSave?: (payload: {
    lead_status?: string | null;
    update_reason?: string | null;
    follow_up_date?: string | null;
    notes?: string | null;
    revenue?: string | null;
  }) => void | Promise<unknown>;
}

// Maps form field names → API payload keys
const fieldToApiKey: Record<string, string> = {
  status: "lead_status",
  reason: "update_reason",
  followUpDate: "follow_up_date",
  notes: "notes",
  revenue: "revenue",
};

const UpdateStatusModal = ({
  currentStatus,
  onSave,
  disabled,
}: UpdateStatusModalProps & { disabled?: boolean }) => {
  // Store initial values (won't change during editing)
  const initialFormData = useMemo(
    () => ({
      status: currentStatus || "",
      reason: "",
      followUpDate: "",
      notes: "",
      revenue: "",
    }),
    [currentStatus],
  );

  const [formData, setFormData] = useState(initialFormData);

  // Track which fields have been changed
  const [dirtyKeys, setDirtyKeys] = useState<Set<string>>(new Set());

  // Wrapper that tracks changes
  const handleSetFormData = (
    updater: React.SetStateAction<Record<string, string>>,
  ) => {
    setFormData((prev) => {
      const newData = typeof updater === "function" ? updater(prev) : updater;

      // Find which keys changed from initial
      const newDirtyKeys = new Set<string>();
      Object.keys(newData).forEach((key) => {
        const initialValue =
          initialFormData[key as keyof typeof initialFormData];
        if (newData[key] !== initialValue) {
          newDirtyKeys.add(key);
        }
      });
      setDirtyKeys(newDirtyKeys);

      return newData as typeof prev;
    });
  };

  const handleSubmit = async () => {
    if (!onSave || applyDisabled) return false;

    // Build full payload with all fields - dirty fields have values, non-dirty are null
    const payload: Record<string, string | null> = {};
    Object.entries(fieldToApiKey).forEach(([fieldKey, apiKey]) => {
      if (dirtyKeys.has(fieldKey)) {
        payload[apiKey] = formData[fieldKey as keyof typeof formData];
      } else {
        payload[apiKey] = null;
      }
    });

    await onSave(payload);
    return true;
  };

  const handleReset = () => {
    setFormData(initialFormData);
    setDirtyKeys(new Set());
  };

  // Disable Apply if status is Converted and revenue is empty
  const applyDisabled =
    dirtyKeys.size === 0 ||
    (formData.status === "Converted" && !formData.revenue) ||
    (formData.status === "Follow Up" && !formData.followUpDate);

  return (
    <div>
      <DynamicFilter
        title="Update Status"
        subtitle="Update the lead status with reason and notes"
        config={updateStatusConfig}
        filters={formData}
        setFilters={handleSetFormData}
        onSubmit={(event) => event.preventDefault()}
        submitAsync={handleSubmit}
        onOpen={handleReset}
        onReset={handleReset}
        hideCreateViewAndReset={true}
        disabled={disabled}
        applyDisabled={applyDisabled}
      />
    </div>
  );
};

export default UpdateStatusModal;
