import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import DamageDetailsModal from "./damage-details-modal";
import { useState } from "react";

export interface DamageDetail {
  id?: number;
  damage_type?: string;
  severity?: string | null;
  citation?: string;
  location?: string;
}

export interface DamageItem {
  id?: number;
  image_url: string;
  has_damage: boolean;
  dentDetails: DamageDetail[];
  image_direction?: string | null;
}

interface DamageDetailsProps {
  data: {
    id?: number;
    dentImages: DamageItem[];
  };
  leadId: number;
}

const DamageDetails = ({ data, leadId }: DamageDetailsProps) => {
  const [selectedImageId, setSelectedImageId] = useState<number | null>(null);
  console.log("Received damage details data:", data);

  const selectedItem = selectedImageId !== null
    ? data.dentImages.find((img) => img.id === selectedImageId)
    : undefined;

  const priority: Record<string, number> = {
    front: 0,
    right: 1,
    left: 2,
    rear: 3,
  };
  const dentImages = [...data.dentImages].sort((a, b) => {
    const getPriority = (dir?: string | null) =>
      priority[(dir || "").toLowerCase()] ?? 99;
    return getPriority(a.image_direction) - getPriority(b.image_direction);
  });

  const getViewName = (direction?: string | null, index?: number) => {
    const defaultNames = ["Front View", "Right View", "Left View", "Rear View"];

    if (!direction) {
      return (
        defaultNames[index ?? 0] ?? `View ${index != null ? index + 1 : 1}`
      );
    }

    const key = String(direction).toLowerCase().replace(/\s+/g, "_");
    const map: Record<string, string> = {
      front: "Front View",
      right: "Right View",
      left: "Left View",
      rear: "Rear View",
    };

    return (
      map[key] ??
      `${String(direction).charAt(0).toUpperCase()}${String(direction).slice(1)} View`
    );
  };

  return (
    <div className="w-full">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2">
          <CardTitle className="text-lg font-semibold text-gray-900">
            Damage Details
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-8 bg-white p-8 rounded-2xl border">
        {dentImages.map((item, index) => {
          const viewName = getViewName(item.image_direction, index);
          return (
            <div
              key={index}
              className={`flex flex-col gap-3 rounded-lg p-4 border ${
                item.has_damage ? "border-red-500" : "border-gray-300"
              }`}
            >
              <div className="mb-2">
                <div className="inline-block px-3 py-1 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-200 rounded">
                  {viewName}
                </div>
              </div>

              <div
                className="relative w-full aspect-video rounded-lg overflow-hidden bg-black cursor-pointer"
                onClick={() => setSelectedImageId(item.id ?? null)}
              >
                <img
                  src={item.image_url}
                  alt={
                    item.has_damage
                      ? `Damaged vehicle - ${viewName}`
                      : `${viewName} - No damage`
                  }
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex items-center gap-2">
                {item.has_damage ? (
                  <span className="inline-block px-3 py-1 text-sm font-medium bg-red-100 text-red-700 rounded">
                    Damaged
                  </span>
                ) : (
                  <span className="inline-block px-3 py-1 text-sm font-medium bg-green-100 text-green-700 rounded">
                    No Damage
                  </span>
                )}
                {item.image_url.includes("manual_upload") && (
                  <span className="inline-block px-2.5 py-0.5 text-xs font-semibold bg-red-100 text-red-700 border border-red-200 rounded-full">
                    +Damage
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>

      <DamageDetailsModal
        open={selectedImageId !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedImageId(null);
          }
        }}
        img={selectedItem?.image_url ?? ""}
        damages={selectedItem?.dentDetails ?? []}
        leadId={leadId}
        dentId={data.id}
        dentImageId={selectedImageId ?? undefined}
      />
    </div>
  );
};

export default DamageDetails;
