import type { User } from "@/types/common-types";
import { z } from "zod";

export const loginInputSchema = z.object({
  name: z.string().optional(),
  email: z.email(),
  password: z.string().min(8),
});

export const signupInputSchema = z
  .object({
    email: z.email(),
    password: z.string().min(8),
    confirmPassword: z.string().min(6),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export type LoginInput = z.infer<typeof loginInputSchema>;
export type SignupInput = Omit<
  z.infer<typeof signupInputSchema>,
  "confirmPassword"
>;

export type UserResponse = {
  user: User | null;
  error: {
    code?: string | undefined;
    message?: string | undefined;
    status: number;
    statusText: string;
  } | null;
};

export type FirebaseUserResponse = {
  user: { uid: string; email: string } | null;
  error: Error | null;
};
