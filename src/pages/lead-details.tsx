import { DataTable } from "@/components/data-table/data-table";
import { leadsColumns } from "@/components/data-table/leads-column-config";
import InfoCard from "@/components/info-card/info-card";
import {
  customerDetailsConfig,
  customerDetailsSchema,
} from "@/components/info-card/customer-details-config";
import {
  carDetailsConfig,
  carDetailsSchema,
} from "@/components/info-card/car-details-config";
import DamageDetails from "@/components/damage-details/damage-details";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getLeadDetails } from "@/services/queries/getLeadDetails";
import {
  updateLeadDetails,
  updateVehicleDetails,
  updateOwnerDetails,
  replaceVehicle,
  type UpdateLeadParams,
  type UpdateVehicleParams,
  type UpdateOwnerParams,
} from "@/services/mutations/editLeadDetails";
import NotesSection from "@/components/notes/notes-section";
import UpdateStatusModal from "@/components/filters/lead-details/update-status-modal";
import InsuranceDetails from "@/components/submodule-details/insurance-details";
import EmissionDetails from "@/components/submodule-details/emission-details";
import FCDetails from "@/components/submodule-details/fc-details";
import BatteryDetails from "@/components/submodule-details/battery-details";
import ExtendedWarrantyDetails from "@/components/submodule-details/extended_warranty-details";
import { transformLead } from "@/utils/transform-lead-details";
import { ArrowLeft } from "lucide-react";
import LeadHistoriesDrawer from "@/components/sheet/lead-histories-drawer";
import { toast } from "sonner";
// import { SubmoduleOption } from "../../../services/queries/getSubmodules";

const LeadDetails = () => {
  const { id } = useParams();
  return <LeadDetailsRecord key={id} id={id} />;
};

