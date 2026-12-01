import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import type { DamageDetail } from "./damage-details";

interface DamageFormProps {
  mode: "create" | "edit";
  initialValues?: DamageDetail;
  onSubmit: (values: {
    damage_type: string;
    location: string;
    severity: string;
    citation: string;
  }) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const DamageForm = ({
  mode,
  initialValues,
  onSubmit,
  onCancel,
  isLoading = false,
}: DamageFormProps) => {
  const [damageType, setDamageType] = useState("");
  const [location, setLocation] = useState("");
  const [severity, setSeverity] = useState("");
  const [citation, setCitation] = useState("");
  const severityOptions = [
    {
      value: "Major",
      active: "border-red-200 bg-red-50 text-red-700 ring-2 ring-red-200",
    },
    {
      value: "Medium",
      active:
        "border-amber-200 bg-amber-50 text-amber-700 ring-2 ring-amber-200",
    },
    {
      value: "Minor",
      active:
        "border-emerald-200 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-200",
    },
  ];

  useEffect(() => {
    if (mode === "edit" && initialValues) {
      setDamageType(initialValues.damage_type || "");
      setLocation(initialValues.location || "");
      setSeverity(initialValues.severity || "");
      setCitation(initialValues.citation || "");
    } else {
      setDamageType("");
      setLocation("");
      setSeverity("");
      setCitation("");
    }
  }, [mode, initialValues]);

  const handleSubmit = () => {
    onSubmit({
      damage_type: damageType.trim(),
      location: location.trim(),
      severity: severity.trim(),
      citation: citation.trim(),
    });
  };

  return (
    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
      <div className="grid gap-3">
        <div>
          <label className="text-xs font-medium text-gray-500 mb-1 block">
            Damage Type
          </label>
          <input
            placeholder="Enter damage type"
            value={damageType}
            onChange={(e) => setDamageType(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-gray-500 mb-1 block">
            Location
          </label>
          <input
            placeholder="Enter location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-gray-500 mb-1 block">
            Severity
          </label>
          <div
            role="radiogroup"
            aria-label="Severity"
            className="grid grid-cols-3 gap-2"
          >
            {severityOptions.map((option) => {
              const isSelected = severity === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSeverity(option.value)}
                  className={`flex items-center justify-center rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                    isSelected
                      ? option.active
                      : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {option.value}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <label className="text-xs font-medium text-gray-500 mb-1 block">
            Citation
          </label>
          <input
            placeholder="Enter citation"
            value={citation}
            onChange={(e) => setCitation(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>
        <div className="flex gap-2 justify-end pt-2">
          <Button variant="outline" onClick={onCancel} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>
    </div>
  );
};
