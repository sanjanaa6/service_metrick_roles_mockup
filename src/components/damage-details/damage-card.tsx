import { Pencil, Wrench } from "lucide-react";
import type { DamageDetail } from "./damage-details";

interface DamageCardProps {
  damage: DamageDetail;
  onEdit?: (damage: DamageDetail) => void;
}

export const DamageCard = ({ damage, onEdit }: DamageCardProps) => {
  const isEditable = !!onEdit;

  return (
    <div className="bg-white border border-red-400 rounded-xl overflow-hidden hover:shadow-md transition-shadow">
      <div className="flex">
        {/* <div className="w-1.5 bg-red-500" /> */}
        <div className="flex-1 p-4">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-red-100 rounded-lg">
                <Wrench className="w-4 h-4 text-red-600" />
              </div>
              <div>
                <h4 className="text-base text-red-600 font-semibold">
                  {damage.damage_type || "Unknown Damage"}
                </h4>
              </div>
            </div>
            <Pencil
              className={`h-5 w-5 ${
                isEditable
                  ? "cursor-pointer text-gray-600 hover:text-gray-800"
                  : "cursor-not-allowed text-gray-300"
              }`}
              onClick={() => isEditable && onEdit(damage)}
            />
          </div>

          <div className="grid grid-cols-1 gap-2">
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                Location
              </p>
              <p className="text-sm text-gray-900 font-medium">
                {damage.location || "—"}
              </p>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                Severity
              </p>
              <p className="text-sm text-gray-900 font-medium">
                {damage.severity || "—"}
              </p>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                Citation
              </p>
              <p className="text-sm text-gray-900 font-medium">
                {damage.citation || "—"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