const LeadDetailsRecord = ({ id }: { id?: string }) => {
  const queryClient = useQueryClient();
  const leadId = Number(id);

  const { data, isPending } = useQuery({
    queryKey: ["leadDetails", leadId],
    queryFn: () => getLeadDetails(leadId),
    enabled: !!id,
    refetchOnMount: "always",
  });

  const lead = data?.data;

  const invalidateLeadAndList = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ["leadDetails", leadId] }),
    queryClient.invalidateQueries({ queryKey: ["allLeads"] }),
  ]);

  const updateLeadMutation = useMutation({
    mutationFn: (data: UpdateLeadParams) => updateLeadDetails(data),
    onSuccess: async () => {
      await invalidateLeadAndList();

      //Also invalidate/refetch lead histories so history UI shows latest changes
      await queryClient.invalidateQueries({
        queryKey: ["leadHistories", leadId],
      });
      toast.success("Lead updated successfully");
    },
  });

  const updateVehicleMutation = useMutation({
    mutationFn: (data: UpdateVehicleParams) => updateVehicleDetails(data),
    onSuccess: async () => {
      await invalidateLeadAndList();
      toast.success("Vehicle details updated successfully");
    },
  });

  const updateOwnerMutation = useMutation({
    mutationFn: (data: UpdateOwnerParams) => updateOwnerDetails(data),
    onSuccess: async () => {
      await invalidateLeadAndList();
      toast.success("Customer details updated successfully");
    },
  });

  const replaceVehicleMutation = useMutation({
    mutationFn: (payload: {
      old_car_number: string;
      new_car_number: string;
      lead_id: number;
    }) => replaceVehicle(payload),
    onSuccess: async () => {
      await invalidateLeadAndList();
      toast.success("Vehicle replaced successfully");
    },
    onError: () => {
      toast.error("Failed to replace vehicle");
    },
  });

  const { leadRecord, customerData, carData, submoduleData } =
    transformLead(lead);

  // const pic = {
  //   secondary_pic: lead?.secondary_pic,
  // };

  const notesData = {
    notes: lead?.lead_notes,
  };

  return (
    <div className="flex flex-col w-full h-full overflow-y-auto px-4 gap-4 pb-5">
      <div className="bg-transparent mb-2">
        <button
          type="button"
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 font-semibold rounded-md shadow-sm hover:bg-slate-50 transition-all focus:ring-2 focus:ring-slate-300"
          onClick={() => window.history.back()}
        >
          <span className="inline-flex items-center justify-center ">
            <ArrowLeft className="text-slate-600" size={14} />
          </span>
          <span className="text-[14px]">Back</span>
        </button>
      </div>
      <div className="flex flex-col">
        <h1 className="text-2xl font-semibold">Lead Details</h1>
        <p className="text-md font-normal">Lead ID: {id}</p>
      </div>
      <div className="flex gap-3 mb-2">
        <div className="trigger-pill-style">
          {lead && <NotesSection
            data={notesData}
            onSave={(payload) => updateLeadMutation.mutateAsync({ leadId, payload })}
          />}
        </div>
        <div>
          <UpdateStatusModal
            currentStatus={lead?.lead_status}
            onSave={(payload) =>
              updateLeadMutation.mutateAsync({
                leadId: Number(id),
                payload: {
                  lead_status: payload.lead_status,
                  update_notes: payload.notes,
                  follow_up_date: payload.follow_up_date,
                  update_reason_id: payload.update_reason ? Number(payload.update_reason) : null,
                  revenue_generated: payload.revenue
                    ? Number(payload.revenue)
                    : null,
                },
              })
            }
            disabled={
              !lead || (lead.lead_status === "Converted" && !!lead.revenue_generated)
            }
          />
        </div>
        <LeadHistoriesDrawer label="See Lead History" leadId={Number(id)} />
        {/* In the header so it is visible without scrolling. Read-only: the SA
            picks it when capturing the visit. */}
        <div className="ml-auto mr-8 self-center rounded-md border border-blue-200 bg-blue-50 px-4 py-2 text-base text-slate-700">
          Purpose of Visit:{" "}
          <span className="font-semibold">
            {lead?.purpose_of_visit?.reason ?? "–"}
          </span>
        </div>
      </div>
      <div className="mt-2 h-fit bg-white rounded-2xl border">
        <DataTable
          columns={leadsColumns}
          data={leadRecord}
          isPending={isPending}
          totalCount={1}
          paginationTrue={false}
        />
      </div>
      <div className="flex flex-row gap-4 mt-6">
        <div className="flex flex-col gap-4">
          {/* Revenue Generated Container */}
          {lead?.revenue_generated !== undefined &&
            lead?.revenue_generated !== null && (
              <div className="w-full max-w-2xl mt-4 p-4 bg-white border border-gray-200 rounded-lg shadow">
                <h2 className="text-lg font-semibold mb-2">
                  Revenue Generated
                </h2>
                <div className="text-2xl font-bold text-green-700">
                  ₹ {lead.revenue_generated}
                </div>
              </div>
            )}
          <InfoCard
            title="Car Details"
            data={carData}
            config={carDetailsConfig}
            schema={carDetailsSchema}
            onSave={(payload) => {
              if (payload.registration_number) {
                return replaceVehicleMutation.mutateAsync({
                  old_car_number: lead?.vehicle?.registration_number ?? "",
                  new_car_number: payload.registration_number,
                  lead_id: leadId,
                });
               }
              return updateVehicleMutation.mutateAsync({ leadId, payload });
            }}
          />
          <InfoCard
            title="Customer Details"
            data={customerData}
            config={customerDetailsConfig}
            schema={customerDetailsSchema}
            onSave={(payload) => updateOwnerMutation.mutateAsync({ leadId, payload })}
          />
        </div>
        {(() => {
          switch (lead?.submodule?.name) {
            case "Insurance":
              return (
                <InsuranceDetails data={submoduleData} leadId={Number(id)} />
              );
            case "Emission":
              return (
                <EmissionDetails data={submoduleData} leadId={Number(id)} />
              );
            case "FC":
              return <FCDetails data={submoduleData} leadId={Number(id)} />;
            case "Battery":
              return (
                <BatteryDetails data={submoduleData} leadId={Number(id)} />
              );
            case "Extended Warranty":
              console.log("Rendering Extended Warranty. Data:", submoduleData);
              return (
                <ExtendedWarrantyDetails
                  data={submoduleData}
                  leadId={Number(id)}
                />
              );
            case "Dent":
              return <DamageDetails data={submoduleData} leadId={Number(id)} />;
            default:
              return null;
          }
        })()}
      </div>
    </div>
  );
};

export default LeadDetails;
