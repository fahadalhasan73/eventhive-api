
import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .email("Invalid email address")
  .transform((email) => email.toLowerCase());

export const signupSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),

  email: emailSchema,

  password: z.string().min(1, "Password is required"),

  role: z.enum(["attendee", "organizer"])
    .default("attendee"),
}).strict();

export const loginSchema = z.object({
  email: emailSchema,

  password: z.string().min(1, "Password is required"),
}).strict();

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
