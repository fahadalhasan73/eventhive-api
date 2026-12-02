import { z } from "zod";

const eventFields = {
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().min(1, "Description is required"),
  category: z.string().trim().min(1, "Category is required"),
  date: z.string().datetime({ offset: true }),
  location: z.string().trim().min(1, "Location is required"),
  total_seats: z.number().int().positive(),
  price: z.number().finite().min(0).max(9999999999.99).refine(
    (price) => Math.abs(price * 100 - Math.round(price * 100)) < 1e-7,
    "Price must have at most two decimal places"
  ),
};

export const createEventSchema = z.object(eventFields).strict();

export const updateEventSchema = createEventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field is required" }
);

export const searchEventSchema = z.object({
  search: z.string().optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
