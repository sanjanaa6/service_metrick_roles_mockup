import {
  Car,
  BadgeInfo,
  Palette,
  Calendar,
  ScanBarcode,
  Fingerprint,
  Cpu,
} from "lucide-react";
import { z } from "zod";

export const carDetailsSchema = z.object({
  car_number: z.string().nullish(),
  make: z.string().nullish(),
  model: z.string().nullish(),
  color: z.string().nullish(),
  registered_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in yyyy-mm-dd format").nullish(),
  vin_number: z.string().nullish(),
  chassis_number: z.string().nullish(),
  engine_number: z.string().nullish(),
});

export interface InfoCardConfigItem {
  key: string;
  apiKey: string;
  title: string;
  icon: React.ReactNode;
  editable?: boolean;
  type?: "text" | "date";
}

export const carDetailsConfig: InfoCardConfigItem[] = [
  {
    key: "car_number",
    apiKey: "registration_number",
    title: "Car Number",
    icon: <Car />,
    editable: true,
  },
  {
    key: "make",
    apiKey: "make",
    title: "Make",
    icon: <Car />,
  },
  {
    key: "model",
    apiKey: "model",
    title: "Model",
    icon: <BadgeInfo />,
  },
  {
    key: "color",
    apiKey: "color",
    title: "Color",
    icon: <Palette />,
  },
  {
    key: "registered_date",
    apiKey: "registered_date",
    title: "Registration Date",
    icon: <Calendar />,
    type: "date",
  },
  {
    key: "vin_number",
    apiKey: "vin_number",
    title: "vin_number",
    icon: <ScanBarcode />,
  },
  {
    key: "chassis_number",
    apiKey: "chassis_number",
    title: "chassis_number",
    icon: <Fingerprint />,
  },
  {
    key: "engine_number",
    apiKey: "engine_number",
    title: "engine_number",
    icon: <Cpu />,
  },
];
