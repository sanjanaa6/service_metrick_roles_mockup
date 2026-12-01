import { Circle, Disc, Dot } from "lucide-react";

export interface InfoCardConfigItem {
  key: string;
  apiKey: string;
  title: string;
  icon: React.ReactNode;
}

export const carTyreConfig: InfoCardConfigItem[] = [
  {
    key: "FL_tyre_brand",
    apiKey: "fl_tyre_brand",
    title: "Front Left Tyre Brand",
    icon: <Circle className="text-gray-500" />, // tyre-like
  },
  {
    key: "FR_tyre_brand",
    apiKey: "fr_tyre_brand",
    title: "Front Right Tyre Brand",
    icon: <Disc className="text-gray-500" />, // wheel/tyre disc
  },
  {
    key: "RL_tyre_brand",
    apiKey: "rl_tyre_brand",
    title: "Rear Left Tyre Brand",
    icon: <Dot className="text-gray-500" />, // minimal tyre dot
  },
  {
    key: "RR_tyre_brand",
    apiKey: "rr_tyre_brand",
    title: "Rear Right Tyre Brand",
    icon: <Circle className="text-gray-500" />, // tyre circle
  },
  { 
    key: "spare_tyre_brand",
    apiKey: "spare_tyre_brand",
    title: "Spare Tyre Brand",
    icon: <Disc className="text-gray-500" />, // spare tyre disc
  },
];
