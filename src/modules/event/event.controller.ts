import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError.js";
import type { CreateEventInput, UpdateEventInput } from "./event.validation.js";
import { searchEventSchema } from "./event.validation.js";
import {
  createEvent, getAllEvents, getSingleEvent, parseEventId,
  updateEvent, deleteEvent
} from "./event.service.js";

export async function create(req: Request, res: Response): Promise<void> {
  if (!req.user) throw new AppError("Unauthorized", 401);
  const event = await createEvent(req.body as CreateEventInput, req.user.id);
  res.status(201).json({
    success: true, message: "Event created successfully", data: event
  });
}

export async function list(req: Request, res: Response): Promise<void> {
  const parsed = searchEventSchema.safeParse(req.query);
  if (!parsed.success) {
    throw new AppError("Validation Error", 400, parsed.error.issues.map(
      (issue) => ({ field: issue.path.join(".") || "search", message: issue.message })
    ));
  }
  const events = await getAllEvents(parsed.data.search);
  res.status(200).json({
    success: true, message: "Events retrieved successfully", data: events
  });
}

export async function getById(req: Request, res: Response): Promise<void> {
  const id = parseEventId(req.params.id);
  const event = await getSingleEvent(id);
  res.status(200).json({
    success: true, message: "Event retrieved successfully", data: event
  });
}

export async function update(req: Request, res: Response): Promise<void> {
  if (!req.user) throw new AppError("Unauthorized", 401);
  const id = parseEventId(req.params.id);
  const event = await updateEvent(id, req.user, req.body as UpdateEventInput);
  res.status(200).json({
    success: true, message: "Event updated successfully", data: event
  });
}

export async function remove(req: Request, res: Response): Promise<void> {
  if (!req.user) throw new AppError("Unauthorized", 401);
  const id = parseEventId(req.params.id);
  await deleteEvent(id, req.user);
  res.status(200).json({
    success: true, message: "Event deleted successfully", data: null
  });
}
