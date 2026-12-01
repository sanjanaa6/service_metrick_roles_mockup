import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X, Plus } from "lucide-react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import type { DamageDetail } from "./damage-details";
import { DamageCard } from "./damage-card";
import { DamageForm } from "./damage-form";
import { useUpdateDentDetail } from "@/hooks/mutations/useUpdateDentDetail";
import { useCreateDentDetail } from "@/hooks/mutations/useCreateDentDetail";
import { ImageDetailsModal } from "@/modals/image-zoom/TransformImageModal";

interface DamageDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  img: string;
  damages: DamageDetail[];
  leadId: number;
  dentId?: number;
  dentImageId?: number;
}

const DamageDetailsModal = ({
  open,
  onOpenChange,
  img,
  damages,
  leadId,
  dentId,
  dentImageId,
}: DamageDetailsModalProps) => {
  const updateDentDetailMutation = useUpdateDentDetail();
  const createDentDetailMutation = useCreateDentDetail();

  const [isCreating, setIsCreating] = useState(false);
  const [editingDamage, setEditingDamage] = useState<DamageDetail | undefined>(
    undefined
  );

  const handleCreate = (values: {
    damage_type: string;
    location: string;
    severity: string;
    citation: string;
  }) => {
    if (!dentId || !dentImageId) return;

    createDentDetailMutation.mutate({
      leadId,
      dentId,
      dentImageId,
      payload: values,
    });

    setIsCreating(false);
  };

  const handleEdit = (values: {
    damage_type: string;
    location: string;
    severity: string;
    citation: string;
  }) => {
    if (!editingDamage?.id || !dentId || !dentImageId) return;

    updateDentDetailMutation.mutate({
      leadId,
      dentId,
      dentImageId,
      dentDetailId: editingDamage.id,
      payload: values,
    });

    setEditingDamage(undefined);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="fixed! top-0! left-0! right-0! bottom-0! max-w-[100vw]! max-h-screen! w-screen! h-screen! translate-x-0! translate-y-0! p-0! rounded-none! border-none!"
      >
        <div className="flex h-screen w-screen overflow-hidden">
          <div className="flex-1 h-full min-w-0">
            <ImageDetailsModal image_src={img} />
          </div>

          <div
            className={`w-full sm:w-105 p-6 bg-white overflow-y-auto max-h-250`}
          >
            <DialogPrimitive.Close className="absolute top-4 right-4 p-2 rounded-md hover:bg-gray-100 cursor-pointer">
              <X size={20} />
            </DialogPrimitive.Close>
            <div className="space-y-4 mt-10">
              <div className="flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsCreating(true)}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Damage
                </Button>
              </div>

              {isCreating && (
                <DamageForm
                  mode="create"
                  onSubmit={handleCreate}
                  onCancel={() => setIsCreating(false)}
                  isLoading={createDentDetailMutation.isPending}
                />
              )}

              {damages && damages.length > 0 ? (
                <div className="space-y-3">
                  {damages.map((damage, index) => (
                    <div key={damage.id ?? `local-${index}`}>
                      {editingDamage?.id === damage.id ? (
                        <DamageForm
                          mode="edit"
                          initialValues={editingDamage ?? undefined}
                          onSubmit={handleEdit}
                          onCancel={() => setEditingDamage(undefined)}
                          isLoading={updateDentDetailMutation.isPending}
                        />
                      ) : (
                        <DamageCard
                          damage={damage}
                          onEdit={(d) => setEditingDamage(d)}
                        />
                      )}
                    </div>
                  ))}
                </div>
              ) : !isCreating ? (
                <p className="text-sm text-gray-500 text-center py-4">
                  No damage details available. Click "Add Damage" to create one.
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DamageDetailsModal;
