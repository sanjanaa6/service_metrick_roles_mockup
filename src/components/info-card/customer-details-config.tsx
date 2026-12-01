import { User, Phone, PhoneForwarded, Mail } from "lucide-react";
import { z } from "zod";

const phoneSchema = z
  .union([z.literal(""), z.string().regex(/^\d{10}$/, "Please enter valid 10-digit number")])
  .nullable()
  .transform((val) => (val === "" ? null : val));

const emailSchema = z
  .union([z.literal(""), z.string().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter valid email")])
  .nullable()
  .transform((val) => (val === "" ? null : val));

export const customerDetailsSchema = z.object({
  name: z.string().nullish(),
  phone: phoneSchema,
  alternate_contact: phoneSchema,
  email: emailSchema,
});

export interface InfoCardConfigItem {
  key: string;
  apiKey: string;
  title: string;
  icon: React.ReactNode;
  editable?: boolean;
  type?: "text" | "date";
}

export const customerDetailsConfig: InfoCardConfigItem[] = [
  {
    key: "name",
    apiKey: "name",
    title: "Name",
    icon: <User className="text-gray-500" />,
  },
  {
    key: "phone",
    apiKey: "phone",
    title: "Primary Contact",
    icon: <Phone className="text-gray-500" />,
  },
  {
    key: "alternate_contact",
    apiKey: "alternate_contact",
    title: "Secondary Contact",
    icon: <PhoneForwarded className="text-gray-500" />,
  },
  {
    key: "email",
    apiKey: "email",
    title: "Email",
    icon: <Mail className="text-gray-500" />,
  },
];
