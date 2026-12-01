import { Shield, Calendar, ShieldAlert, Clock, Factory, FileCheck, ShieldCheck } from "lucide-react";

export interface InfoCardConfigItem {
  key: string;
  apiKey: string;
  title: string;
  icon: React.ReactNode;
}

export const carPolicyConfig: InfoCardConfigItem[] = [
  {
    key: "insurance_provider_tp",
    apiKey: "insuranceProvider_attestr",
    title: "Insurance Provider TP",
    icon: <Shield className="text-gray-500" />,          // Provider → Shield
  },
  {
    key: "insurance_expiry_tp",
    apiKey: "Insurance_Expiry_attestr",
    title: "Insurance Expiry TP",
    icon: <Calendar className="text-gray-500" />,        // Expiry → Calendar
  },
  {
    key: "insurance_provider_od",
    apiKey: "insurance_expiry_date_od_provider",
    title: "Insurance Provider OD",
    icon: <ShieldAlert className="text-gray-500" />,     // Provider OD → ShieldAlert
  },
  {
    key: "insurance_expiry_od",
    apiKey: "insurance_expiry_date_od",
    title: "Insurance Expiry OD",
    icon: <Clock className="text-gray-500" />,           // Expiry OD → Clock
  },
  { 
    key: "emission_test_expiry_od",
    apiKey: "Emission_Test_Expiry_attestr",
    title: "Emission Test Expiry",
    icon: <Factory className="text-gray-500" />,         // Emission/PUC → Factory
  },
  {
    key: "fitness_certificate_date",
    apiKey: "FC_Date_attestr",
    title: "Fitness Certificate Date",
    icon: <FileCheck className="text-gray-500" />,       // Certificate → FileCheck
  },
  {
    key: "insurence_protect",
    apiKey: "insurence_protect",
    title: "Insurence Protect",
    icon: <ShieldCheck className="text-gray-500" />,     // Protect → ShieldCheck
  },
];
