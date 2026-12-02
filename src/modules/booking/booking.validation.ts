import { z } from "zod";

// Input must match the exact snake_case JSON keys in the assignment.
export const createBookingSchema = z.object({
  event_id: z.number().int().positive(),
  tickets_booked: z.number().int().positive(),
}).strict();

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
